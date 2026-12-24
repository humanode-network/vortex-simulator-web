import { useEffect, useEffectEvent, useReducer, useState } from "react";

import { loadFeedViewer } from "@/lib/feedUrgent";
import type { FeedScope } from "@/lib/feedScopeRouting";
import type { GovernorOpportunityAccountingDto } from "@/types/api";

export function useFeedChamberFilters(input: {
  address?: string | null;
  feedScope: FeedScope;
  loadError: string | null;
  onLoadError: (message: string) => void;
}) {
  const { address, feedScope, onLoadError } = input;
  const needsRetry = useEffectEvent(() => Boolean(input.loadError));
  const [chamberFilters, setChamberFilters] = useState<string[] | null>(null);
  const [chambersLoading, setChambersLoading] = useState(false);
  const [viewerGovernorActive, setViewerGovernorActive] = useState(false);
  const [governorOpportunities, setGovernorOpportunities] =
    useState<GovernorOpportunityAccountingDto | null>(null);
  const [revision, refreshUrgent] = useReducer((value: number) => value + 1, 0);
  const [eventRevision, refreshEvents] = useReducer(
    (value: number) => value + 1,
    0,
  );

  useEffect(() => {
    let active = true;
    if (feedScope !== "chambers" && feedScope !== "urgent") {
      setChamberFilters(null);
      setChambersLoading(false);
      setGovernorOpportunities(null);
      return () => {
        active = false;
      };
    }
    if (!address) {
      setChamberFilters([]);
      setChambersLoading(false);
      setGovernorOpportunities(null);
      return () => {
        active = false;
      };
    }
    setChambersLoading(true);
    let pending = false;
    let refreshRequested = false;
    let previous: string | undefined;
    const sync = async () => {
      if (!active) return;
      if (pending) {
        // A tab can regain focus while a final tally is still in flight.
        refreshRequested = true;
        return;
      }
      pending = true;
      try {
        const viewer = await loadFeedViewer(address, feedScope === "urgent");
        if (!active) return;
        // The snapshot ID covers restrictions and other changes on later pages.
        // An older server can only confirm an unchanged single-page result.
        const snapshot = JSON.stringify(viewer);
        const ledger = viewer.governorOpportunities;
        // A later opportunity page or an event stream may have failed
        // even though the viewer snapshot loaded successfully.
        if (
          !needsRetry() &&
          previous === snapshot &&
          (!ledger ||
            ledger.snapshotId ||
            ledger.page.total <= ledger.items.length)
        ) {
          // Invitations and other event streams change independently of the
          // Governor ledger. Refresh them without resetting the open list.
          if (feedScope === "urgent") refreshEvents();
          return;
        }
        previous = snapshot;
        setChamberFilters(viewer.chambers);
        setViewerGovernorActive(viewer.isGovernorActive);
        setGovernorOpportunities(viewer.governorOpportunities);
      } catch (error) {
        if (!active) return;
        previous = undefined;
        setChamberFilters([]);
        setViewerGovernorActive(false);
        setGovernorOpportunities(null);
        onLoadError((error as Error).message);
      } finally {
        pending = false;
        if (active && refreshRequested) {
          refreshRequested = false;
          void sync();
        } else if (active) setChambersLoading(false);
      }
    };
    void sync();
    const refreshVisible = () => {
      if (!document.hidden) void sync();
    };
    let timer: number | undefined;
    if (feedScope === "urgent") {
      timer = window.setInterval(refreshVisible, 60_000);
      window.addEventListener("focus", refreshVisible);
      document.addEventListener("visibilitychange", refreshVisible);
    }
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshVisible);
      document.removeEventListener("visibilitychange", refreshVisible);
    };
  }, [address, feedScope, onLoadError, revision]);

  return {
    chamberFilters,
    chambersLoading,
    eventRevision,
    governorOpportunities,
    refreshUrgent,
    viewerGovernorActive,
  };
}
