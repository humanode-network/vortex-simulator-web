import type { ReactNode } from "react";

import { BallotStat, BallotStatsGrid } from "./BallotStat";
import type { getBallotStats } from "@/lib/ballotStats";

type ProposalVoteStatsGridProps = {
  stats: ReturnType<typeof getBallotStats>;
  quorumLabel: ReactNode;
  timeLabel: string;
  timeLeft: string;
};

export function ProposalVoteStatsGrid({
  stats,
  quorumLabel,
  timeLabel,
  timeLeft,
}: ProposalVoteStatsGridProps) {
  const {
    abstainPercentOfTotal,
    abstainTotal,
    engaged,
    passingDetail,
    passingLabel,
    quorumNeeded,
    quorumNeededPercent,
    quorumPercent,
    voterLabel,
    yesPercentOfQuorum,
    yesPercentOfTotal,
    yesTotal,
    noPercentOfTotal,
    noTotal,
  } = stats;
  return (
    <BallotStatsGrid>
      <BallotStat
        label={quorumLabel}
        value={`${quorumPercent}% / ${quorumNeededPercent}%`}
        detail={`${engaged} / ${quorumNeeded} ${voterLabel.toLowerCase()}`}
      />
      <BallotStat
        label="Vote split (%)"
        value={
          <>
            <span className="text-accent">{yesPercentOfTotal}%</span> /{" "}
            <span className="text-destructive">{noPercentOfTotal}%</span> /{" "}
            <span className="text-muted">{abstainPercentOfTotal}%</span>
          </>
        }
        detail={`${yesTotal} / ${noTotal} / ${abstainTotal}`}
      />
      <BallotStat label={timeLabel} value={timeLeft} />
      <BallotStat
        label="Passing (%)"
        value={`${yesPercentOfQuorum}% / ${passingLabel}`}
        detail={passingDetail}
      />
    </BallotStatsGrid>
  );
}
