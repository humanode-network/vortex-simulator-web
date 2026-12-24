import {
  apiFeed,
  apiHuman,
  apiMyGovernance,
  type FeedQueryInput,
} from "./apiClient";
import { addressesReferToSameIdentity } from "./addressIdentity";
import {
  buildUrgentFeedRequests,
  FEED_MAX_PAGE_SIZE,
  FEED_MIN_PAGE_SIZE,
} from "./feedScopeRouting";
import { toGovernorAwareUrgentItems } from "./feedUi";
import {
  forecastGovernorTarget,
  governorOpportunityToFeedItem,
} from "./governorOpportunityUi";
import type {
  FeedItemDto,
  GovernorOpportunityAccountingDto,
} from "@/types/api";

import {
  MAX_OPPORTUNITY_PAGE_SIZE,
  canAppendGovernorOpportunities,
  mergeGovernorOpportunityPages,
} from "./governorOpportunityPages";

type ViewerAccounting = GovernorOpportunityAccountingDto & { era?: string };
type OpportunityPages = {
  accounting: ViewerAccounting | null;
  opportunityOffset: number | null;
};

export type UrgentFeedContinuation = OpportunityPages & {
  events: FeedItemDto[];
  streams: Array<{ request: FeedQueryInput; cursor: string | null }>;
};

function nextOpportunityOffset(
  accounting: GovernorOpportunityAccountingDto | null,
) {
  if (
    !accounting ||
    accounting.onEraRoster === false ||
    accounting.bootstrapExempt
  )
    return null;
  const satisfied = [accounting.pool, accounting.chamber].every(
    (category) =>
      category.pending !== undefined &&
      category.completed >= category.required &&
      !category.lastPendingShortfallAt &&
      forecastGovernorTarget(category).remaining === 0,
  );
  if (satisfied) return null;
  const offset = accounting.page.offset + accounting.items.length;
  return accounting.items.length > 0 && offset < accounting.page.total
    ? offset
    : null;
}

function viewerAccounting(
  governance: Awaited<ReturnType<typeof apiMyGovernance>>,
  address?: string,
) {
  if (
    address &&
    governance.viewerAddress !== undefined &&
    !addressesReferToSameIdentity(governance.viewerAddress, address)
  )
    throw new Error("The connected wallet changed. Please reload.");
  return governance.opportunityAccounting
    ? { ...governance.opportunityAccounting, era: governance.eraActivity?.era }
    : null;
}

async function nextGovernorPage(
  previous: OpportunityPages,
  address?: string,
): Promise<OpportunityPages> {
  const { accounting: current, opportunityOffset } = previous;
  if (!current || opportunityOffset === null) return previous;
  const fetchPage = async (offset: number) =>
    viewerAccounting(
      await apiMyGovernance({
        opportunityState: "available",
        opportunityOffset: offset,
        opportunityLimit: current.page.limit,
      }),
      address,
    );
  const fresh = await fetchPage(opportunityOffset);
  if (!fresh) return { accounting: null, opportunityOffset: null };
  if (
    (current.era !== undefined && current.era !== fresh.era) ||
    !canAppendGovernorOpportunities(current, fresh)
  ) {
    const first = await fetchPage(0);
    if (first && first.page.offset !== 0) {
      throw new Error(
        "Governing opportunities could not advance. Please try again.",
      );
    }
    return {
      accounting: first,
      opportunityOffset: nextOpportunityOffset(first),
    };
  }
  return {
    accounting: mergeGovernorOpportunityPages(current, fresh),
    opportunityOffset: nextOpportunityOffset(fresh),
  };
}

export async function loadFeedViewer(
  address: string,
  includeOpportunities: boolean,
) {
  const [governance, profile] = await Promise.all([
    apiMyGovernance(
      includeOpportunities
        ? {
            opportunityState: "available",
            opportunityLimit: MAX_OPPORTUNITY_PAGE_SIZE,
          }
        : undefined,
    ),
    apiHuman(address),
  ]);
  const accounting = viewerAccounting(governance, address);
  return {
    chambers: [
      ...new Set([
        "general",
        ...(governance.myChamberIds ?? []).map((id) => id.toLowerCase()),
      ]),
    ],
    isGovernorActive: Boolean(profile.governorActive),
    governorOpportunities: includeOpportunities ? accounting : null,
  };
}

