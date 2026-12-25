import { ProposalPoolAttentionStats } from "../pool/ProposalPoolAttentionStats";
import { StageDataTile } from "@/components/StageDataTile";
import { Surface } from "@/components/Surface";
import {
  hasLeftPool,
  PoolVotingWindow,
  usePoolGraceSecondsLeft,
} from "../pool/PoolVotingWindow";
import type { PoolProposalPageDto } from "@/types/api";
import type { getBallotStats, getPoolStats } from "@/lib/ballotStats";

type ProposalPoolSnapshotProps = {
  pool: PoolProposalPageDto;
  stats: ReturnType<typeof getPoolStats>;
};

type ProposalChamberSnapshotProps = {
  formationEligible?: boolean;
  timeLeft: string;
  stats: ReturnType<typeof getBallotStats>;
};

export function ProposalPoolSnapshot({
  pool,
  stats,
}: ProposalPoolSnapshotProps) {
  const { upvotes, downvotes, poolGraceEndsAt, thresholdContext } = pool;
  const secondsLeft = usePoolGraceSecondsLeft(pool);
  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold text-text">Quorum of attention</p>

      <Surface
        variant="glass"
        radius="2xl"
        shadow="tile"
        className="flex flex-wrap items-center justify-center gap-4 px-6 py-5 text-lg font-semibold"
      >
        <span className="text-accent">{upvotes} upvotes</span>
        <span className="text-muted">·</span>
        <span className="text-destructive">{downvotes} downvotes</span>
      </Surface>
      <ProposalPoolAttentionStats stats={stats} upvotes={upvotes} />
      {hasLeftPool(pool) ? (
        <p className="text-center text-sm text-muted">Pool voting has ended.</p>
      ) : secondsLeft === 0 ? (
        <p className="text-center text-sm text-muted">
          The grace period has ended. Open the proposal to see the latest tally.
        </p>
      ) : (
        <PoolVotingWindow
          endsAt={poolGraceEndsAt}
          secondsLeft={secondsLeft}
          thresholdContext={thresholdContext}
        />
      )}
    </div>
  );
}

export function ProposalChamberSnapshot({
  formationEligible,
  stats,
  timeLeft,
}: ProposalChamberSnapshotProps) {
  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold text-text">Vote snapshot</p>

      <Surface
        variant="glass"
        radius="2xl"
        shadow="tile"
        className="space-y-3 px-5 py-4"
      >
        <div className="h-2 w-full overflow-hidden rounded-full bg-border">
          <div className="flex h-full w-full">
            <div
              className="h-full bg-accent"
              style={{ width: `${stats.yesWidth}%` }}
            />
            <div
              className="h-full bg-destructive"
              style={{ width: `${stats.noWidth}%` }}
            />
            <div
              className="h-full bg-muted"
              style={{ width: `${stats.abstainWidth}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-accent" />
              Yes {stats.yesTotal}
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-destructive" />
              No {stats.noTotal}
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-muted" />
              Abstain {stats.abstainTotal}
            </span>
          </div>
          <span>
            Total {stats.totalVotes} · Time left {timeLeft}
          </span>
        </div>
      </Surface>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <StageDataTile
          title="Voting quorum"
          description={`${stats.voterLabel} ${stats.engaged} / ${stats.eligibleVoters} (needs ${stats.quorumNeeded})`}
          value={`${stats.quorumPercent}% / ${stats.quorumNeededPercent}%`}
          tone={stats.meetsQuorum ? "ok" : "warn"}
        />
        <StageDataTile
          title="Passing"
          description={stats.passingDetail}
          value={`${stats.yesPercentOfQuorum}% yes`}
          tone={stats.meetsPassing ? "ok" : "warn"}
        />
        <StageDataTile
          title="Time left"
          description="Voting window"
          value={timeLeft}
        />
      </div>

      {formationEligible !== undefined && (
        <p className="text-xs text-muted">
          {formationEligible
            ? "If this passes, it moves to Formation for execution."
            : "If this passes, it stays a non-formation governance decision."}
        </p>
      )}
    </div>
  );
}
