import {
  apiCitizenVetoVote,
  type CitizenVetoVoteChoice,
  apiProposalCitizenVetoPage,
} from "@/lib/apiClient";
import { viewerIsProposalAuthor } from "@/lib/proposalUi";
import { useAuth } from "@/app/auth/AuthContext";
import { withVoteRoute, type VotePageProps } from "./shared/VoteRoute";
import { BallotDetails } from "./shared/ProposalDetailsSections";
import { VetoPageHeader } from "./veto/VetoPageHeader";
import { ProposalCitizenVetoActions } from "./veto/ProposalCitizenVetoActions";
import { ProposalCitizenVetoStats } from "./veto/ProposalCitizenVetoStats";
import type { CitizenVetoProposalPageDto } from "@/types/api";

function CitizenVetoPage({
  id,
  proposal,
  submitVote,
  submitError,
  submitting,
  vetoWindowOpen,
}: VotePageProps<CitizenVetoProposalPageDto>) {
  const auth = useAuth();
  const viewerIsProposer = viewerIsProposalAuthor(
    auth.address,
    proposal.proposerId,
  );
  const handleVote = async (choice: CitizenVetoVoteChoice) => {
    if (!vetoWindowOpen || viewerIsProposer || !proposal.viewer.eligible)
      return;
    await submitVote("veto", (identity) =>
      apiCitizenVetoVote({ ...identity, choice }),
    );
  };

  return (
    <>
      <VetoPageHeader id={id} proposal={proposal} submitError={submitError}>
        <ProposalCitizenVetoActions
          onVote={handleVote}
          submitting={submitting}
          vetoWindowOpen={vetoWindowOpen}
          viewer={proposal.viewer}
          viewerIsProposer={viewerIsProposer}
        />
      </VetoPageHeader>

      <ProposalCitizenVetoStats proposal={proposal} />

      <BallotDetails proposal={proposal} />
    </>
  );
}

export default withVoteRoute(
  "Citizen veto",
  apiProposalCitizenVetoPage,
  CitizenVetoPage,
);
