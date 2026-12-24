import type { RefObject } from "react";

import { GlassyRecordCard } from "@/components/GlassyRecordCard";
import { formatDateTime } from "@/lib/dateTime";
import { feedItemKey, proposalIdFromHref } from "@/lib/feedUi";
import {
  getFeedChamberStats,
  getFeedFormationStats,
  getFeedPoolStats,
} from "@/lib/feedStageStats";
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
        const {
          finishedPage,
          poolPage,
          formationPage,
          chamberPage,
          citizenVetoPage,
          chamberVetoPage,
        } = getProposalCardPages(detailPages, item, proposalId, expanded);

        const poolStats =
          item.stage === "pool" && poolPage ? getFeedPoolStats(poolPage) : null;

        const chamberStats =
          item.stage === "vote" && chamberPage
            ? getFeedChamberStats(chamberPage)
            : null;

        const formationStats =
          item.stage === "build" && formationPage
            ? getFeedFormationStats(formationPage)
            : null;
        const keyStats =
          finishedPage?.stats ??
          citizenVetoPage?.stats ??
          chamberVetoPage?.stats ??
          item.stats ??
          [];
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
              chamberPage={chamberPage}
              chamberStats={chamberStats}
              chamberVetoPage={chamberVetoPage}
              citizenVetoPage={citizenVetoPage}
              finishedPage={finishedPage}
              formationPage={formationPage}
              formationStats={formationStats}
              inviteActionBusy={inviteActionKey === itemKey}
              item={item}
              keyStats={keyStats}
              onInviteAccept={() => onInviteAccept(item)}
              onInviteDecline={() => onInviteDecline(item)}
              poolPage={poolPage}
              poolStats={poolStats}
            />
          </GlassyRecordCard>
        );
      })}
    </section>
  );
}
