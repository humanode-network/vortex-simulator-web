import { useCallback, useRef, useState } from "react";

import { useAuth, useVerifyViewer } from "@/app/auth/AuthContext";
import type { ChamberProposalPageDto, ProposalStatusDto } from "@/types/api";
import { useProposalPageData } from "./useProposalPageData";
import { useProposalStageSync } from "./useProposalStageSync";

// A milestone can replace another milestone without changing the route.
// The same is true of ordinary voting closing and the veto window opening.
function ballotChanged(
  page: ChamberProposalPageDto,
  status: ProposalStatusDto,
) {
  return (
    status.canonicalStage === "vote" &&
    (status.updatedAt !== page.occurrenceStartedAt ||
      (status.pendingMilestoneIndex ?? null) !== page.milestoneIndex ||
      (status.ordinaryVoteClosed !== undefined &&
        status.ordinaryVoteClosed !== page.ordinaryVoteClosed) ||
      (status.votePassedAt !== undefined &&
        status.votePassedAt !== page.votePassedAt))
  );
}

export function useProposalVotePage(
  id: string | undefined,
  fetchPage: (id: string) => Promise<ChamberProposalPageDto>,
  pageErrorFallback: string,
) {
  const auth = useAuth();
  const verifyViewer = useVerifyViewer();
  const loadPage = useCallback(
    async (proposalId: string) => {
      const page = await fetchPage(proposalId);
      await verifyViewer(page.viewerAddress);
      return page;
    },
    [fetchPage, verifyViewer],
  );
  const data = useProposalPageData({
    id: auth.loading && !auth.address ? undefined : id,
    loadPage,
    pageErrorFallback,
  });
  const [stale, setStale] = useState(false);
  const refreshing = useRef(false);
  const refreshBallot = async () => {
    if (refreshing.current) return;
    refreshing.current = true;
    setStale(true);
    try {
      await data.reloadPage();
      setStale(false);
    } catch {
      // Do not re-enable a ballot known to be stale. Retry on the next poll.
    } finally {
      refreshing.current = false;
    }
  };
  const syncProposalStage = useProposalStageSync(id, {
    onSameStage(status) {
      if (data.page && (stale || ballotChanged(data.page, status))) {
        void refreshBallot();
      }
    },
  });
  return { ...data, syncProposalStage, stale, refreshBallot };
}
