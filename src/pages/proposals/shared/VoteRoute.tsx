import { useState, type ComponentType } from "react";
import { useParams, useSearchParams } from "react-router";

import { useAuth } from "@/app/auth/AuthContext";
import { useProposalTransitionNotice } from "../hooks/useProposalStageSync";
import {
  useProposalVotePage,
  type BallotPage,
  type VoteRouteProps,
} from "../hooks/useProposalVotePage";
import { ProposalDeliberation } from "../ProposalDeliberation";
import { ProposalPageLoadingState } from "./ProposalPageLoadingState";
import { ProposalPageShell } from "./ProposalPageShell";
import { ProposalTimelineSection } from "./ProposalTimelineSection";
import { VoteHistory } from "./VoteHistory";

export type VotePageProps<T extends BallotPage> = {
  id: string;
  proposal: T;
} & Pick<
  ReturnType<typeof useProposalVotePage<T>>,
  | "reloadPage"
  | "submitVote"
  | "submitError"
  | "submitting"
  | "submittingVeto"
  | "vetoWindowOpen"
>;

export function withVoteRoute<T extends BallotPage>(
  label: string,
  loadPage: (id: string) => Promise<T>,
  Page: ComponentType<VotePageProps<T>>,
) {
  const name = label.toLowerCase();
  const fallback = `Failed to load ${name}`;

  function LiveVote(props: VoteRouteProps) {
    const { id } = props;
    const {
      page,
      timeline,
      timelineError,
      loadError,
      refreshIssue,
      ...actions
    } = useProposalVotePage(props, loadPage, fallback);
    const transitionNotice = useProposalTransitionNotice();

    if (!page)
      return (
        <ProposalPageLoadingState
          fallbackMessage={refreshIssue ?? `Loading ${name}…`}
          loadError={loadError}
          transitionNotice={transitionNotice}
          unavailableFallback={`${fallback}.`}
          unavailableLabel={`${label} unavailable`}
        />
      );

    return (
      <ProposalPageShell transitionNotice={transitionNotice}>
        <Page id={id} proposal={page} {...actions} />
        <ProposalDeliberation proposalId={id} />
        <ProposalTimelineSection
          error={timelineError}
          items={timeline}
          proposalId={id}
        />
      </ProposalPageShell>
    );
  }

  return function VoteRoute() {
    const { id } = useParams();
    const [params] = useSearchParams();
    const { address } = useAuth();
    const [rejectedFor, setRejectedFor] = useState<string | null>(null);
    if (!id) return null;
    if (params.has("snapshotStage") || params.has("snapshotId"))
      return <VoteHistory id={id} params={params} />;
    return (
      <>
        {rejectedFor === id && (
          <p role="alert" className="text-center text-sm text-destructive">
            The connected wallet changed. Your vote was not recorded.
          </p>
        )}
        <LiveVote
          key={`${id}:${address}`}
          id={id}
          onWalletChangeRejected={setRejectedFor}
        />
      </>
    );
  };
}
