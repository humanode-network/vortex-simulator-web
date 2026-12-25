import type { ChamberProposalPageDto, PoolProposalPageDto } from "@/types/api";

const DEFAULT_PASSING_FRACTION = 2 / 3;

type BallotStatsInput = Pick<
  ChamberProposalPageDto,
  "activeGovernors" | "votes" | "quorumNeeded"
> &
  Partial<
    Pick<
      ChamberProposalPageDto,
      | "attentionQuorum"
      | "eligibleVoters"
      | "voteKind"
      | "voterLabel"
      | "thresholdContext"
    >
  >;

// The API includes the additional referendum voter in quorumNeeded. Use the
// integer thresholds for the decision, and round only the display percentages.
export function getBallotStats(page: BallotStatsInput) {
  const { yes: yesTotal, no: noTotal, abstain: abstainTotal } = page.votes;
  const engaged = yesTotal + noTotal + abstainTotal;
  const eligibleVoters = Math.max(
    1,
    page.eligibleVoters ?? page.activeGovernors,
  );
  const referendum = page.voteKind === "referendum";
  const quorumNeeded =
    page.quorumNeeded ??
    Math.min(
      eligibleVoters,
      Math.ceil(eligibleVoters * (page.attentionQuorum ?? 0.33)) +
        (referendum ? 1 : 0),
    );
  const passing =
    page.thresholdContext?.quorumThreshold?.passingFraction ??
    DEFAULT_PASSING_FRACTION;
  const yesNeeded = Math.ceil(engaged * passing);
  const width = (count: number) => (engaged ? (count / engaged) * 100 : 0);
  const yesWidth = width(yesTotal);
  const noWidth = width(noTotal);
  const abstainWidth = width(abstainTotal);
  return {
    activeGovernors: eligibleVoters,
    eligibleVoters,
    voterLabel: page.voterLabel ?? (referendum ? "Human nodes" : "Governors"),
    yesTotal,
    noTotal,
    abstainTotal,
    totalVotes: engaged,
    engaged,
    quorumNeeded,
    quorumPercent: Math.round((engaged / eligibleVoters) * 100),
    quorumNeededPercent: Math.round((quorumNeeded / eligibleVoters) * 100),
    meetsQuorum: quorumNeeded > 0 && engaged >= quorumNeeded,
    yesNeeded,
    passingLabel:
      passing === DEFAULT_PASSING_FRACTION
        ? "66⅔%"
        : `${Math.round(passing * 1000) / 10}%`,
    passingDetail:
      engaged === 0
        ? "No votes cast yet"
        : `${yesNeeded} yes ${yesNeeded === 1 ? "vote" : "votes"} needed at current participation`,
    meetsPassing: engaged > 0 && yesTotal >= yesNeeded,
    yesPercentOfQuorum: Math.round(yesWidth * 10) / 10,
    yesWidth,
    noWidth,
    abstainWidth,
    yesPercentOfTotal: Math.round(yesWidth),
    noPercentOfTotal: Math.round(noWidth),
    abstainPercentOfTotal: Math.round(abstainWidth),
  };
}

export type PoolStatsInput = Pick<
  PoolProposalPageDto,
  | "activeGovernors"
  | "attentionQuorum"
  | "downvotes"
  | "thresholdContext"
  | "upvoteFloor"
  | "upvotes"
>;

export function getPoolStats(poolPage: PoolStatsInput) {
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
