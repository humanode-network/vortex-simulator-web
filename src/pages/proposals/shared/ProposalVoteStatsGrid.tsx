import type { ReactNode } from "react";

import { StatTile } from "@/components/StatTile";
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
    <div className="grid gap-3 text-sm text-text sm:grid-cols-2 lg:grid-cols-4">
      <StatTile
        label={quorumLabel}
        value={
          <>
            <span>
              {quorumPercent}% / {quorumNeededPercent}%
            </span>
            <span className="text-xs font-semibold text-muted">
              {engaged} / {quorumNeeded} {voterLabel.toLowerCase()}
            </span>
          </>
        }
        variant="panel"
        className="flex min-h-24 flex-col items-center justify-center gap-1 py-4"
        valueClassName="flex flex-col items-center gap-1 text-2xl font-semibold"
      />
      <StatTile
        label="Vote split (%)"
        value={
          <>
            <span>
              <span className="text-accent">{yesPercentOfTotal}%</span> /{" "}
              <span className="text-destructive">{noPercentOfTotal}%</span> /{" "}
              <span className="text-muted">{abstainPercentOfTotal}%</span>
            </span>
            <span className="text-xs font-semibold text-muted">
              {yesTotal} / {noTotal} / {abstainTotal}
            </span>
          </>
        }
        variant="panel"
        className="flex min-h-24 flex-col items-center justify-center gap-1 py-4"
        valueClassName="flex flex-col items-center gap-1 text-2xl font-semibold"
      />
      <StatTile
        label={timeLabel}
        value={timeLeft}
        variant="panel"
        className="flex min-h-24 flex-col items-center justify-center gap-1 py-4"
        valueClassName="text-2xl font-semibold"
      />
      <StatTile
        label="Passing (%)"
        value={
          <>
            <span>
              {yesPercentOfQuorum}% / {passingLabel}
            </span>
            <span className="text-xs font-semibold text-muted">
              {passingDetail}
            </span>
          </>
        }
        variant="panel"
        className="flex min-h-24 flex-col items-center justify-center gap-1 py-4"
        valueClassName="flex flex-col items-center gap-1 text-2xl font-semibold"
      />
    </div>
  );
}
