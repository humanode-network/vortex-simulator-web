import { GlassySection, GlassyStatusChip } from "@/components/GlassySection";
import { HintLabel } from "@/components/Hint";
import { formatDateTime } from "@/lib/dateTime";
import {
  forecastGovernorTarget,
  formatExposurePeriod,
  GOVERNOR_OPPORTUNITY_STAGES,
} from "@/lib/governorOpportunityUi";
import { governingStatusForCategories } from "@/lib/myGovernanceUi";
import type {
  GetMyGovernanceResponse,
  GovernorOpportunityStageDto,
  GovernorOpportunityStateDto,
  GovernorOpportunitySummaryDto,
} from "@/types/api";
import { GovernanceDetails } from "./GovernanceDetails";
import { GovernorOpportunityLedger } from "./GovernorOpportunityLedger";
import { PreviousEraResult } from "./PreviousEraResult";

type MyGovernanceThresholdCardProps = {
  activeEras?: number;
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

function voteCount(count: number) {
  return `${count} ${count === 1 ? "vote" : "votes"}`;
}

function qualificationText(summary: GovernorOpportunitySummaryDto) {
  const { required, completed, pendingCreditAt } = summary;
  const { recorded, remaining } = forecastGovernorTarget(summary);
  const pending = recorded ? `${voteCount(recorded)} pending credit` : null;
  const needed = remaining
    ? `${remaining} more ${remaining === 1 ? "vote" : "votes"} needed`
    : null;
  const conditional = remaining > Math.max(0, required - completed);
  if (required)
    return {
      value: `${completed} / ${required}`,
      detail: needed ?? pending ?? "Target met",
      conditional,
    };
  if (completed)
    return {
      value: `${voteCount(completed)} credited`,
      detail: needed ?? pending ?? "No target",
      conditional,
    };
  if (pending)
    return {
      value: pending,
      detail:
        needed ??
        (pendingCreditAt
          ? `${recorded > 1 ? "Next credit" : "Counts"} ${formatDateTime(pendingCreditAt)}`
          : null),
      conditional,
    };
  return { value: needed ?? "No requirement yet", detail: null, conditional };
}

function QualificationRow({
  label,
  summary,
}: {
  label: string;
  summary: GovernorOpportunitySummaryDto;
}) {
  const { value, detail, conditional } = qualificationText(summary);
  return (
    <div className="flex items-baseline justify-between gap-3 py-3 text-sm text-text">
      <dt className="shrink-0 font-medium">{label}</dt>
      <dd className="flex min-w-0 flex-wrap items-baseline justify-end gap-x-3 gap-y-1 text-right">
        <span className="font-medium tabular-nums">{value}</span>
        {detail && <span className="text-xs text-muted">{detail}</span>}
        {conditional && (
          <span className="text-xs text-muted">If pending stages count</span>
        )}
      </dd>
    </div>
  );
}

export function MyGovernanceThresholdCard({
  activeEras,
  eraActivity,
  eraEndsAt,
  onFilterOpportunities,
  onLoadMoreOpportunities,
  opportunityAccounting: accounting,
  opportunityError,
  opportunityLoading,
  rollup,
  timeLeftValue,
}: MyGovernanceThresholdCardProps) {
  const outsideRoster = accounting?.onEraRoster === false;
  const bootstrap = accounting?.bootstrapExempt === true;
  const categories = accounting
    ? GOVERNOR_OPPORTUNITY_STAGES.map(({ label, summaryKey }) => ({
        label,
        summary: accounting[summaryKey],
      }))
    : (eraActivity?.actions ?? []).map((action) => ({
        label: action.label,
        summary: {
          raw: action.required,
          accountable: action.required,
          completed: action.done,
          required: action.required,
        },
      }));
  const assessed = !outsideRoster && !bootstrap && categories.length > 0;
  const status = assessed
    ? governingStatusForCategories(
        categories.map(({ summary }) => summary),
        rollup?.isActiveNextEra,
        activeEras,
      )
    : null;
  const projectedActive = categories.every(
    ({ summary }) => forecastGovernorTarget(summary).remaining === 0,
  );
  const active = bootstrap || rollup?.isActiveNextEra;
  return (
    <GlassySection
      title={
        <HintLabel termId="governing_threshold">Governing threshold</HintLabel>
      }
    >
      <div>
        <div className="grid grid-cols-2 items-start gap-3 pb-4 text-center text-sm text-text sm:grid-cols-3">
          <div className="grid justify-items-center gap-2">
            <span className="font-medium text-muted">
              Era {eraActivity?.era ?? "—"}
            </span>
            <GlassyStatusChip tone={active ? "ok" : "neutral"}>
              {active
                ? "Active"
                : active === false
                  ? "Inactive"
                  : "Not assessed"}
            </GlassyStatusChip>
          </div>
          <div className="order-last col-span-2 flex flex-wrap items-baseline justify-center gap-x-2 gap-y-1 tabular-nums sm:order-none sm:col-span-1 sm:grid">
            <span className="text-muted">Time left</span>
            <span className="font-medium">{timeLeftValue}</span>
            {eraEndsAt && (
              <time className="text-xs text-muted" dateTime={eraEndsAt}>
                Ends {formatDateTime(eraEndsAt)}
              </time>
            )}
          </div>
          {assessed ? (
            <section
              aria-label="Projected status next era"
              className="grid justify-items-center gap-2"
            >
              <span className="font-medium text-muted">
                Next era · projected
              </span>
              <GlassyStatusChip tone={projectedActive ? "ok" : "warn"}>
                {projectedActive ? "Active" : "Inactive"}
              </GlassyStatusChip>
            </section>
          ) : (
            <div className="grid justify-items-center gap-2">
              <span className="text-muted">Qualification</span>
              <span>
                {outsideRoster
                  ? "No assessment"
                  : bootstrap
                    ? "Bootstrap exemption"
                    : "Unavailable"}
              </span>
            </div>
          )}
        </div>
        {assessed && (
          <dl className="divide-y divide-border/60 border-t border-border/70">
            {categories.map(({ label, summary }) => (
              <QualificationRow key={label} label={label} summary={summary} />
            ))}
          </dl>
        )}
        {(outsideRoster || bootstrap) && (
          <p className="pb-3 text-sm text-muted">
            {outsideRoster
              ? "Only Governors on the opening roster are assessed. You can still vote when eligible."
              : "Voting is optional during era 0. You retain Active status next era."}
          </p>
        )}
        {accounting && (
          <GovernorOpportunityLedger
            accounting={accounting}
            error={opportunityError}
            loading={opportunityLoading}
            onFilter={onFilterOpportunities}
            onLoadMore={onLoadMoreOpportunities}
          />
        )}
        <PreviousEraResult rollup={rollup} />
        <GovernanceDetails label="How qualification works">
          <div className="space-y-2 text-sm text-muted">
            {status && (
              <p>
                Progress on counted votes ·{" "}
                <HintLabel termId={status.termId} title={status.label}>
                  {status.label}
                </HintLabel>
              </p>
            )}
            <p>
              Vote on one third of the qualifying stages in each category,
              rounded up. Extra Pool votes cannot cover a Chamber shortfall, or
              vice versa.
            </p>
            {accounting && (
              <p>
                Each stage must give you enough time to vote. The default{" "}
                <HintLabel termId="governor_opportunity_exposure">
                  exposure period
                </HintLabel>{" "}
                is {formatExposurePeriod(accounting.exposureSeconds)}. Your
                voting history shows each stage’s timing.
              </p>
            )}
            <p>
              Only stages opened this era set your targets. Your first eligible
              vote on a stage opened earlier can earn credit this era. Changing
              a vote earns no extra credit.
            </p>
            <p>
              The projection assumes pending stages qualify and nothing else
              changes before the era ends. Your current status stays fixed until
              then.
            </p>
          </div>
        </GovernanceDetails>
      </div>
    </GlassySection>
  );
}
