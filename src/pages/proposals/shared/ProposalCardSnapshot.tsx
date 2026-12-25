import type { ReactNode } from "react";
import { StageDataTile } from "@/components/StageDataTile";
import { Surface } from "@/components/Surface";
import { getBallotStats, getPoolStats } from "@/lib/ballotStats";
import { getFormationProgress } from "@/lib/dtoParsers";
import {
  getPoolProposalListStats,
  getProposalListLoadingMessage,
} from "@/lib/proposalListUi";
import { hasFinishedRoute } from "@/lib/proposalRoutes";
import type {
  FeedItemDto,
  ProposalListItemDto,
  ProposalStageDatumDto,
} from "@/types/api";
import type { ProposalCardPages } from "../hooks/useExpandedProposalPages";
import {
  ProposalChamberSnapshot,
  ProposalPoolSnapshot,
} from "./ProposalVoteSnapshots";

function StageDataGrid({
  items,
  includeTone = true,
}: {
  items: ProposalStageDatumDto[];
  includeTone?: boolean;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((item, index) => (
        <StageDataTile
          key={`${item.title}-${index}`}
          title={item.title}
          description={item.description}
          value={item.value}
          tone={includeTone ? item.tone : undefined}
        />
      ))}
    </div>
  );
}

function StageSummary({
  title,
  items,
  children,
  className = "px-5 py-4 text-sm text-muted",
  includeTone,
}: {
  title: string;
  items: ProposalStageDatumDto[];
  children: ReactNode;
  className?: string;
  includeTone?: boolean;
}) {
  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold text-text">{title}</p>
      <Surface variant="glass" radius="2xl" shadow="tile" className={className}>
        {children}
      </Surface>
      <StageDataGrid items={items} includeTone={includeTone} />
    </div>
  );
}

type ProposalCardSnapshotProps = { pages: ProposalCardPages } & (
  | { source: "feed"; item: FeedItemDto; children: ReactNode }
  | { source: "list"; item: ProposalListItemDto; children?: never }
);

export function ProposalCardSnapshot({
  source,
  item,
  pages,
  children,
}: ProposalCardSnapshotProps) {
  const {
    finishedPage,
    poolPage,
    chamberPage,
    citizenVetoPage,
    chamberVetoPage,
    formationPage,
  } = pages;
  const feed = source === "feed";
  if (finishedPage) {
    return (
      <StageSummary
        title="Outcome status"
        items={finishedPage.stageData}
        includeTone={false}
      >
        {finishedPage.terminalSummary}
      </StageSummary>
    );
  }

  // Feed events can keep their previous stage after the route has changed.
  if (feed && hasFinishedRoute(item.href)) {
    return <LoadingMessage>Loading outcome details...</LoadingMessage>;
  }
  if (item.stage === "pool" && poolPage) {
    const stats = feed
      ? getPoolStats(poolPage)
      : getPoolProposalListStats(poolPage);
    return <ProposalPoolSnapshot pool={poolPage} stats={stats} />;
  }
  if (item.stage === "vote" && chamberPage) {
    return (
      <ProposalChamberSnapshot
        formationEligible={feed ? undefined : chamberPage.formationEligible}
        stats={getBallotStats(chamberPage)}
        timeLeft={chamberPage.timeLeft}
      />
    );
  }

  const vetoClass = feed ? "space-y-2 px-5 py-4" : undefined;
  if (item.stage === "citizen_veto" && citizenVetoPage) {
    const { attemptsRemaining, attemptsUsed, eligibleCitizens, stageData } =
      citizenVetoPage;
    return (
      <StageSummary
        title="Citizen veto snapshot"
        items={stageData}
        className={vetoClass}
      >
        {feed ? (
          <>
            <p className="text-sm text-text">
              Eligible Citizens: {eligibleCitizens}
            </p>
            <p className="text-xs text-muted">
              Attempts used: {attemptsUsed} · Remaining: {attemptsRemaining}
            </p>
          </>
        ) : (
          <>
            Citizen-tier voters can remand this approved decision for
            reconsideration. Attempts used: {attemptsUsed} /{" "}
            {attemptsUsed + attemptsRemaining}.
          </>
        )}
      </StageSummary>
    );
  }
  if (item.stage === "chamber_veto" && chamberVetoPage) {
    const { vetoingChambers, chamberThreshold, activeChambers, stageData } =
      chamberVetoPage;
    return (
      <StageSummary
        title="Chamber veto snapshot"
        items={stageData}
        className={vetoClass}
      >
        {feed ? (
          <>
            <p className="text-sm text-text">
              Vetoing chambers: {vetoingChambers} / {chamberThreshold}
            </p>
            <p className="text-xs text-muted">
              Active chambers: {activeChambers}
            </p>
          </>
        ) : (
          <>
            {vetoingChambers} / {chamberThreshold} chambers currently count as
            vetoing.
          </>
        )}
      </StageSummary>
    );
  }
  if (item.stage === "build" && formationPage) {
    const stats = getFormationProgress(formationPage);
    const { progress, timeLeft, stageData } = formationPage;
    return (
      <StageSummary
        title="Execution snapshot"
        items={stageData.slice(0, 3)}
        className="space-y-3 px-5 py-4"
        includeTone={false}
      >
        <div
          className={
            feed
              ? "flex flex-wrap items-center justify-between gap-2 text-sm"
              : "flex items-center justify-between text-sm"
          }
        >
          <span className="font-semibold text-text">Progress</span>
          <span className="font-semibold text-text">{progress}</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-border">
          <div
            className="h-full bg-accent"
            style={{
              width: `${Math.min(Math.max(stats.progressValue, 0), 100)}%`,
            }}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
          <span>
            Milestones {stats.milestones.a} / {stats.milestones.b}
          </span>
          <span>
            Team {stats.team.a} / {stats.team.b}
          </span>
          <span>Time left {timeLeft}</span>
        </div>
      </StageSummary>
    );
  }

  if (source === "list") {
    const loading = getProposalListLoadingMessage(item);
    if (loading) return <LoadingMessage>{loading}</LoadingMessage>;
  }
  if (children) return children;
  if (!item.stageData) return null;
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold text-text">Stage data</p>
      <StageDataGrid items={item.stageData} />
    </div>
  );
}

function LoadingMessage({ children }: { children: string }) {
  return (
    <Surface
      variant="glass"
      radius="2xl"
      shadow="tile"
      className="px-5 py-4 text-sm text-muted"
    >
      {children}
    </Surface>
  );
}
