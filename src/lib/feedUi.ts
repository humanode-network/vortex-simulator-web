import { addressesReferToSameIdentity } from "@/lib/addressIdentity";
import { toTimestampMs } from "@/lib/dateTime";
import { hasReferendumRoute, proposalIdFromHref } from "@/lib/proposalRoutes";
import type { FeedItemDto, GovernorOpportunityStageDto } from "@/types/api";

export { hasFinishedRoute, proposalIdFromHref } from "@/lib/proposalRoutes";

export const normalizeAppHref = (href?: string) => {
  if (!href) return undefined;
  const appHref = href.startsWith("/app/") ? href : `/app${href}`;

  const factionThreadMatch = appHref.match(
    /^\/app\/factions\/([^/]+)\/threads\/([^/]+)$/,
  );
  if (factionThreadMatch) {
    return `/app/factions/${factionThreadMatch[1]}?thread=${encodeURIComponent(factionThreadMatch[2])}`;
  }

  const chamberThreadMatch = appHref.match(
    /^\/app\/chambers\/([^/]+)\/threads\/([^/]+)$/,
  );
  if (chamberThreadMatch) {
    return `/app/chambers/${chamberThreadMatch[1]}?thread=${encodeURIComponent(chamberThreadMatch[2])}`;
  }

  return appHref;
};

export const courtCaseIdFromHref = (href?: string) => {
  if (!href) return null;
  const clean = href.startsWith("/app/") ? href.slice("/app".length) : href;
  const match = clean.match(/^\/courts\/(.+)$/);
  return match?.[1] ?? null;
};

export const factionIdFromHref = (href?: string) => {
  if (!href) return null;
  const clean = href.startsWith("/app/") ? href.slice("/app".length) : href;
  const match = clean.match(/^\/factions\/([^/]+)$/);
  return match?.[1] ?? null;
};

export const feedItemKey = (item: FeedItemDto) =>
  `${item.id}|${item.stage}|${item.timestamp}|${item.href ?? ""}`;

export type FeedEntry = FeedItemDto & {
  governorNeed?: {
    stage: GovernorOpportunityStageDto;
    remaining: number;
    currentRemaining: number;
  };
};

// Keep pagination and expansion keyed to individual ballots. The badge and
// visible groups count each outstanding category once, regardless of choices.
export function groupFeedItems(entries: FeedEntry[]) {
  const groups = new Map<string, FeedEntry[]>();
  for (const entry of entries) {
    const key = entry.governorNeed
      ? `governor:${entry.governorNeed.stage}`
      : feedItemKey(entry);
    const group = groups.get(key);
    if (group) group.push(entry);
    else groups.set(key, [entry]);
  }
  return [...groups].map(([key, items]) => ({
    key,
    items,
    need: items[0]!.governorNeed,
  }));
}

export const urgentEntityKey = (item: FeedItemDto) => {
  const proposalId = proposalIdFromHref(item.href);
  if (proposalId) return `proposal:${proposalId}`;
  const caseId = courtCaseIdFromHref(item.href);
  if (caseId) return `court:${caseId}`;
  if (item.href) return `href:${item.href}`;
  return `id:${item.id}`;
};

// A Governor's personal ledger decides which ordinary ballots are urgent.
// Referenda use the human-node electorate and remain eligible from events.
function isUrgentEvent(item: FeedItemDto, viewerAddress?: string) {
  if (item.stage === "pool" || item.stage === "vote")
    return hasReferendumRoute(item.href);
  if (item.stage === "build")
    return addressesReferToSameIdentity(
      viewerAddress,
      item.proposerId ?? item.proposer,
    );
  return true;
}

export function toGovernorAwareUrgentItems(input: {
  eventItems: FeedItemDto[];
  verifiedOpportunityItems: FeedEntry[];
  viewerAddress?: string;
}): FeedEntry[] {
  const byEntity = new Map<
    string,
    { item: FeedEntry; verified: boolean; time: number }
  >();
  function add(item: FeedEntry, verified: boolean) {
    if (item.actionable !== true) return;
    if (!verified && !isUrgentEvent(item, input.viewerAddress)) return;
    const key = urgentEntityKey(item);
    const previous = byEntity.get(key);
    const time = toTimestampMs(item.timestamp, -1);
    // Keep the first equally recent entry within a source. The ledger wins
    // a tie with an event because it includes the voter's personal progress.
    if (
      !previous ||
      time > previous.time ||
      (time === previous.time && verified && !previous.verified)
    )
      byEntity.set(key, { item, verified, time });
  }
  for (const event of input.eventItems) add(event, false);
  for (const opportunity of input.verifiedOpportunityItems)
    add(opportunity, true);
  return [...byEntity.values()]
    .sort((a, b) => b.time - a.time)
    .map(({ item }) => item);
}
