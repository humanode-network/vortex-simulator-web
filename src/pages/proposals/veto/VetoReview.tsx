import { getProposalHrefForStage } from "@/lib/proposalListUi";
import { Link } from "react-router";
import { Button } from "@/components/primitives/button";
import { Surface } from "@/components/Surface";
import type { ChamberProposalPageDto } from "@/types/api";

type VetoReviewProps = {
  id: string;
  proposal: Pick<ChamberProposalPageDto, "votePassedAt" | "voteKind">;
  windowOpen: boolean;
};

export function VetoReview({ id, proposal, windowOpen }: VetoReviewProps) {
  const voteName =
    proposal.voteKind === "referendum" ? "Referendum" : "Chamber";
  return (
    <>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button asChild size="sm" variant="outline">
          <Link to={getProposalHrefForStage(id, "citizen_veto")}>
            Open Citizen Veto
          </Link>
        </Button>
        <Button asChild size="sm" variant="outline">
          <Link to={getProposalHrefForStage(id, "chamber_veto")}>
            Open Chamber Veto
          </Link>
        </Button>
      </div>
      <Surface
        variant="panelAlt"
        radius="2xl"
        shadow="tile"
        className="px-5 py-4 text-sm text-muted"
      >
        {!windowOpen
          ? proposal.votePassedAt
            ? "The post-vote veto period has ended. No further votes can be cast."
            : `${voteName} voting has ended. Check the proposal timeline for the outcome.`
          : proposal.votePassedAt
            ? "The ordinary vote passed. Earlier veto votes still count. Open Citizen Veto or Chamber Veto to change your vote during the 24-hour review. Only the final tally decides whether the proposal goes back for reconsideration."
            : "You can vote on a veto now. If the ordinary vote passes, you have 24 hours after passage to cast or change a veto vote."}
      </Surface>
    </>
  );
}
