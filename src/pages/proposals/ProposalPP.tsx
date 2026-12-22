import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router";

import { ProposalPageHeader } from "@/components/ProposalPageHeader";
import { SectionHeader } from "@/components/SectionHeader";
import { VoteButton } from "@/components/VoteButton";
import {
  apiPoolVote,
  apiProposalPoolPage,
  getApiErrorPayload,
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
import {
  ProposalPoolRulesModal,
  type PoolVoteAction,
} from "./pool/ProposalPoolRulesModal";
import { ProposalPoolAttentionStats } from "./pool/ProposalPoolAttentionStats";
import { ProposalDetailsSections } from "./shared/ProposalDetailsSections";
import { ReturnProposalToDraftAction } from "./pool/ReturnProposalToDraftAction";
import {
  PoolVotingWindow,
  usePoolGraceSecondsLeft,
  poolGraceSecondsLeft,
} from "./pool/PoolVotingWindow";
import { usePoolRefresh } from "./pool/usePoolRefresh";

const ProposalPP: React.FC = () => {
  const { id } = useParams();
  const { address } = useAuth();
  return <PoolPage key={`${id}:${address}`} id={id} />;
};

function PoolPage({ id }: { id?: string }) {
  const [params] = useSearchParams();
  const snapshot = params.get("snapshotStage") === "pool";
  const [voteError, setVoteError] = useState<string | null>(null);
  const [lateVote, setLateVote] = useState(false);
  const [voteSubmitting, setVoteSubmitting] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [rulesChecked, setRulesChecked] = useState(false);
  const [pendingAction, setPendingAction] = useState<PoolVoteAction | null>(
    null,
  );
  const {
    loadError,
    page: proposal,
    setPage: setProposal,
    timeline,
    timelineError,
  } = useProposalPageData({
    id,
    loadPage: apiProposalPoolPage,
    pageErrorFallback: "Failed to load proposal",
  });
  const auth = useAuth();
  const syncProposalStage = useProposalStageSync(id);
  const transitionNotice = useProposalTransitionNotice();
  const secondsLeft = usePoolGraceSecondsLeft(
    proposal?.poolGraceEndsAt,
    proposal?.timeLeft,
  );
  const awaitingTally = secondsLeft === 0;
  usePoolRefresh({
    id: proposal && !snapshot && !voteSubmitting ? id : undefined,
    endsAt: proposal?.poolGraceEndsAt,
    setProposal,
    syncStage: syncProposalStage,
  });
  useEffect(() => {
    if (awaitingTally || snapshot) setShowRules(false);
  }, [awaitingTally, snapshot]);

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
  const handleConfirmPoolVote = async () => {
    if (!id || !pendingAction || disabled || snapshot) return;
    if (poolGraceSecondsLeft(proposal.poolGraceEndsAt, Date.now()) === 0) {
      setLateVote(true);
      setShowRules(false);
      return;
    }
    setVoteSubmitting(true);
    setVoteError(null);
    try {
      const result = await apiPoolVote({
        proposalId: id,
        direction: pendingAction === "upvote" ? "up" : "down",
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
      setShowRules(false);
      if (result.poolGraceEndsAt === undefined) {
        const latest = await apiProposalPoolPage(id).catch(() => null);
        if (latest) setProposal(latest);
      }
    } catch (error) {
      const conflict = getApiErrorPayload(error)?.error;
      if (conflict?.code === "pool_grace_ended") {
        setLateVote(true);
        setShowRules(false);
        setProposal({
          ...proposal,
          timeLeft: "Finalizing",
          poolGraceEndsAt:
            typeof conflict.endedAt === "string"
              ? conflict.endedAt
              : proposal.poolGraceEndsAt,
        });
        const latest = await apiProposalPoolPage(id).catch(() => null);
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
            viewerIsProposer && id && !snapshot && !awaitingTally ? (
              <ReturnProposalToDraftAction
                proposalId={id}
                onStageChanged={syncProposalStage}
              />
            ) : undefined
          }
        >
          {snapshot ? (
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
          {!snapshot && proposal.viewerVote ? (
            <p className="text-center text-sm font-medium text-text">
              Your vote · {proposal.viewerVote === "up" ? "Upvote" : "Downvote"}
            </p>
          ) : null}
          {!snapshot && lateVote ? (
            <p role="alert" className="text-center text-sm text-destructive">
              The grace period ended before your vote was recorded.
            </p>
          ) : null}
          {!snapshot && !awaitingTally ? (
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
                onClick={() => {
                  setPendingAction("upvote");
                  setLateVote(false);
                  setRulesChecked(false);
                  setVoteError(null);
                  setShowRules(true);
                }}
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
                onClick={() => {
                  setPendingAction("downvote");
                  setLateVote(false);
                  setRulesChecked(false);
                  setVoteError(null);
                  setShowRules(true);
                }}
              />
            </div>
          ) : null}
          {viewerIsProposer && !snapshot && !awaitingTally ? (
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
        onOpenChange={setShowRules}
        onCheckedChange={setRulesChecked}
        onConfirm={handleConfirmPoolVote}
        pendingAction={pendingAction}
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
