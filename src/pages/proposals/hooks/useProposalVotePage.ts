import { useCallback, useRef, useState } from "react";

import { useAuth, useVerifyViewer } from "@/app/auth/AuthContext";
import { getApiErrorPayload, type ApiError } from "@/lib/apiClient";
import type {
  ChamberProposalPageDto,
  ChamberVetoProposalPageDto,
  CitizenVetoProposalPageDto,
  ProposalStatusDto,
} from "@/types/api";
import type { VoteRouteProps } from "../shared/VoteRoute";
import { useProposalPageData } from "./useProposalPageData";
import { useProposalStageSync } from "./useProposalStageSync";

const BALLOT_REFRESH_MS = 30_000;

type BallotPage =
  | ChamberProposalPageDto
  | CitizenVetoProposalPageDto
  | ChamberVetoProposalPageDto;

type VoteKind = "ordinary" | "veto";

type BallotIdentity = {
  proposalId: string;
  expectedActorAddress?: string;
  expectedOccurrenceStartedAt: string;
};

function ballotChanged(page: BallotPage, status: ProposalStatusDto) {
  return (
    status.updatedAt !== page.occurrenceStartedAt ||
    (status.pendingMilestoneIndex ?? null) !== page.milestoneIndex ||
    ("ordinaryVoteClosed" in page &&
      status.ordinaryVoteClosed !== undefined &&
      status.ordinaryVoteClosed !== page.ordinaryVoteClosed) ||
    (status.votePassedAt !== undefined &&
      status.votePassedAt !== page.votePassedAt) ||
    (status.vetoWindowClosed !== undefined &&
      status.vetoWindowClosed !==
        (page.vetoWindowClosed ?? page.timeLeft === "Ended"))
  );
}

export function useProposalVotePage<T extends BallotPage>(
  { id, onWalletChangeRejected }: VoteRouteProps,
  fetchPage: (id: string) => Promise<T>,
  pageErrorFallback: string,
) {
  const auth = useAuth();
  const verifyViewer = useVerifyViewer();
  const lastRead = useRef(0);
  const loadPage = useCallback(
    async (proposalId: string) => {
      const page = await fetchPage(proposalId);
      await verifyViewer(page.viewerAddress);
      lastRead.current = performance.now();
      return page;
    },
    [fetchPage, verifyViewer],
  );
  const data = useProposalPageData({
    id: auth.loading && !auth.address ? undefined : id,
    loadPage,
    pageErrorFallback,
  });
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittingKind, setSubmittingKind] = useState<VoteKind | null>(null);
  const [refreshIssue, setRefreshIssue] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const busy = useRef(false);

  // A failed read after a successful command must never look like a failed
  // vote or expose the previous choice as current. Retry only the read.
  const refreshBallot = async (saved = false) => {
    setRefreshing(true);
    try {
      if (await data.reloadPage()) setRefreshIssue(null);
    } catch {
      setRefreshIssue(
        (prior) =>
          prior ??
          (saved
            ? "Your vote was recorded. Retrying the ballot refresh…"
            : "Voting changed. Retrying the ballot refresh…"),
      );
    } finally {
      setRefreshing(false);
    }
  };

  const syncProposalStage = useProposalStageSync(id, {
    onSameStage(status, refocused) {
      if (busy.current || !data.page) return;
      // Status tracks the stage, not other tabs' recasts or time remaining.
      // Refresh those details on return and periodically while visible.
      if (
        refreshIssue ||
        refocused ||
        performance.now() - lastRead.current >= BALLOT_REFRESH_MS ||
        ballotChanged(data.page, status)
      ) {
        busy.current = true;
        void refreshBallot().finally(() => {
          busy.current = false;
        });
      }
    },
  });

  const submitVote = async (
    kind: VoteKind,
    send: (identity: BallotIdentity) => Promise<unknown>,
  ) => {
    if (busy.current || refreshIssue || !data.page?.occurrenceStartedAt) return;
    busy.current = true;
    setSubmittingKind(kind);
    setSubmitError(null);
    onWalletChangeRejected(null);
    try {
      await send({
        proposalId: id,
        expectedActorAddress:
          auth.address ?? data.page.viewerAddress ?? undefined,
        expectedOccurrenceStartedAt: data.page.occurrenceStartedAt,
      });
      if (!(await syncProposalStage())) await refreshBallot(true);
    } catch (error) {
      const code = getApiErrorPayload(error)?.error?.code;
      if (code === "session_wallet_changed") {
        setRefreshIssue(
          "The connected wallet changed. Refreshing this ballot…",
        );
        onWalletChangeRejected(id);
        await auth.refresh();
        return;
      }
      if ((error as ApiError).status === 409) await refreshBallot();
      setSubmitError((error as Error).message);
    } finally {
      busy.current = false;
      setSubmittingKind(null);
      void syncProposalStage();
    }
  };

  return {
    ...data,
    page: refreshIssue ? null : data.page,
    refreshIssue,
    submitVote,
    submitError,
    submittingVeto: submittingKind === "veto",
    submitting: submittingKind !== null || refreshing,
    vetoWindowOpen: Boolean(
      data.page?.occurrenceStartedAt &&
        !data.page.vetoWindowClosed &&
        data.page.timeLeft !== "Ended",
    ),
  };
}
