import type { GovernorOpportunityItemDto } from "@/types/api";

// Without a saved transition ID the vote route shows the whole read-only
// Chamber history, so a newer milestone cannot be mistaken for this ballot.
export function getVoteHistoryHref(item: GovernorOpportunityItemDto) {
  const proposal = `/app/proposals/${encodeURIComponent(item.proposalId)}`;
  if (item.stage === "pool") return `${proposal}/pp?snapshotStage=pool`;
  const query = new URLSearchParams({ snapshotStage: "vote" });
  if (item.snapshotId) query.set("snapshotId", item.snapshotId);
  return `${proposal}/chamber?${query}`;
}
