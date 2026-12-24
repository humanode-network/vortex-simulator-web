import { useEffect, useState } from "react";
import { ProposalPageHeader } from "@/components/ProposalPageHeader";
import { HintLabel } from "@/components/Hint";
import { SectionHeader } from "@/components/SectionHeader";
import {
  apiChamberVote,
  apiCitizenVetoVote,
  apiProposalChamberPage,
} from "@/lib/apiClient";
import {
  getProposalChamberPageDerivation,
  getProposalOrdinaryVoteGate,
  ordinaryVoteAuthorExcluded,
} from "@/lib/proposalUi";
import { useProposalTransitionNotice } from "./hooks/useProposalStageSync";
import { useAuth } from "@/app/auth/AuthContext";
import { ProposalDeliberation } from "./ProposalDeliberation";
import { ProposalPageLoadingState } from "./shared/ProposalPageLoadingState";
import { ProposalTimelineSection } from "./shared/ProposalTimelineSection";
import { useProposalVotePage } from "./hooks/useProposalVotePage";
import { withVoteRoute, type VoteRouteProps } from "./shared/VoteRoute";
import { ProposalPageShell } from "./shared/ProposalPageShell";
import { ProposalVoteStatsGrid } from "./shared/ProposalVoteStatsGrid";
import { ProposalDelegationContext } from "./shared/ProposalDelegationContext";
import { ProposalChamberHeaderActions } from "./chamber/ProposalChamberHeaderActions";
import { ProposalDetailsSections } from "./shared/ProposalDetailsSections";
import { FormationTeamMembership } from "./formation/FormationTeamMembership";

