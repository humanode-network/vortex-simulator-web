import type { CitizenVetoProposalPageDto } from "@/types/api";
import { calculateCitizenVetoSupportPercent } from "@/lib/proposalVetoUi";
import { SectionHeader } from "@/components/SectionHeader";
import { BallotStat, BallotStatsGrid } from "../shared/BallotStat";
import { Surface } from "@/components/Surface";

export function ProposalCitizenVetoStats({
  proposal,
}: {
  proposal: CitizenVetoProposalPageDto;
}) {
  const castVotes = proposal.votes.veto + proposal.votes.keep;
  const quorumPercent =
    proposal.eligibleCitizens > 0
      ? Math.round((castVotes / proposal.eligibleCitizens) * 100)
      : 0;
  const vetoPercent = calculateCitizenVetoSupportPercent({
    vetoVotes: proposal.votes.veto,
    eligibleCitizens: proposal.eligibleCitizens,
  });
  const {
    attemptsRemaining,
    attemptsUsed,
    quorumNeeded,
    timeLeft,
    vetoNeeded,
    votes: { veto: vetoVotes },
  } = proposal;
  return (
    <section className="space-y-4">
      <SectionHeader>Citizen veto window</SectionHeader>
      {castVotes === 0 ? (
        <Surface
          variant="panelAlt"
          radius="2xl"
          shadow="tile"
          className="px-5 py-4 text-sm text-muted"
        >
          No Citizen Veto votes yet.
        </Surface>
      ) : null}
      <BallotStatsGrid>
        <BallotStat label="Time left" value={timeLeft} />
        <BallotStat
          label="Participation"
          value={`${castVotes} / ${quorumNeeded}`}
          detail={`${quorumPercent}% of eligible Citizens`}
        />
        <BallotStat
          label="Veto threshold"
          value={`${vetoVotes} / ${vetoNeeded}`}
          detail={`${vetoPercent}% of eligible Citizens`}
        />
        <BallotStat
          label="Attempts left"
          value={attemptsRemaining}
          detail={`${attemptsUsed} of ${attemptsUsed + attemptsRemaining} used`}
        />
      </BallotStatsGrid>
    </section>
  );
}
