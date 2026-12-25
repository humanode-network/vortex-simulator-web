import type { ChamberVetoProposalPageDto } from "@/types/api";
import { SectionHeader } from "@/components/SectionHeader";
import { BallotStat, BallotStatsGrid } from "../shared/BallotStat";
import { Surface } from "@/components/Surface";

export function ProposalChamberVetoStats({
  proposal,
}: {
  proposal: ChamberVetoProposalPageDto;
}) {
  const voteCount = proposal.chambers.reduce(
    (sum, chamber) =>
      sum + chamber.votes.veto + chamber.votes.keep + chamber.votes.abstain,
    0,
  );

  const { activeChambers, chamberThreshold, timeLeft, vetoingChambers } =
    proposal;
  return (
    <section className="space-y-4">
      <SectionHeader>Chamber veto window</SectionHeader>
      <p className="text-sm text-muted">
        Only chambers with at least one eligible voter count. The proposer
        cannot vote on their own proposal.
      </p>
      {voteCount === 0 ? (
        <Surface
          variant="panelAlt"
          radius="2xl"
          shadow="tile"
          className="px-5 py-4 text-sm text-muted"
        >
          No chamber veto initiated yet.
        </Surface>
      ) : null}
      <BallotStatsGrid>
        <BallotStat label="Time left" value={timeLeft} />
        <BallotStat label="Active chambers" value={String(activeChambers)} />
        <BallotStat
          label="Vetoing chambers"
          value={`${vetoingChambers} / ${chamberThreshold}`}
        />
        <BallotStat label="Threshold" value="Two-thirds" />
      </BallotStatsGrid>
    </section>
  );
}
