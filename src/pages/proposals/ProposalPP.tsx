import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router";

import { ProposalPageHeader } from "@/components/ProposalPageHeader";
import { SectionHeader } from "@/components/SectionHeader";
import { VoteButton } from "@/components/VoteButton";
import {
  apiPoolVote,
  getApiErrorPayload,
  type PoolVoteDirection,
} from "@/lib/apiClient";
import { getPoolProposalListStats } from "@/lib/proposalListUi";
import {
  getProposalPoolVotingGate,
  proposalFormationSummaryStats,
  viewerIsProposalAuthor,
} from "@/lib/proposalUi";
import { formatProposalActionError } from "@/lib/proposalSubmitErrors";
import { useAuth } from "@/app/auth/AuthContext";
import {
  useProposalStageSync,
  useProposalTransitionNotice,
} from "./hooks/useProposalStageSync";
import { ProposalDeliberation } from "./ProposalDeliberation";
import { ProposalPageLoadingState } from "./shared/ProposalPageLoadingState";
import { ProposalTimelineSection } from "./shared/ProposalTimelineSection";
import { useProposalPageData } from "./hooks/useProposalPageData";
import { ProposalPageShell } from "./shared/ProposalPageShell";
import { ProposalPoolRulesModal } from "./pool/ProposalPoolRulesModal";
import { ProposalPoolAttentionStats } from "./pool/ProposalPoolAttentionStats";
import { ProposalDetailsSections } from "./shared/ProposalDetailsSections";
import { ReturnProposalToDraftAction } from "./pool/ReturnProposalToDraftAction";
import {
  PoolVotingWindow,
  usePoolGraceSecondsLeft,
  poolSecondsRemaining,
  hasLeftPool,
} from "./pool/PoolVotingWindow";
import { useTimedPoolLoader, usePoolRefresh } from "./pool/usePoolRefresh";

const lateVoteMessage = "The grace period ended before your vote was recorded.";

const ProposalPP: React.FC = () => {
  const { id } = useParams();
  const { address } = useAuth();
  // Keep the rejection visible when a session change remounts the ballot.
  const [rejectedFor, setRejectedFor] = useState<string | null>(null);
  return (
    <PoolPage
      key={`${id}:${address}`}
      id={id}
      walletChanged={rejectedFor === id}
      onWalletChangeRejected={setRejectedFor}
    />
  );
};

