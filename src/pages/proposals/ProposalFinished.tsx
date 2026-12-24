import { useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Button } from "@/components/primitives/button";
import { SectionHeader } from "@/components/SectionHeader";
import { Surface } from "@/components/Surface";
import { ProposalPageHeader } from "@/components/ProposalPageHeader";
import { editDraftRoute, reconsiderProposalRoute } from "./draft/draftUi";
import {
  apiProposalFinishedPage,
  apiProposalSubmitToPool,
} from "@/lib/apiClient";
import { formatProposalActionError } from "@/lib/proposalSubmitErrors";
import {
  useIsCurrentProposalLocation,
  useProposalStageSync,
  useProposalTransitionNotice,
} from "./hooks/useProposalStageSync";
import { ProposalDeliberation } from "./ProposalDeliberation";
import { ProposalPageLoadingState } from "./shared/ProposalPageLoadingState";
import { ProposalTimelineSection } from "./shared/ProposalTimelineSection";
import { useProposalPageData } from "./hooks/useProposalPageData";
import { ProposalPageShell } from "./shared/ProposalPageShell";
import { ProposalDetailsSections } from "./shared/ProposalDetailsSections";
import { ProposalStageStatus } from "./shared/ProposalStageStatus";
import { FormationTeamMembership } from "./formation/FormationTeamMembership";
import { useAuth } from "@/app/auth/AuthContext";

function ReopenReferendum({ draftId }: { draftId: string }) {
  const navigate = useNavigate();
  const isCurrent = useIsCurrentProposalLocation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const key = useRef<string | null>(null);
  const reopen = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      // Retry an uncertain response with the same key and the original question.
      key.current ??= `proposal-submit-${crypto.randomUUID()}`;
      const { proposalId } = await apiProposalSubmitToPool({
        draftId,
        idempotencyKey: key.current,
      });
      if (isCurrent())
        navigate(
          `/app/proposals/${encodeURIComponent(proposalId)}/referendum`,
          { replace: true },
        );
    } catch (cause) {
      setError(
        formatProposalActionError(
          cause,
          "The referendum could not be reopened.",
        ),
      );
      setBusy(false);
    }
  };
  return (
    <div className="space-y-2 text-center">
      <Button type="button" size="sm" disabled={busy} onClick={reopen}>
        {busy ? "Reopening…" : "Reopen referendum"}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

const ProposalFinished: React.FC = () => {
  const { id } = useParams();
  const auth = useAuth();
  return (
    <FinishedWorkspace
      key={`${id}:${auth.authenticated ? auth.address : "public"}`}
      id={id}
    />
  );
};

const FinishedWorkspace: React.FC<{ id?: string }> = ({ id }) => {
  const {
    loadError,
    page: proposal,
    reloadPage,
    timeline,
    timelineError,
  } = useProposalPageData({
    id,
    loadPage: apiProposalFinishedPage,
    pageErrorFallback: "Failed to load proposal",
  });
  useProposalStageSync(id);
  const transitionNotice = useProposalTransitionNotice();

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

  const showFormationDetails = proposal.formationEligible;

  return (
    <ProposalPageShell transitionNotice={transitionNotice}>
      <ProposalPageHeader
        title={proposal.title}
        stage={proposal.terminalStage}
        proposalId={id}
        showFormationStage={proposal.formationEligible}
        chamber={proposal.chamber}
        proposer={proposal.proposer}
      >
        {proposal.canReconsider &&
          proposal.systemReferendum &&
          proposal.reconsiderationDraftId && (
            <ReopenReferendum draftId={proposal.reconsiderationDraftId} />
          )}
        {proposal.canReconsider && !proposal.systemReferendum ? (
          <div className="flex justify-center">
            <Button asChild size="sm">
              <Link
                to={
                  proposal.draftReturn?.route ??
                  (proposal.reconsiderationDraftId
                    ? editDraftRoute(proposal.reconsiderationDraftId)
                    : reconsiderProposalRoute(proposal.decisionRootProposalId))
                }
              >
                {proposal.draftReturn
                  ? "Continue editing"
                  : "Resubmit for reconsideration"}
              </Link>
            </Button>
          </div>
        ) : null}
      </ProposalPageHeader>

      {id && showFormationDetails ? (
        <FormationTeamMembership
          proposalId={id}
          revision={0}
          team={{ locked: proposal.lockedTeam, open: proposal.openSlots }}
          onChanged={async () => {
            await reloadPage();
          }}
        />
      ) : null}

      <section className="space-y-3">
        <SectionHeader>{proposal.terminalLabel}</SectionHeader>
        <Surface
          variant="panelAlt"
          radius="2xl"
          shadow="tile"
          className="px-5 py-4 text-sm text-muted"
        >
          {proposal.terminalSummary}
        </Surface>
      </section>

      <ProposalStageStatus
        title="Outcome status"
        stageData={proposal.stageData}
      />

      <ProposalDetailsSections
        summary={proposal.summary}
        stats={proposal.stats}
        overview={proposal.overview}
        executionPlan={proposal.executionPlan}
        budgetScope={proposal.budgetScope}
        attachments={proposal.attachments}
        authoring={proposal.authoring}
        showExecutionPlan={proposal.formationEligible}
        showBudgetScope={proposal.formationEligible}
        showTeam={!showFormationDetails}
        teamLocked={showFormationDetails ? proposal.lockedTeam : undefined}
        openSlots={showFormationDetails ? proposal.openSlots : undefined}
        milestonesDetail={
          showFormationDetails ? proposal.milestonesDetail : undefined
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
};

export default ProposalFinished;
