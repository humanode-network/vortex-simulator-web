import { useProposalTimeline } from "../hooks/useProposalPageData";
import { ProposalPageShell } from "./ProposalPageShell";
import { ProposalTimelineSection } from "./ProposalTimelineSection";

// Historical routes never mount the live ballot. Stage navigation can request
// all transitions, while individual records always identify one snapshot.
export function VoteHistory({
  id,
  params,
}: {
  id: string;
  params: URLSearchParams;
}) {
  const stage = params.get("snapshotStage");
  const snapshotId = params.get("snapshotId");
  const history = useProposalTimeline(id, { snapshotId, snapshotStage: stage });
  const snapshots = history?.items.filter(
    (item) =>
      item.snapshot?.fromStage === stage &&
      (snapshotId === null || snapshotId === item.id),
  );
  return (
    <ProposalPageShell>
      <h1 className="text-xl font-semibold text-text">Voting history</h1>
      {history?.error || snapshots?.length ? (
        <ProposalTimelineSection
          error={history?.error ?? null}
          items={snapshots ?? []}
        />
      ) : (
        <p role="status">
          {history
            ? "No recorded result is available for this vote."
            : "Loading voting history…"}
        </p>
      )}
    </ProposalPageShell>
  );
}
