import type { GovernorOpportunityItemDto } from "@/types/api";

export function voteSnapshotHref(
  proposalId: string,
  stage: GovernorOpportunityItemDto["stage"],
  snapshotId: string,
) {
  const route = stage === "pool" ? "pp" : "chamber";
  const query = new URLSearchParams({ snapshotStage: stage, snapshotId });
  return `/app/proposals/${encodeURIComponent(proposalId)}/${route}?${query}`;
}

// A stage can recur. Only link an occurrence to its own recorded transition.
export function getVoteHistoryHref(item: GovernorOpportunityItemDto) {
  return item.closedAt && item.snapshotId
    ? voteSnapshotHref(item.proposalId, item.stage, item.snapshotId)
    : null;
}
