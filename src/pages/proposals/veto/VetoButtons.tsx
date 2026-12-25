import { VoteButton, type VoteButtonTone } from "@/components/VoteButton";
import type {
  ChamberVetoVoteChoice,
  CitizenVetoVoteChoice,
} from "@/lib/apiClient";
import { getVetoActionGate } from "@/lib/proposalVetoUi";
import type {
  ChamberVetoProposalPageDto,
  CitizenVetoProposalPageDto,
} from "@/types/api";

export const CITIZEN_VETO_ELIGIBILITY =
  "Only Citizens captured when this veto window opened can vote here.";
export const RECORDED_VETO_CLASS =
  "bg-[var(--destructive)] text-[var(--destructive-foreground)] hover:bg-[var(--destructive)] hover:text-[var(--destructive-foreground)]";
const recordedClasses = {
  destructive: RECORDED_VETO_CLASS,
  accent:
    "bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent)] hover:text-[var(--accent-foreground)]",
  neutral:
    "bg-[var(--panel-alt)] text-[var(--text)] ring-1 ring-[var(--border-strong)] hover:bg-[var(--panel-alt)]",
};

type VetoWindowProps = {
  submitting: boolean;
  viewerIsProposer: boolean;
  vetoWindowOpen: boolean;
};

export type CitizenVetoButtonsProps = VetoWindowProps & {
  viewer: CitizenVetoProposalPageDto["viewer"];
  onVote: (choice: CitizenVetoVoteChoice) => void;
};

type VetoButtonsProps =
  | (CitizenVetoButtonsProps & { scope: "citizen" })
  | (VetoWindowProps & {
      scope: "chamber";
      viewer: ChamberVetoProposalPageDto["chambers"][number]["viewer"];
      onVote: (choice: ChamberVetoVoteChoice) => void;
    });

export function VetoButtons({
  scope,
  viewer,
  onVote,
  submitting,
  viewerIsProposer,
  vetoWindowOpen,
}: VetoButtonsProps) {
  const chamber = scope === "chamber";
  function button(
    choice: ChamberVetoVoteChoice,
    tone: VoteButtonTone,
    label: string,
    onClick: () => void,
  ) {
    const recorded = viewer.currentVote === choice;
    const vote = choice === "veto" ? choice : `${choice} vote`;
    const gate = getVetoActionGate({
      alreadyRecorded: recorded,
      alreadyRecordedReason: `Your ${scope} ${vote} is already recorded${chamber ? " here" : ""}.`,
      ineligibleReason: chamber
        ? "You are not eligible to vote in this chamber veto."
        : CITIZEN_VETO_ELIGIBILITY,
      submitting,
      viewerEligible: viewer.eligible,
      viewerIsProposer,
      windowOpen: vetoWindowOpen,
    });
    const recordedLabel = choice === "abstain" ? "Abstaining" : `${label} cast`;
    return (
      <VoteButton
        tone={tone}
        label={
          !chamber && submitting
            ? `Casting ${choice}...`
            : recorded
              ? recordedLabel
              : label
        }
        className={recorded ? recordedClasses[tone] : undefined}
        {...gate}
        onClick={onClick}
      />
    );
  }
  return (
    <div
      className={
        chamber
          ? "flex flex-wrap gap-2"
          : "flex flex-wrap items-center justify-center gap-3"
      }
    >
      {button("veto", "destructive", "Veto", () => onVote("veto"))}
      {button("keep", chamber ? "accent" : "neutral", "Keep", () =>
        onVote("keep"),
      )}
      {chamber &&
        button("abstain", "neutral", "Abstain", () => onVote("abstain"))}
    </div>
  );
}
