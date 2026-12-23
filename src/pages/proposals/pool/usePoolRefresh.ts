import { useCallback, useEffect, useEffectEvent } from "react";

import { useVerifyViewer } from "@/app/auth/AuthContext";
import { apiProposalPoolPage } from "@/lib/apiClient";
import {
  hasLeftPool,
  poolSecondsRemaining,
  type TimedPoolPage,
} from "./PoolVotingWindow";

export function useTimedPoolLoader() {
  const verifyViewer = useVerifyViewer();
  return useCallback(
    async (
      id: string,
      previous?: TimedPoolPage | null,
    ): Promise<TimedPoolPage> => {
      // Include time in transit. A slow response can arrive after grace
      // expires even though the server still had seconds left at sampling.
      const sampledAt = performance.now();
      const page = await apiProposalPoolPage(id);
      await verifyViewer(page.viewerAddress);
      if (
        previous?.poolGraceEndsAt &&
        previous.poolGraceEndsAt === page.poolGraceEndsAt &&
        poolSecondsRemaining(previous) === 0
      ) {
        return { ...page, sampledAt, timeLeft: "Finalizing" };
      }
      return { ...page, sampledAt };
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
    let timer: number;
    let page = getInitial();
    const needsSync = () =>
      page && (hasLeftPool(page) || poolSecondsRemaining(page) === 0);
    const refresh = async () => {
      if (pending || !active) return;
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
        if (active) setProposal(page);
      } catch {
        // Keep the last server state through transient poll failures.
      } finally {
        pending = false;
        if (active) schedule();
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
