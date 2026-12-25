import type { ReactNode } from "react";
import { ProposalPageHeader } from "@/components/ProposalPageHeader";
import type {
  ChamberVetoProposalPageDto,
  CitizenVetoProposalPageDto,
} from "@/types/api";
import { VoteSubmissionError } from "../shared/VoteSubmissionError";

type VetoPageHeaderProps = {
  id: string;
  proposal: ChamberVetoProposalPageDto | CitizenVetoProposalPageDto;
  submitError: string | null;
  children: ReactNode;
};

export function VetoPageHeader({
  id,
  proposal,
  submitError,
  children,
}: VetoPageHeaderProps) {
  const chamberVeto = "chambers" in proposal;
  return (
    <ProposalPageHeader
      title={`${proposal.title} — ${chamberVeto ? "Chamber" : "Citizen"} veto`}
      stage={chamberVeto ? "chamber_veto" : "citizen_veto"}
      proposalId={id}
      showFormationStage={proposal.formationEligible}
      chamber={proposal.chamber}
      proposer={proposal.proposer}
      stageLinks={{ vote: proposal.voteRoute }}
    >
      {proposal.milestoneIndex != null && (
        <p className="text-center text-sm font-semibold">
          Milestone vote: M{proposal.milestoneIndex}
        </p>
      )}
      {children}
      <VoteSubmissionError error={submitError} />
    </ProposalPageHeader>
  );
}