function PoolPage({
  id,
  walletChanged,
  onWalletChangeRejected,
}: {
  id?: string;
  walletChanged: boolean;
  onWalletChangeRejected: (proposalId: string | null) => void;
}) {
  const [params] = useSearchParams();
  const snapshot = params.get("snapshotStage") === "pool";
  const [voteError, setVoteError] = useState<string | null>(null);
  const [voteSubmitting, setVoteSubmitting] = useState(false);
  const [rulesChecked, setRulesChecked] = useState(false);
  const [pendingDirection, setPendingDirection] =
    useState<PoolVoteDirection | null>(null);
  const auth = useAuth();
  const loadTimedPoolPage = useTimedPoolLoader();
  const {
    loadError,
    page: proposal,
    setPage: setProposal,
    timeline,
    timelineError,
  } = useProposalPageData({
    id: auth.loading && !auth.address ? undefined : id,
    loadPage: loadTimedPoolPage,
    pageErrorFallback: "Failed to load proposal",
  });
  // The committed withdrawal can reach a status poll before the command
  // response. Let that response take the author directly to the draft.
  const returningToDraft = useRef(false);
  const syncProposalStage = useProposalStageSync(id, {
    paused: returningToDraft,
  });
  const transitionNotice = useProposalTransitionNotice();
  const secondsLeft = usePoolGraceSecondsLeft(proposal);
  const awaitingTally = secondsLeft === 0;
  const readOnly = snapshot || Boolean(proposal && hasLeftPool(proposal));
  const alreadyRecorded =
    pendingDirection !== null && proposal?.viewerVote === pendingDirection;
  const showRules =
    Boolean(pendingDirection) &&
    !alreadyRecorded &&
    !awaitingTally &&
    !readOnly;
  usePoolRefresh({
    id: proposal && !snapshot && !voteSubmitting ? id : undefined,
    initialPage: proposal,
    setProposal,
    syncStage: syncProposalStage,
  });
  useEffect(() => {
    if (awaitingTally || readOnly || alreadyRecorded) setPendingDirection(null);
  }, [awaitingTally, readOnly, alreadyRecorded]);
  const handleRulesOpenChange = useCallback(
    (open: boolean) => {
      if (!open && !voteSubmitting) setPendingDirection(null);
    },
    [voteSubmitting],
  );

  if (!proposal) {
    return (
      <ProposalPageLoadingState
        fallbackMessage="Loading proposal…"
        loadError={loadError}
        transitionNotice={transitionNotice}
        unavailableFallback="Failed to load proposal."
        unavailableLabel="Proposal unavailable"
      />
    );
  }

  const viewerIsProposer = viewerIsProposalAuthor(
    auth.address,
    proposal.proposerId,
  );
  const formationSummaryStats = proposalFormationSummaryStats(proposal);

  const votingGate = getProposalPoolVotingGate({ auth, viewerIsProposer });

  const stats = getPoolProposalListStats(proposal);
  const disabled = !votingGate.allowed || awaitingTally || voteSubmitting;
  const openRules = (direction: PoolVoteDirection) => {
    onWalletChangeRejected(null);
    setPendingDirection(direction);
    setRulesChecked(false);
    setVoteError(null);
  };
  const handleConfirmPoolVote = async () => {
    if (!id || !pendingDirection || !showRules || disabled || !rulesChecked)
      return;
    if (poolSecondsRemaining(proposal) === 0) {
      setVoteError(lateVoteMessage);
      setPendingDirection(null);
      return;
    }
    setVoteSubmitting(true);
    setVoteError(null);
    try {
      const result = await apiPoolVote({
        proposalId: id,
        direction: pendingDirection,
        expectedActorAddress: auth.address ?? undefined,
        idempotencyKey: crypto.randomUUID(),
      });
      setProposal({
        ...proposal,
        ...result.counts,
        viewerVote: result.direction,
        poolGraceEndsAt:
          result.poolGraceEndsAt === undefined
            ? proposal.poolGraceEndsAt
            : result.poolGraceEndsAt,
      });
      setPendingDirection(null);
      if (result.poolGraceEndsAt === undefined) {
        const latest = await loadTimedPoolPage(id, proposal).catch(() => null);
        if (latest) setProposal(latest);
      }
    } catch (error) {
      const conflict = getApiErrorPayload(error)?.error;
      if (conflict?.code === "session_wallet_changed") {
        setPendingDirection(null);
        onWalletChangeRejected(id);
        await auth.refresh();
        return;
      }
      if (conflict?.code === "pool_grace_ended") {
        setVoteError(lateVoteMessage);
        setPendingDirection(null);
        const closed = {
          ...proposal,
          timeLeft: "Finalizing",
          poolGraceEndsAt:
            typeof conflict.endedAt === "string"
              ? conflict.endedAt
              : proposal.poolGraceEndsAt,
        };
        setProposal(closed);
        const latest = await loadTimedPoolPage(id, closed).catch(() => null);
        if (latest) setProposal(latest);
        return;
      }
      setVoteError(formatProposalActionError(error, "Vote failed."));
    } finally {
      setVoteSubmitting(false);
      void syncProposalStage();
    }
  };

  return (
    <ProposalPageShell transitionNotice={transitionNotice}>
      <div className="grid items-start gap-4">
        <ProposalPageHeader
          title={proposal.title}
          stage="pool"
          proposalId={id}
          showFormationStage={proposal.formationEligible}
          chamber={proposal.chamber}
          proposer={proposal.proposer}
          actions={
            viewerIsProposer && id ? (
              <ReturnProposalToDraftAction
                proposalId={id}
                closed={readOnly || awaitingTally}
                returningToDraft={returningToDraft}
                onStageChanged={syncProposalStage}
              />
            ) : undefined
          }
        >
          {readOnly ? (
            <p className="text-center text-sm text-muted">
              Pool voting has ended.
            </p>
          ) : (
            <PoolVotingWindow
              endsAt={proposal.poolGraceEndsAt}
              secondsLeft={secondsLeft}
              thresholdContext={proposal.thresholdContext}
            />
          )}
          {!readOnly && proposal.viewerVote ? (
            <p className="text-center text-sm font-medium text-text">
              Your vote · {proposal.viewerVote === "up" ? "Upvote" : "Downvote"}
            </p>
          ) : null}
          {walletChanged ? (
            <p role="alert" className="text-center text-sm text-destructive">
              The connected wallet changed. Your vote was not recorded.
            </p>
          ) : null}
          {!showRules && voteError ? (
            <p role="alert" className="text-center text-sm text-destructive">
              {voteError}
            </p>
          ) : null}
          {!readOnly && !awaitingTally ? (
            <div className="flex flex-wrap items-center justify-center gap-4">
              <VoteButton
                size="lg"
                tone="accent"
                icon="▲"
                label="Upvote"
                requiresEligibility={false}
                disabled={disabled || proposal.viewerVote === "up"}
                aria-pressed={proposal.viewerVote === "up"}
                title={
                  votingGate.allowed ? undefined : votingGate.disabledReason
                }
                onClick={() => openRules("up")}
              />
              <VoteButton
                size="lg"
                tone="destructive"
                icon="▼"
                label="Downvote"
                requiresEligibility={false}
                disabled={disabled || proposal.viewerVote === "down"}
                aria-pressed={proposal.viewerVote === "down"}
                title={
                  votingGate.allowed ? undefined : votingGate.disabledReason
                }
                onClick={() => openRules("down")}
              />
            </div>
          ) : null}
          {viewerIsProposer && !readOnly && !awaitingTally ? (
            <p className="text-center text-sm text-muted">
              You cannot vote on your own proposal.
            </p>
          ) : null}
          <div className="mx-auto flex w-full max-w-2xl flex-wrap items-center justify-center gap-4 rounded-full border border-border bg-panel-alt px-6 py-5 text-center text-xl font-semibold text-text sm:w-fit sm:px-14 sm:py-7 sm:text-2xl">
            <span className="text-accent">{proposal.upvotes} upvotes</span>
            <span className="text-muted">·</span>
            <span className="text-destructive">
              {proposal.downvotes} downvotes
            </span>
          </div>
        </ProposalPageHeader>

        <section className="space-y-3">
          <SectionHeader>Quorum of attention</SectionHeader>
          <ProposalPoolAttentionStats
            stats={stats}
            upvotes={proposal.upvotes}
          />
        </section>
      </div>

      <ProposalDetailsSections
        summary={proposal.summary}
        stats={formationSummaryStats}
        overview={proposal.overview}
        executionPlan={proposal.executionPlan}
        budgetScope={proposal.budgetScope}
        attachments={proposal.attachments}
        authoring={proposal.authoring}
        showExecutionPlan={proposal.formationEligible}
        showBudgetScope={proposal.formationEligible}
        teamLocked={
          proposal.formationEligible ? proposal.teamLocked : undefined
        }
        openSlots={
          proposal.formationEligible ? proposal.openSlotNeeds : undefined
        }
        milestonesDetail={
          proposal.formationEligible ? proposal.milestonesDetail : undefined
        }
      />

      <ProposalDeliberation proposalId={id} />

      <ProposalPoolRulesModal
        checked={rulesChecked}
        error={voteError}
        open={showRules}
        onOpenChange={handleRulesOpenChange}
        onCheckedChange={setRulesChecked}
        onConfirm={handleConfirmPoolVote}
        pendingDirection={pendingDirection}
        canVote={votingGate.allowed}
        rules={proposal.rules}
        submitting={voteSubmitting}
      />

      <ProposalTimelineSection
        error={timelineError}
        items={timeline}
        proposalId={id}
      />
    </ProposalPageShell>
  );
}

export default ProposalPP;
