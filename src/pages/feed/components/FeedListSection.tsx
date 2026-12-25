import type { RefObject } from "react";

import { GlassyRecordCard } from "@/components/GlassyRecordCard";
import { formatDateTime } from "@/lib/dateTime";
import {
  feedItemKey,
  groupFeedItems,
  proposalIdFromHref,
  type FeedEntry,
} from "@/lib/feedUi";
import { governorVoteNeed } from "@/lib/governorOpportunityUi";
import type { FeedItemDto } from "@/types/api";
import {
  getProposalCardPages,
  type ProposalStageDetailPages,
} from "@/pages/proposals/hooks/useExpandedProposalPages";
import { FeedExpandedContent } from "./FeedExpandedContent";

type FeedListSectionProps = {
  detailPages: ProposalStageDetailPages;
  expandedKey: string | null;
  feedListRef: RefObject<HTMLDivElement | null>;
  inviteActionKey: string | null;
  onInviteAccept: (item: FeedItemDto) => void;
  onInviteDecline: (item: FeedItemDto) => void;
  onToggle: (key: string) => void;
  sortedFeed: FeedEntry[];
};

export function FeedListSection({
  detailPages,
  expandedKey,
  feedListRef,
  inviteActionKey,
  onInviteAccept,
  onInviteDecline,
  onToggle,
  sortedFeed,
}: FeedListSectionProps) {
  const renderRecord = (item: FeedEntry, index: number) => {
    const itemKey = feedItemKey(item);
    const proposalId = proposalIdFromHref(item.href) ?? item.id;
    const expanded = expandedKey === itemKey;
    const pages = getProposalCardPages(detailPages, item, proposalId, expanded);
    const rail =
      expanded || item.actionable ? "action" : index < 3 ? "recent" : "idle";

    return (
      <GlassyRecordCard
        key={itemKey}
        association={
          item.initiative ? `Initiative · ${item.initiative.title}` : undefined
        }
        expanded={expanded}
        onToggle={() => onToggle(itemKey)}
        rail={rail}
        meta={item.meta}
        stage={item.stage}
        title={item.title}
        summary={item.summary}
        dateText={formatDateTime(item.timestamp)}
      >
        <FeedExpandedContent
          pages={pages}
          inviteActionBusy={inviteActionKey === itemKey}
          item={item}
          onInviteAccept={() => onInviteAccept(item)}
          onInviteDecline={() => onInviteDecline(item)}
        />
      </GlassyRecordCard>
    );
  };
  return (
    <section
      ref={feedListRef}
      aria-live="polite"
      className="feed-stream"
      aria-label="Governance feed records"
    >
      {groupFeedItems(sortedFeed).map(({ key, items, need }, index) => {
        if (!need) return renderRecord(items[0]!, index);
        const { remaining, stage, currentRemaining } = need;
        const { needed, condition } = governorVoteNeed(
          need,
          stage === "pool" ? "Pool" : "Chamber",
        );
        const title = condition
          ? `${needed}${currentRemaining ? " · " : " "}${condition}`
          : needed;
        return (
          <section
            key={key}
            aria-label={title}
            className="grid min-w-0 gap-2 rounded-2xl border border-primary/30 bg-primary/5 p-3"
          >
            <header className="px-1">
              <h3 className="text-sm font-semibold text-text">{title}</h3>
              <p className="mt-1 text-xs text-muted">
                {items.length} {items.length === 1 ? "option" : "options"}{" "}
                shown.
                {items.length > remaining && (!condition || !currentRemaining)
                  ? remaining === 1
                    ? " Choose any one."
                    : ` Choose any ${remaining}.`
                  : null}
              </p>
            </header>
            {items.map(renderRecord)}
          </section>
        );
      })}
    </section>
  );
}