export async function loadUrgentFeed(input: {
  address?: string;
  chambers: string[];
  limit: number;
  isGovernorActive: boolean;
  governorOpportunities: GovernorOpportunityAccountingDto | null;
  continuation?: UrgentFeedContinuation;
  fillOpportunityPages?: boolean;
}) {
  let continuation = input.continuation;
  if (!continuation) {
    const requests = buildUrgentFeedRequests({
      address: input.address,
      chamberFilters: input.chambers,
      baseLimit: input.limit,
      stageLimit: FEED_MAX_PAGE_SIZE * 2,
      factionLimit: FEED_MIN_PAGE_SIZE,
    });
    const responses = await Promise.all(
      requests.map((request) => apiFeed(request)),
    );
    continuation = {
      events: responses.flatMap((response) => response.items),
      streams: requests.map((request, index) => ({
        request,
        cursor: responses[index].nextCursor ?? null,
      })),
      accounting: input.governorOpportunities,
      opportunityOffset: nextOpportunityOffset(input.governorOpportunities),
    };
  } else {
    const buffered = urgentItems(continuation, input);
    if (buffered.length < input.limit) {
      const previous = continuation;
      const [streams, opportunities] = await Promise.all([
        Promise.all(
          previous.streams.map(async (stream) => {
            if (!stream.cursor) return { stream, items: [] as FeedItemDto[] };
            const page = await apiFeed({
              ...stream.request,
              cursor: stream.cursor,
            });
            if (page.nextCursor === stream.cursor)
              throw new Error(
                "The urgent feed could not advance. Please try again.",
              );
            return {
              stream: { ...stream, cursor: page.nextCursor ?? null },
              items: page.items,
            };
          }),
        ),
        nextGovernorPage(previous, input.address),
      ]);
      continuation = {
        events: [...previous.events, ...streams.flatMap((page) => page.items)],
        streams: streams.map((page) => page.stream),
        accounting: opportunities.accounting,
        opportunityOffset: opportunities.opportunityOffset,
      };
    }
  }
  let available = urgentItems(continuation, input);
  // A page of "available" ballots can be entirely optional. The badge has
  // no Load more control, so fill its count from later opportunity pages
  // without repeatedly downloading unrelated event streams.
  let restarted = false;
  while (
    continuation.opportunityOffset !== null &&
    (available.length === 0 ||
      (input.fillOpportunityPages && available.length < input.limit))
  ) {
    const next = await nextGovernorPage(continuation, input.address);
    if (
      next.opportunityOffset !== null &&
      next.opportunityOffset <= continuation.opportunityOffset
    ) {
      if (restarted)
        throw new Error(
          "Governing opportunities could not advance. Please try again.",
        );
      restarted = true;
    }
    continuation = { ...continuation, ...next };
    available = urgentItems(continuation, input);
  }
  const hasMore =
    available.length > input.limit ||
    continuation.streams.some((stream) => Boolean(stream.cursor)) ||
    continuation.opportunityOffset !== null;
  return {
    items: available.slice(0, input.limit),
    hasMore,
    continuation: hasMore ? continuation : null,
  };
}

function urgentItems(
  continuation: UrgentFeedContinuation,
  input: { isGovernorActive: boolean; address?: string },
) {
  const { accounting } = continuation;
  return toGovernorAwareUrgentItems({
    eventItems: continuation.events,
    verifiedOpportunityItems: accounting
      ? accounting.items.map((item) =>
          governorOpportunityToFeedItem(item, accounting),
        )
      : [],
    isGovernorActive: input.isGovernorActive,
    viewerAddress: input.address,
    limit: Infinity,
  });
}
