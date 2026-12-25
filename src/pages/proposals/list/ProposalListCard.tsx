import { GlassyRecordCard } from "@/components/GlassyRecordCard";
import {
  getProposalListKeyStats,
  getProposalListPrimaryHref,
} from "@/lib/proposalListUi";
import type { ProposalListItemDto } from "@/types/api";
import { ProposalListCardFooter } from "./ProposalListCardFooter";
import { ProposalCardSnapshot } from "../shared/ProposalCardSnapshot";
import {
  getProposalCardPages,
  type ProposalStageDetailPages,
} from "../hooks/useExpandedProposalPages";

type ProposalListCardProps = {
  detailPages: ProposalStageDetailPages;
  expanded: boolean;
  onToggle: () => void;
  proposal: ProposalListItemDto;
};

export function ProposalListCard({
  detailPages,
  expanded,
  onToggle,
  proposal,
}: ProposalListCardProps) {
  const pages = getProposalCardPages(
    detailPages,
    proposal,
    proposal.id,
    expanded,
  );
  const { poolPage } = pages;
  const keyStats = getProposalListKeyStats({ proposal, ...pages });
  const inPoolGrace =
    proposal.stage === "pool" &&
    (poolPage
      ? Boolean(poolPage.poolGraceEndsAt)
      : Boolean(proposal.poolGraceEndsAt));

  return (
    <GlassyRecordCard
      association={
        proposal.initiative
          ? `Initiative · ${proposal.initiative.title}`
          : undefined
      }
      expanded={expanded}
      onToggle={onToggle}
      rail={expanded ? "action" : "idle"}
      meta={proposal.chamber}
      stage={proposal.stage}
      stageLabel={
        inPoolGrace
          ? "Pool grace"
          : proposal.summaryPill === "Finished"
            ? "Finished"
            : undefined
      }
      title={proposal.title}
      summary={proposal.summary}
      dateText={proposal.date}
    >
      <section className="space-y-5">
        <ProposalCardSnapshot source="list" item={proposal} pages={pages} />
        <ProposalListCardFooter
          ctaPrimary={proposal.ctaPrimary}
          keyStats={keyStats}
          primaryHref={getProposalListPrimaryHref(proposal)}
          proposer={proposal.proposer}
          proposerId={proposal.proposerId}
          proposalId={proposal.id}
          tags={proposal.tags}
        />
      </section>
    </GlassyRecordCard>
  );
}
