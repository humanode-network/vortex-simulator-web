import { useEffect } from "react";

import { apiProposalPoolPage } from "@/lib/apiClient";
import type { PoolProposalPageDto } from "@/types/api";
import { poolGraceSecondsLeft } from "./PoolVotingWindow";

// Stage sync handles navigation. A grace period can also start or end
// without a stage change, including when another Governor casts a ballot.
export function usePoolRefresh({
  id,
  endsAt,
  loadInitially = false,
  setProposal,
  syncStage,
}: {
  id?: string;
  endsAt?: string | null;
  loadInitially?: boolean;
  setProposal: (page: PoolProposalPageDto) => void;
  syncStage: () => Promise<boolean>;
}) {
  useEffect(() => {
    if (!id) return;
    let active = true;
    let pending = false;
    let timer: number;
    const refresh = async () => {
      if (pending || !active) return;
      pending = true;
      try {
        if (document.hidden) return;
        if (
          poolGraceSecondsLeft(endsAt, Date.now()) === 0 &&
          (await syncStage())
        )
          return;
        if (!active) return;
        const page = await apiProposalPoolPage(id);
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
      const seconds = poolGraceSecondsLeft(endsAt, Date.now());
      const delay = seconds === 0 ? 7 : Math.min(seconds ?? 30, 30);
      timer = window.setTimeout(refresh, delay * 1000);
    }
    if (loadInitially || poolGraceSecondsLeft(endsAt, Date.now()) === 0)
      void refresh();
    else schedule();
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [id, endsAt, loadInitially, setProposal, syncStage]);
}
