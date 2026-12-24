import { useEffect, useState } from "react";
import { useAuth } from "@/app/auth/AuthContext";
import { HintLabel } from "@/components/Hint";
import { ProposalPageHeader } from "@/components/ProposalPageHeader";
import { SectionHeader } from "@/components/SectionHeader";
import { Surface } from "@/components/Surface";
import {
  apiChamberVote,
  apiCitizenVetoVote,
  apiReferendumVote,
  type ChamberVoteChoice,
} from "@/lib/apiClient";
import { formatDateTime } from "@/lib/dateTime";
import {
  getProposalChamberPageDerivation,
  getProposalOrdinaryVoteGate,
  ordinaryVoteAuthorExcluded,
} from "@/lib/proposalUi";
import type { ChamberProposalPageDto } from "@/types/api";
import { FormationTeamMembership } from "../formation/FormationTeamMembership";
import { CitizenVetoActions } from "../veto/CitizenVetoActions";
import { VetoReview } from "../veto/VetoReview";
import { ProposalDelegationContext } from "./ProposalDelegationContext";
import { BallotDetails } from "./ProposalDetailsSections";
import { ProposalOrdinaryVoteActions } from "./ProposalOrdinaryVoteActions";
import { ProposalVoteStatsGrid } from "./ProposalVoteStatsGrid";
import type { VotePageProps } from "./VoteRoute";
import { VoteSubmissionError } from "./VoteSubmissionError";

type OrdinaryVoteProps = VotePageProps<ChamberProposalPageDto> & {
  referendum?: boolean;
};

const DEFAULT_SCORE = 5;

export function OrdinaryVotePage({
  id,
  proposal,
  referendum = false,
  reloadPage,
  submitVote,
  submitError,
  submitting,
  submittingVeto,
  vetoWindowOpen,
}: OrdinaryVoteProps) {
  const auth = useAuth();
  const stats = getProposalChamberPageDerivation({
    proposal,
    viewerAddress: auth.address,
  });
  const { viewerIsProposer, milestoneVoteIndex, scoreLabel } = stats;
  const { viewerVote } = proposal;
  const [yesScore, setYesScore] = useState(DEFAULT_SCORE);
  // Keep the unsent score through polling, reset it on a new vote or milestone.
  useEffect(() => {
    setYesScore(
      viewerVote?.choice === "yes"
        ? (viewerVote.score ?? DEFAULT_SCORE)
        : DEFAULT_SCORE,
    );
  }, [
    proposal.occurrenceStartedAt,
    proposal.milestoneIndex,
    viewerVote?.choice,
    viewerVote?.score,
  ]);

  const gate = getProposalOrdinaryVoteGate({
    auth,
    submitting,
    viewerIsProposer: ordinaryVoteAuthorExcluded(proposal, viewerIsProposer),
    votingClosed: stats.ordinaryVoteClosed || (referendum && !vetoWindowOpen),
    closedReason: referendum
      ? undefined
      : stats.vetoWindowOpen
        ? "Ordinary chamber voting is closed. Only veto actions remain in this window."
        : "Voting has ended.",
  });

  const handleVote = async (choice: ChamberVoteChoice, score?: number) => {
    if (gate.disabled) return;
    await submitVote("ordinary", async (identity) => {
      if (referendum) {
        const result = await apiReferendumVote({ ...identity, choice });
        if (result.systemReset) window.location.assign("/app");
        return;
      }
      await apiChamberVote({
        ...identity,
        choice,
        score: choice === "yes" && proposal.scoreEnabled ? score : undefined,
      });
    });
  };

  const castCitizenVeto = async () => {
    if (
      !vetoWindowOpen ||
      viewerIsProposer ||
      !proposal.citizenVeto.viewer.eligible
    )
      return;
    await submitVote("veto", (identity) =>
      apiCitizenVetoVote({ ...identity, choice: "veto" }),
    );
  };

  return (
    <>
      <ProposalPageHeader
        title={
          referendum ? `${proposal.title} — Referendum` : stats.chamberTitle
        }
        stage="vote"
        proposalId={id}
        showFormationStage={!referendum && proposal.formationEligible}
        chamber={referendum ? "System-wide referendum" : proposal.chamber}
        proposer={proposal.proposer}
        stageLinks={
          referendum ? { vote: `/app/proposals/${id}/referendum` } : undefined
        }
      >
        {(referendum || milestoneVoteIndex !== null) && (
          <Surface
            variant="panelAlt"
            radius="2xl"
            shadow="tile"
            className="mx-auto px-4 py-2 text-xs font-semibold text-muted"
          >
            {referendum
              ? "All active human nodes can vote"
              : `Milestone vote: M${milestoneVoteIndex}`}
          </Surface>
        )}
        <ProposalOrdinaryVoteActions
          gate={gate}
          onVote={handleVote}
          score={
            !referendum && proposal.scoreEnabled && scoreLabel
              ? { label: scoreLabel, onChange: setYesScore, value: yesScore }
              : null
          }
        />
        <CitizenVetoActions
          citizenVeto={proposal.citizenVeto}
          viewerIsProposer={viewerIsProposer}
          windowOpen={vetoWindowOpen}
          busy={submitting}
          submittingVeto={submittingVeto}
          onVote={castCitizenVeto}
        />
        <VetoReview id={id} proposal={proposal} windowOpen={vetoWindowOpen} />
        <VoteSubmissionError error={submitError} />
        {!referendum && viewerVote && !viewerIsProposer && (
          <Surface
            variant="panelAlt"
            radius="2xl"
            shadow="tile"
            className="px-5 py-4 text-sm text-muted"
          >
            Your current vote:{" "}
            <span className="font-semibold text-text">
              {stats.viewerVoteLabel}
            </span>
            <span className="block text-xs text-muted">
              Recorded {formatDateTime(viewerVote.updatedAt)}
            </span>
          </Surface>
        )}
      </ProposalPageHeader>
      <section className="space-y-4">
        <SectionHeader>
          {referendum ? "Referendum quorum" : "Voting quorum"}
        </SectionHeader>
        <ProposalVoteStatsGrid
          stats={stats}
          quorumLabel={
            referendum ? (
              "Participation (%)"
            ) : stats.referendumVote ? (
              "Referendum quorum (%)"
            ) : (
              <HintLabel
                termId="quorum_of_vote"
                termText="Voting quorum"
                suffix=" (%)"
              />
            )
          }
          timeLabel={referendum ? "Time left" : proposal.timeContextLabel}
          timeLeft={proposal.timeLeft}
        />
      </section>
      {!referendum && proposal.delegation && (
        <ProposalDelegationContext delegation={proposal.delegation} />
      )}
      {!referendum && proposal.milestoneIndex != null && (
        <FormationTeamMembership
          proposalId={id}
          revision={proposal.milestoneIndex}
          onChanged={async () => {
            await reloadPage();
          }}
        />
      )}
      <BallotDetails proposal={proposal} stats={stats.formationSummaryStats} />
    </>
  );
}
