import { HintLabel } from "@/components/Hint";
import { StageDataTile } from "@/components/StageDataTile";
import type { getPoolProposalListStats } from "@/lib/proposalListUi";
import type { PoolProposalPageDto } from "@/types/api";

export function ProposalPoolAttentionStats({
  stats,
  pool,
}: {
  stats: ReturnType<typeof getPoolProposalListStats>;
  pool: PoolProposalPageDto;
}) {
  const basis = stats.activeGovernors;
  const quorum = pool.thresholdContext?.quorumThreshold;
  const saved = quorum?.source === "snapshot";
  return (
    <>
      <p className="text-sm text-muted">
        {saved && quorum.snapshotActiveGovernors === 0
          ? `0 eligible Active Governors at opening · Minimum quorum basis of ${basis}`
          : `${saved ? "Saved quorum basis" : "Quorum basis"} · ${basis} ${basis === 1 ? "Governor" : "Governors"} for this Pool`}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <StageDataTile
          title={
            <HintLabel
              termId="quorum_of_attention"
              termText="Attention quorum"
            />
          }
          description={`${stats.attentionNeededPercent}% of ${basis}, rounded up`}
          value={`${stats.engaged} / ${stats.engagedNeeded} engaged`}
          tone={stats.meetsAttention ? "ok" : "warn"}
        />
        <StageDataTile
          title={<HintLabel termId="upvote_floor" termText="Upvote floor" />}
          description={`${stats.upvoteFloorFractionPercent}% of ${basis}, rounded up`}
          value={`${pool.upvotes} / ${stats.upvoteFloor} upvotes`}
          tone={stats.meetsUpvoteFloor ? "ok" : "warn"}
        />
      </div>
    </>
  );
}