function ChamberPage(props: VoteRouteProps) {
  const { id } = props;
  const auth = useAuth();
  const [yesScore, setYesScore] = useState(5);
  const {
    loadError,
    page: proposal,
    timeline,
    timelineError,
    refreshIssue,
    submitVote,
    submitError,
    submitting,
    submittingVeto,
    vetoWindowOpen,
    reloadPage: loadPage,
  } = useProposalVotePage(
    props,
    apiProposalChamberPage,
    "Failed to load proposal",
  );
  const transitionNotice = useProposalTransitionNotice();

  useEffect(() => {
    setYesScore(
      proposal?.viewerVote?.choice === "yes"
        ? (proposal.viewerVote.score ?? 5)
        : 5,
    );
  }, [
    proposal?.occurrenceStartedAt,
    proposal?.milestoneIndex,
    proposal?.viewerVote?.choice,
    proposal?.viewerVote?.score,
  ]);

  if (!proposal) {
    return (
      <ProposalPageLoadingState
        fallbackMessage={refreshIssue ?? "Loading proposal…"}
        loadError={loadError}
        transitionNotice={transitionNotice}
        unavailableFallback="Failed to load proposal."
        unavailableLabel="Proposal unavailable"
      />
    );
  }

  const chamberPage = getProposalChamberPageDerivation({
    proposal,
    viewerAddress: auth.address,
  });
  const ordinaryVoteGate = getProposalOrdinaryVoteGate({
    auth,
    closedReason: chamberPage.vetoWindowOpen
      ? "Ordinary chamber voting is closed. Only veto actions remain in this window."
      : "Voting has ended.",
    submitting,
    viewerIsProposer: ordinaryVoteAuthorExcluded(
      proposal,
      chamberPage.viewerIsProposer,
    ),
    votingClosed: chamberPage.ordinaryVoteClosed,
  });
  const stageLinks = id
    ? {
        vote: `/app/proposals/${id}/chamber`,
        citizen_veto: `/app/proposals/${id}/citizen-veto`,
        chamber_veto: `/app/proposals/${id}/chamber-veto`,
      }
    : undefined;

  const handleVote = async (
    choice: "yes" | "no" | "abstain",
    score?: number,
  ) => {
    if (ordinaryVoteGate.disabled) return;
    await submitVote("ordinary", (identity) =>
      apiChamberVote({
        ...identity,
        choice,
        score: choice === "yes" && proposal.scoreEnabled ? score : undefined,
      }),
    );
  };

  const handleCitizenVetoVote = async (choice: "veto" | "keep") => {
    if (
      !vetoWindowOpen ||
      chamberPage.viewerIsProposer ||
      !proposal.citizenVeto.viewer.eligible
    )
      return;
    await submitVote("veto", (identity) =>
      apiCitizenVetoVote({ ...identity, choice }),
    );
  };

  return (
    <ProposalPageShell transitionNotice={transitionNotice}>
      <ProposalPageHeader
        title={chamberPage.chamberTitle}
        stage="vote"
        proposalId={id}
        showFormationStage={proposal.formationEligible}
        chamber={proposal.chamber}
        proposer={proposal.proposer}
        stageLinks={stageLinks}
      >
        <ProposalChamberHeaderActions
          id={id}
          milestoneVoteIndex={chamberPage.milestoneVoteIndex}
          onCitizenVetoVote={() => handleCitizenVetoVote("veto")}
          onVote={handleVote}
          ordinaryVoteClosed={chamberPage.ordinaryVoteClosed}
          ordinaryVoteGate={ordinaryVoteGate}
          proposal={proposal}
          scoreLabel={chamberPage.scoreLabel}
          setYesScore={setYesScore}
          submitError={submitError}
          submitting={submitting}
          submittingVeto={submittingVeto}
          vetoWindowOpen={vetoWindowOpen}
          viewerIsProposer={chamberPage.viewerIsProposer}
          viewerVoteLabel={chamberPage.viewerVoteLabel}
          yesScore={yesScore}
        />
      </ProposalPageHeader>

      <section className="space-y-4">
        <SectionHeader>Voting quorum</SectionHeader>
        <ProposalVoteStatsGrid
          abstainPercentOfTotal={chamberPage.abstainPercentOfTotal}
          abstainTotal={chamberPage.abstainTotal}
          engaged={chamberPage.engaged}
          noPercentOfTotal={chamberPage.noPercentOfTotal}
          noTotal={chamberPage.noTotal}
          passingDetail={
            chamberPage.referendumVote
              ? `${Math.ceil(chamberPage.engaged * 0.666)} yes votes needed at current participation`
              : "Yes within quorum"
          }
          passingNeededPercent={chamberPage.passingNeededPercent}
          quorumDetail={`${chamberPage.quorumNeeded} ${proposal.voterLabel.toLowerCase()}`}
          quorumLabel={
            chamberPage.referendumVote ? (
              "Referendum quorum (%)"
            ) : (
              <HintLabel
                termId="quorum_of_vote"
                termText="Voting quorum"
                suffix=" (%)"
              />
            )
          }
          quorumNeededLabel={
            chamberPage.referendumVote
              ? chamberPage.referendumQuorumRuleLabel
              : `${chamberPage.quorumNeededPercent}%`
          }
          quorumPercent={chamberPage.quorumPercent}
          timeLabel={proposal.timeContextLabel}
          timeLeft={proposal.timeLeft}
          yesPercentOfQuorum={chamberPage.yesPercentOfQuorum}
          yesPercentOfTotal={chamberPage.yesPercentOfTotal}
          yesTotal={chamberPage.yesTotal}
        />
      </section>

      {proposal.delegation ? (
        <ProposalDelegationContext delegation={proposal.delegation} />
      ) : null}

      {id && proposal.milestoneIndex != null && (
        <FormationTeamMembership
          proposalId={id}
          revision={proposal.milestoneIndex}
          onChanged={async () => {
            await loadPage();
          }}
        />
      )}
      <ProposalDetailsSections
        summary={proposal.summary}
        stats={chamberPage.formationSummaryStats}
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

      <ProposalTimelineSection
        error={timelineError}
        items={timeline}
        proposalId={id}
      />
    </ProposalPageShell>
  );
}

export default withVoteRoute(ChamberPage);
