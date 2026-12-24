import { Surface } from "@/components/Surface";
import { formatLoadError } from "@/lib/errorFormatting";
import type { getProposalOrdinaryVoteGate } from "@/lib/proposalUi";
import type { ChamberProposalPageDto } from "@/types/api";
import { VetoReview } from "../veto/VetoReview";
import { CitizenVetoActions } from "../veto/CitizenVetoActions";
import { ProposalOrdinaryVoteActions } from "../shared/ProposalOrdinaryVoteActions";

type OrdinaryVoteChoice = "yes" | "no" | "abstain";

type ProposalReferendumHeaderActionsProps = {
  id: string | undefined;
  onCitizenVetoVote: () => void;
  onVote: (choice: OrdinaryVoteChoice) => void;
  ordinaryVoteGate: ReturnType<typeof getProposalOrdinaryVoteGate>;
  proposal: ChamberProposalPageDto;
  submitError: string | null;
  submitting: boolean;
  submittingVeto: boolean;
  vetoWindowOpen: boolean;
  viewerIsProposer: boolean;
};

export const ProposalReferendumHeaderActions: React.FC<
  ProposalReferendumHeaderActionsProps
> = ({
  id,
  onCitizenVetoVote,
  onVote,
  ordinaryVoteGate,
  proposal,
  submitError,
  submitting,
  submittingVeto,
  vetoWindowOpen,
  viewerIsProposer,
}) => {
  return (
    <>
      <Surface
        variant="panelAlt"
        radius="2xl"
        shadow="tile"
        className="mx-auto px-4 py-2 text-xs font-semibold text-muted"
      >
        All active human nodes can vote
      </Surface>
      <ProposalOrdinaryVoteActions gate={ordinaryVoteGate} onVote={onVote} />
      <CitizenVetoActions
        citizenVeto={proposal.citizenVeto}
        viewerIsProposer={viewerIsProposer}
        windowOpen={vetoWindowOpen}
        busy={submitting}
        submittingVeto={submittingVeto}
        onVote={onCitizenVetoVote}
      />
      <VetoReview id={id} proposal={proposal} windowOpen={vetoWindowOpen} />
      {submitError ? (
        <Surface
          variant="panelAlt"
          radius="2xl"
          shadow="tile"
          className="px-5 py-4 text-sm text-destructive"
        >
          {formatLoadError(submitError)}
        </Surface>
      ) : null}
    </>
  );
};
