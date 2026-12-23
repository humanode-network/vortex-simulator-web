import {
  GlassyMetricTile,
  GlassySection,
  GlassyTile,
} from "@/components/GlassySection";
import { HintLabel } from "@/components/Hint";
import { formatDateTime } from "@/lib/dateTime";
import {
  formatExposurePeriod,
  GOVERNOR_OPPORTUNITY_STAGES,
} from "@/lib/governorOpportunityUi";
import { governingStatusForCategories } from "@/lib/myGovernanceUi";
import type {
  GetMyGovernanceResponse,
  GovernorOpportunityStageDto,
  GovernorOpportunityStateDto,
} from "@/types/api";
import { GovernorOpportunityLedger } from "./GovernorOpportunityLedger";
import { ActiveGovernorResult } from "./ActiveGovernorResult";
import { GovernorOpportunitySummaryTile } from "./GovernorOpportunitySummaryTile";

type MyGovernanceThresholdCardProps = {
  eraActivity: GetMyGovernanceResponse["eraActivity"] | undefined;
  eraEndsAt?: string;
  rollup: GetMyGovernanceResponse["rollup"];
  timeLeftValue: string;
  opportunityAccounting: GetMyGovernanceResponse["opportunityAccounting"];
  opportunityError: string | null;
  opportunityLoading: boolean;
  onFilterOpportunities: (
    stage: GovernorOpportunityStageDto | null,
    state: GovernorOpportunityStateDto | null,
  ) => void;
  onLoadMoreOpportunities: () => void;
};

function formatEraActionLabel(label: string): string {
  return `${label.replace(/\s+this era$/i, "").trim()} this era`;
}

export function MyGovernanceThresholdCard({
  eraActivity,
  eraEndsAt,
  onFilterOpportunities,
  onLoadMoreOpportunities,
  opportunityAccounting,
  opportunityError,
  opportunityLoading,
  rollup,
  timeLeftValue,
}: MyGovernanceThresholdCardProps) {
  const categories = opportunityAccounting
    ? GOVERNOR_OPPORTUNITY_STAGES.map((stage) => ({
        label: stage.requirementLabel,
        summary: opportunityAccounting[stage.summaryKey],
      }))
    : (eraActivity?.actions ?? []).map((action) => ({
        label: formatEraActionLabel(action.label),
        summary: {
          raw: action.required,
          accountable: action.required,
          completed: action.done,
          required: action.required,
        },
      }));

  const outsideRoster = opportunityAccounting?.onEraRoster === false;
  const bootstrap = opportunityAccounting?.bootstrapExempt === true;
  const status =
    outsideRoster || bootstrap
      ? null
      : governingStatusForCategories(categories.map(({ summary }) => summary));

  return (
    <GlassySection
      title={
        <HintLabel termId="governing_threshold">Governing threshold</HintLabel>
      }
    >
      <div className="space-y-4">
        <GlassyTile className="px-4 py-3 text-sm text-muted">
          {outsideRoster
            ? "Only Governors on the opening roster are assessed this era. You can still vote on proposals where you are eligible."
            : bootstrap
              ? "Governors on the era 0 opening roster retain Active status next era. Voting targets are shown for reference."
              : "To earn Active status next era, meet both targets by era close. Each requires one third of the counted stages, rounded up separately. Stages only count if they reach their exposure period in the era they opened."}
        </GlassyTile>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { key: "era", label: "Era", value: eraActivity?.era ?? "—" },
            {
              key: "time",
              label: "Time left",
              value: (
                <>
                  <span>{timeLeftValue}</span>
                  {eraEndsAt ? (
                    <time
                      className="block text-xs font-normal text-muted"
                      dateTime={eraEndsAt}
                    >
                      Ends {formatDateTime(eraEndsAt)}
                    </time>
                  ) : null}
                </>
              ),
            },
            {
              label: (
                <HintLabel termId="governor_opportunity_exposure">
                  Exposure period
                </HintLabel>
              ),
              key: "exposure",
              value: opportunityAccounting
                ? formatExposurePeriod(opportunityAccounting.exposureSeconds)
                : "—",
            },
            {
              label: "Progress this era",
              key: "status",
              value: status ? (
                <HintLabel termId={status.termId}>{status.label}</HintLabel>
              ) : outsideRoster ? (
                "No assessment"
              ) : bootstrap ? (
                "Bootstrap exemption"
              ) : (
                "—"
              ),
            },
          ].map((tile) => (
            <GlassyMetricTile
              key={tile.key}
              label={
                typeof tile.label === "string" && tile.label === "Era" ? (
                  <HintLabel termId="governing_era">{tile.label}</HintLabel>
                ) : (
                  tile.label
                )
              }
              value={tile.value}
            />
          ))}
        </div>
        {!outsideRoster && categories.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {categories.map(({ label, summary }) => (
              <GovernorOpportunitySummaryTile
                key={label}
                label={label}
                summary={summary}
                bootstrap={bootstrap}
              />
            ))}
          </div>
        ) : null}
        {opportunityAccounting ? (
          <>
            <ActiveGovernorResult
              reason={opportunityAccounting.activeGovernorReason}
              rollup={rollup}
            />
            <GovernorOpportunityLedger
              accounting={opportunityAccounting}
              error={opportunityError}
              loading={opportunityLoading}
              onFilter={onFilterOpportunities}
              onLoadMore={onLoadMoreOpportunities}
            />
          </>
        ) : null}
      </div>
    </GlassySection>
  );
}
