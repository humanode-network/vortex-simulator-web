import { HintLabel } from "@/components/Hint";
import { StageDataTile } from "@/components/StageDataTile";
import type { getPoolProposalListStats } from "@/lib/proposalListUi";

export function ProposalPoolAttentionStats({
  stats,
  upvotes,
}: {
  stats: ReturnType<typeof getPoolProposalListStats>;
  upvotes: number;
}) {
  const basis =
    stats.activeGovernors === 1
      ? "1 Active Governor"
      : `${stats.activeGovernors} Active Governors`;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <StageDataTile
        title={
          <HintLabel termId="quorum_of_attention" termText="Attention quorum" />
        }
        description={`${stats.attentionNeededPercent}% of ${basis}, rounded up`}
        value={`${stats.engaged} / ${stats.engagedNeeded} engaged`}
        tone={stats.meetsAttention ? "ok" : "warn"}
      />
      <StageDataTile
        title={<HintLabel termId="upvote_floor" termText="Upvote floor" />}
        description={`${stats.upvoteFloorFractionPercent}% of ${basis}, rounded up`}
        value={`${upvotes} / ${stats.upvoteFloor} upvotes`}
        tone={stats.meetsUpvoteFloor ? "ok" : "warn"}
      />
    </div>
  );
}
