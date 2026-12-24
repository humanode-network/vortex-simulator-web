import { Surface } from "@/components/Surface";
import {
  CITIZEN_VETO_ELIGIBILITY,
  VetoButtons,
  type CitizenVetoButtonsProps,
} from "./VetoButtons";

export function ProposalCitizenVetoActions(props: CitizenVetoButtonsProps) {
  const { viewer, viewerIsProposer, vetoWindowOpen } = props;
  const guidance = !viewer.eligible
    ? "You were not in that group for this proposal."
    : viewer.currentVote
      ? `Your current vote is ${viewer.currentVote === "veto" ? "Veto" : "Keep"}.`
      : "Cast Veto to send the decision back for reconsideration, or Keep to leave it in place.";
  return (
    <>
      <Surface
        variant="panelAlt"
        radius="2xl"
        shadow="tile"
        className="mx-auto max-w-3xl px-5 py-4 text-sm text-muted"
      >
        <p className="font-semibold text-text">Citizen Veto</p>
        <p className="mt-2">
          {viewerIsProposer
            ? "You proposed this decision, so you cannot vote in its Citizen Veto."
            : `${CITIZEN_VETO_ELIGIBILITY} ${guidance}`}
        </p>
        <p className="mt-2 text-xs text-muted">
          {vetoWindowOpen
            ? "Veto votes can change until the deadline. The final tally decides whether the proposal returns for reconsideration."
            : "This veto window has ended."}
        </p>
      </Surface>
      <VetoButtons scope="citizen" {...props} />
    </>
  );
}
