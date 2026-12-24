import { VoteButton } from "@/components/VoteButton";
import { CITIZEN_VETO_ELIGIBILITY, RECORDED_VETO_CLASS } from "./VetoButtons";
import type { ChamberProposalPageDto } from "@/types/api";

type CitizenVetoActionsProps = {
  citizenVeto: ChamberProposalPageDto["citizenVeto"];
  viewerIsProposer: boolean;
  windowOpen: boolean;
  busy: boolean;
  submittingVeto: boolean;
  onVote: () => void;
};

export const CitizenVetoActions: React.FC<CitizenVetoActionsProps> = ({
  citizenVeto,
  viewerIsProposer,
  windowOpen,
  busy,
  submittingVeto,
  onVote,
}) => {
  const currentVote = citizenVeto.viewer.currentVote;
  const vetoRecorded = currentVote === "veto";
  const tone = currentVote === "keep" ? "neutral" : "destructive";
  const disabled =
    busy ||
    viewerIsProposer ||
    !windowOpen ||
    !citizenVeto.available ||
    !citizenVeto.viewer.eligible ||
    currentVote !== null;

  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <VoteButton
        tone={tone}
        label={
          submittingVeto
            ? "Casting veto..."
            : currentVote === "veto"
              ? "Citizen veto cast"
              : currentVote === "keep"
                ? "Citizen keep recorded"
                : "Citizen veto"
        }
        className={vetoRecorded ? RECORDED_VETO_CLASS : undefined}
        disabled={disabled}
        title={
          viewerIsProposer
            ? "You cannot veto your own proposal."
            : currentVote === "veto"
              ? "Your citizen veto is recorded. Open Citizen Veto to change it."
              : currentVote === "keep"
                ? "Your citizen keep vote is already recorded. Use the Citizen Veto tab to change it."
                : !windowOpen
                  ? "Veto window ended."
                  : !citizenVeto.available
                    ? "Citizen veto is exhausted for this decision."
                    : !citizenVeto.viewer.eligible
                      ? CITIZEN_VETO_ELIGIBILITY
                      : undefined
        }
        onClick={onVote}
      />
    </div>
  );
};
