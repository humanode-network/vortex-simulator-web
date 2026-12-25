import {
  apiChamberVetoVote,
  type ChamberVetoVoteChoice,
  apiProposalChamberVetoPage,
} from "@/lib/apiClient";
import { viewerIsProposalAuthor } from "@/lib/proposalUi";
import { useAuth } from "@/app/auth/AuthContext";
import { withVoteRoute, type VotePageProps } from "./shared/VoteRoute";
import { BallotDetails } from "./shared/ProposalDetailsSections";
import { VetoPageHeader } from "./veto/VetoPageHeader";
import { SectionHeader } from "@/components/SectionHeader";
import { Surface } from "@/components/Surface";
import { ProposalChamberVetoCard } from "./veto/ProposalChamberVetoCard";
import { ProposalChamberVetoStats } from "./veto/ProposalChamberVetoStats";
import type { ChamberVetoProposalPageDto } from "@/types/api";

function ChamberVetoPage({
  id,
  proposal,
  submitVote,
  submitError,
  submitting,
  vetoWindowOpen,
}: VotePageProps<ChamberVetoProposalPageDto>) {
  const auth = useAuth();
  const viewerIsProposer = viewerIsProposalAuthor(
    auth.address,
    proposal.proposerId,
  );
  const handleVote = async (
    chamberId: string,
    choice: ChamberVetoVoteChoice,
  ) => {
    if (!vetoWindowOpen || viewerIsProposer) return;
    await submitVote("veto", (identity) =>
      apiChamberVetoVote({ ...identity, chamberId, choice }),
    );
  };

  return (
    <>
      <VetoPageHeader id={id} proposal={proposal} submitError={submitError}>
        <Surface
          variant="panelAlt"
          radius="2xl"
          shadow="tile"
          className="mx-auto max-w-3xl px-5 py-4 text-sm text-muted"
        >
          <p className="font-semibold text-text">Chamber Veto</p>
          <p className="mt-2">
            Chambers captured for this proposal&apos;s veto process can each
            vote to veto, keep, or abstain.
          </p>
          <p className="mt-2 text-xs text-muted">
            Veto votes can change until the deadline. If enough chambers support
            a veto in the final tally, the proposal returns for reconsideration.
          </p>
        </Surface>
        {viewerIsProposer ? (
          <Surface
            variant="panelAlt"
            radius="2xl"
            shadow="tile"
            className="px-5 py-4 text-sm text-muted"
          >
            You cannot vote on your own proposal.
          </Surface>
        ) : null}
      </VetoPageHeader>

      <ProposalChamberVetoStats proposal={proposal} />

      <section className="space-y-3">
        <SectionHeader>Per-chamber votes</SectionHeader>
        <div className="grid gap-3 xl:grid-cols-2">
          {proposal.chambers.map((chamber) => (
            <ProposalChamberVetoCard
              key={chamber.chamberId}
              chamber={chamber}
              onVote={handleVote}
              submitting={submitting}
              vetoWindowOpen={vetoWindowOpen}
              viewerIsProposer={viewerIsProposer}
            />
          ))}
        </div>
      </section>

      <BallotDetails proposal={proposal} />
    </>
  );
}

export default withVoteRoute(
  "Chamber veto",
  apiProposalChamberVetoPage,
  ChamberVetoPage,
);
