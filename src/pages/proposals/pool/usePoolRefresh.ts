import { useCallback, useEffect, useEffectEvent } from "react";

import { useVerifyViewer } from "@/app/auth/AuthContext";
import { apiProposalPoolPage } from "@/lib/apiClient";
import {
  hasLeftPool,
  poolSecondsRemaining,
  samplePoolPage,
  type TimedPoolPage,
} from "./PoolVotingWindow";

export function useTimedPoolLoader() {
  const verifyViewer = useVerifyViewer();
  return useCallback(
    async (
      id: string,
      previous?: TimedPoolPage | null,
    ): Promise<TimedPoolPage> => {
      const page = samplePoolPage(await apiProposalPoolPage(id), previous);
      await verifyViewer(page.viewerAddress);
      return page;
    },
    [verifyViewer],
  );
}

// Stage sync handles navigation. A grace period can also start or end
// without a stage change, including when another Governor casts a ballot.
export function usePoolRefresh({
  id,
  initialPage,
  setProposal,
  syncStage,
}: {
  id?: string;
  initialPage?: TimedPoolPage | null;
  setProposal: (page: TimedPoolPage) => void;
  syncStage?: () => Promise<boolean>;
}) {
  const getInitial = useEffectEvent(() => initialPage);
  const loadTimedPoolPage = useTimedPoolLoader();
  useEffect(() => {
    if (!id) return;
    let active = true;
    let pending = false;
    let refocused = false;
    let timer: number;
    let page = getInitial();
    const needsSync = () =>
      page && (hasLeftPool(page) || poolSecondsRemaining(page) === 0);
    const refresh = async () => {
      if (!active) return;
      if (pending) {
        // The outstanding read can predate a vote in another tab.
        if (!document.hidden) refocused = true;
        return;
      }
      window.clearTimeout(timer);
      pending = true;
      try {
        if (document.hidden) return;
        const due = needsSync();
        if (due && (await syncStage?.())) return;
        if (!active) return;
        page = await loadTimedPoolPage(id, page);
        if (!active) return;
        // Historical Pool reads succeed after withdrawal or advancement.
        // A cleared deadline alone cannot distinguish them from reopening.
        if (!due && needsSync() && (await syncStage?.())) return;
        if (active && !refocused) setProposal(page);
      } catch {
        // Keep the last server state through transient poll failures.
      } finally {
        pending = false;
        if (active && refocused) {
          refocused = false;
          void refresh();
        } else if (active) schedule();
      }
    };
    function schedule() {
      window.clearTimeout(timer);
      const seconds = page ? poolSecondsRemaining(page) : null;
      const delay = seconds === 0 ? 7 : Math.min(seconds ?? 30, 30);
      timer = window.setTimeout(refresh, delay * 1000);
    }
    if (!page || needsSync()) void refresh();
    else schedule();
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [
    id,
    initialPage?.poolGraceEndsAt,
    loadTimedPoolPage,
    setProposal,
    syncStage,
  ]);
}
