import { useCallback, useEffect, useRef, useState } from "react";

import {
  apiProposalTimeline,
  type ProposalTimelineQuery,
} from "@/lib/apiClient";
import type { ProposalTimelineItemDto } from "@/types/api";

type UseProposalPageDataOptions<TPage> = {
  id?: string;
  loadPage: (id: string) => Promise<TPage>;
  pageErrorFallback: string;
  timelineRevision?: (page: TPage) => string;
};

export function useProposalPageData<TPage>({
  id,
  loadPage,
  pageErrorFallback,
  timelineRevision,
}: UseProposalPageDataOptions<TPage>) {
  const [page, setPage] = useState<TPage | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const latestRequest = useRef(0);

  const reloadPage = useCallback(async () => {
    if (!id) return null;
    const request = ++latestRequest.current;
    const nextPage = await loadPage(id);
    if (request !== latestRequest.current) return null;
    setPage(nextPage);
    setLoadError(null);
    return nextPage;
  }, [id, loadPage]);

  useEffect(() => {
    if (!id) return;
    let active = true;
    void reloadPage().catch((error) => {
      if (!active) return;
      setPage(null);
      setLoadError(error?.message ?? pageErrorFallback);
    });
    return () => {
      active = false;
      latestRequest.current++;
    };
  }, [id, reloadPage, pageErrorFallback]);

  // A new milestone can replace a ballot without changing the route. Wait
  // for its identity, but never block voting on a slow history request.
  const revision = timelineRevision
    ? page
      ? timelineRevision(page)
      : null
    : "";
  const currentHistory = useProposalTimeline(id, { revision });
  return {
    loadError,
    page,
    reloadPage,
    setPage,
    timeline: currentHistory?.items ?? [],
    timelineError: currentHistory?.error ?? null,
  };
}

export function useProposalTimeline(
  id: string | undefined,
  {
    revision = "",
    snapshotId = null,
    snapshotStage = null,
  }: ProposalTimelineQuery & { revision?: string | null },
) {
  const [history, setHistory] = useState<{
    id: string;
    revision: string;
    snapshotId: string | null;
    snapshotStage: string | null;
    items: ProposalTimelineItemDto[];
    error: string | null;
  } | null>(null);
  useEffect(() => {
    if (!id || revision === null) return;
    let active = true;
    const request = { id, revision, snapshotId, snapshotStage };
    void apiProposalTimeline(id, { snapshotId, snapshotStage }).then(
      ({ items }) => {
        if (active) setHistory({ ...request, items, error: null });
      },
      (error) => {
        if (!active) return;
        setHistory({
          ...request,
          items: [],
          error: error?.message ?? "Failed to load timeline",
        });
      },
    );
    return () => {
      active = false;
    };
  }, [id, revision, snapshotId, snapshotStage]);
  return history?.id === id &&
    history?.revision === revision &&
    history?.snapshotId === snapshotId &&
    history?.snapshotStage === snapshotStage
    ? history
    : null;
}
