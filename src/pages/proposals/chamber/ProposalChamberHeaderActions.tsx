import { Surface } from "@/components/Surface";
import { formatDateTime } from "@/lib/dateTime";
import { formatLoadError } from "@/lib/errorFormatting";
import type { getProposalOrdinaryVoteGate } from "@/lib/proposalUi";
import type { ChamberProposalPageDto } from "@/types/api";
import { VetoReview } from "../veto/VetoReview";
import { CitizenVetoActions } from "../veto/CitizenVetoActions";
import { ProposalOrdinaryVoteActions } from "../shared/ProposalOrdinaryVoteActions";

type OrdinaryVoteChoice = "yes" | "no" | "abstain";

type ProposalChamberHeaderActionsProps = {
  id: string | undefined;
  milestoneVoteIndex: number | null;
  onCitizenVetoVote: () => void;
  onVote: (choice: OrdinaryVoteChoice, score?: number) => void;
  ordinaryVoteGate: ReturnType<typeof getProposalOrdinaryVoteGate>;
  proposal: ChamberProposalPageDto;
  scoreLabel: "CM" | "MM" | null;
  setYesScore: (score: number) => void;
  submitError: string | null;
  submitting: boolean;
  submittingVeto: boolean;
  vetoWindowOpen: boolean;
  viewerIsProposer: boolean;
  viewerVoteLabel: string | null;
  yesScore: number;
};

export const ProposalChamberHeaderActions: React.FC<
  ProposalChamberHeaderActionsProps
> = ({
  id,
  milestoneVoteIndex,
  onCitizenVetoVote,
  onVote,
  ordinaryVoteGate,
  proposal,
  scoreLabel,
  setYesScore,
  submitError,
  submitting,
  submittingVeto,
  vetoWindowOpen,
  viewerIsProposer,
  viewerVoteLabel,
  yesScore,
}) => {
  return (
    <>
      {milestoneVoteIndex !== null ? (
        <Surface
          variant="panelAlt"
          radius="2xl"
          shadow="tile"
          className="mx-auto px-4 py-2 text-xs font-semibold text-muted"
        >
          Milestone vote: M{milestoneVoteIndex}
        </Surface>
      ) : null}
      <ProposalOrdinaryVoteActions
        gate={ordinaryVoteGate}
        onVote={onVote}
        score={
          proposal.scoreEnabled && scoreLabel
            ? {
                label: scoreLabel,
                onChange: setYesScore,
                value: yesScore,
              }
            : null
        }
      />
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
      {proposal.viewerVote && !viewerIsProposer ? (
        <Surface
          variant="panelAlt"
          radius="2xl"
          shadow="tile"
          className="px-5 py-4 text-sm text-muted"
        >
          Your current vote:{" "}
          <span className="font-semibold text-text">{viewerVoteLabel}</span>
          <span className="block text-xs text-muted">
            Recorded {formatDateTime(proposal.viewerVote.updatedAt)}
          </span>
        </Surface>
      ) : null}
    </>
  );
};
