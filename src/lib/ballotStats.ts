import type { ChamberProposalPageDto } from "@/types/api";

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
    page.thresholdContext?.quorumThreshold?.passingFraction ?? 2 / 3;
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
      passing === 2 / 3 ? "66⅔%" : `${Math.round(passing * 1000) / 10}%`,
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
