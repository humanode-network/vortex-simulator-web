import { useEffect, useState, type ComponentType } from "react";
import { useParams, useSearchParams } from "react-router";

import { useAuth } from "@/app/auth/AuthContext";
import { apiProposalTimeline } from "@/lib/apiClient";
import type { ProposalTimelineItemDto } from "@/types/api";
import { ProposalPageShell } from "./ProposalPageShell";
import { ProposalTimelineSection } from "./ProposalTimelineSection";

// Historical links must never mount a live ballot. Older stage links have
// no event ID, so show the recorded transitions for that stage together.
function VoteHistory({
  id,
  stage,
  eventId,
}: {
  id: string;
  stage: string;
  eventId: string | null;
}) {
  const [items, setItems] = useState<ProposalTimelineItemDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    void apiProposalTimeline(id).then(
      (timeline) => {
        if (active) setItems(timeline.items);
      },
      (error: Error) => {
        if (active) setError(error.message);
      },
    );
    return () => {
      active = false;
    };
  }, [id]);
  const snapshots = items?.filter(
    (item) =>
      item.snapshot?.fromStage === stage && (!eventId || eventId === item.id),
  );
  return (
    <ProposalPageShell>
      <h1 className="text-xl font-semibold text-text">Voting history</h1>
      {error || snapshots?.length ? (
        <ProposalTimelineSection error={error} items={snapshots ?? []} />
      ) : (
        <p role="status">
          {items
            ? "No recorded result is available for this vote."
            : "Loading voting history…"}
        </p>
      )}
    </ProposalPageShell>
  );
}

export type VoteRouteProps = {
  id: string;
  onWalletChangeRejected: (proposalId: string | null) => void;
};

export function withVoteRoute(Page: ComponentType<VoteRouteProps>) {
  return function VoteRoute() {
    const { id } = useParams();
    const [params] = useSearchParams();
    const { address } = useAuth();
    const [rejectedFor, setRejectedFor] = useState<string | null>(null);
    if (!id) return null;
    const stage = params.get("snapshotStage");
    if (stage)
      return (
        <VoteHistory
          key={id}
          id={id}
          stage={stage}
          eventId={params.get("snapshotId")}
        />
      );
    return (
      <>
        {rejectedFor === id && (
          <p role="alert" className="text-center text-sm text-destructive">
            The connected wallet changed. Your vote was not recorded.
          </p>
        )}
        <Page
          key={`${id}:${address}`}
          id={id}
          onWalletChangeRejected={setRejectedFor}
        />
      </>
    );
  };
}
