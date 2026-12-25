import type { RefObject } from "react";

import { GlassyRecordCard } from "@/components/GlassyRecordCard";
import { formatDateTime } from "@/lib/dateTime";
import { feedItemKey, proposalIdFromHref } from "@/lib/feedUi";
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
  sortedFeed: FeedItemDto[];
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
  return (
    <section
      ref={feedListRef}
      aria-live="polite"
      className="feed-stream"
      aria-label="Governance feed records"
    >
      {sortedFeed.map((item, index) => {
        const itemKey = feedItemKey(item);
        const proposalId = proposalIdFromHref(item.href) ?? item.id;
        const expanded = expandedKey === itemKey;
        const pages = getProposalCardPages(
          detailPages,
          item,
          proposalId,
          expanded,
        );
        const rail =
          expanded || item.actionable
            ? "action"
            : index < 3
              ? "recent"
              : "idle";

        return (
          <GlassyRecordCard
            key={itemKey}
            association={
              item.initiative
                ? `Initiative · ${item.initiative.title}`
                : undefined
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
      })}
    </section>
  );
}
