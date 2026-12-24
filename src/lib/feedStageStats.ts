import { parseRatio } from "@/lib/dtoParsers";
import type {
  FormationProposalPageDto,
  PoolProposalPageDto,
} from "@/types/api";

export function getFeedPoolStats(poolPage: PoolProposalPageDto) {
  const activeGovernors = Math.max(1, poolPage.activeGovernors);
  const engaged = poolPage.upvotes + poolPage.downvotes;
  const attentionPercent = Math.round((engaged / activeGovernors) * 100);
  const attentionNeededPercent = Math.round(poolPage.attentionQuorum * 100);
  const upvoteFloorFractionPercent = Math.round(
    ((poolPage.thresholdContext?.quorumThreshold?.upvoteFloorFraction ?? 0.1) *
      1000) /
      10,
  );
  const upvoteFloorProgressPercent = Math.round(
    Math.min(
      1,
      poolPage.upvoteFloor > 0 ? poolPage.upvotes / poolPage.upvoteFloor : 0,
    ) * upvoteFloorFractionPercent,
  );
  const meetsAttention = engaged / activeGovernors >= poolPage.attentionQuorum;
  const meetsUpvoteFloor = poolPage.upvotes >= poolPage.upvoteFloor;
  const engagedNeeded = Math.ceil(poolPage.attentionQuorum * activeGovernors);

  return {
    activeGovernors,
    engaged,
    attentionPercent,
    attentionNeededPercent,
    upvoteFloorFractionPercent,
    upvoteFloorProgressPercent,
    meetsAttention,
    meetsUpvoteFloor,
    engagedNeeded,
    upvoteFloor: poolPage.upvoteFloor,
  };
}

export { getBallotStats as getFeedChamberStats } from "@/lib/ballotStats";

export function getFeedFormationStats(formationPage: FormationProposalPageDto) {
  const progressRaw = Number.parseInt(
    formationPage.progress.replace("%", ""),
    10,
  );
  const progressValue = Number.isFinite(progressRaw) ? progressRaw : 0;

  return {
    progressValue,
    team: parseRatio(formationPage.teamSlots),
    milestones: parseRatio(formationPage.milestones),
  };
}
