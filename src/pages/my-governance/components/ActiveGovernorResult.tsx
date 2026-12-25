import { GlassyStatusChip, GlassyTile } from "@/components/GlassySection";
import { Kicker } from "@/components/Kicker";
import {
  forecastGovernorTarget,
  getActiveGovernorReasonCopy,
} from "@/lib/governorOpportunityUi";
import type {
  GovernorOpportunityAccountingDto,
  GetMyGovernanceResponse,
} from "@/types/api";

export function ActiveGovernorResult({
  accounting,
  rollup,
}: {
  accounting: GovernorOpportunityAccountingDto;
  rollup: GetMyGovernanceResponse["rollup"];
}) {
  const copy = getActiveGovernorReasonCopy(accounting.activeGovernorReason);
  const assessed =
    accounting.onEraRoster !== false && !accounting.bootstrapExempt;
  const pool = forecastGovernorTarget(accounting.pool);
  const chamber = forecastGovernorTarget(accounting.chamber);
  const pending = pool.pending + chamber.pending;
  const remaining = pool.remaining + chamber.remaining;

  return (
    <GlassyTile className="flex flex-col gap-4 px-4 py-4 sm:flex-row">
      <div className="min-w-0 flex-1 space-y-2">
        <Kicker>
          {rollup ? `Era ${rollup.era} result` : "Previous era result"}
        </Kicker>
        <div className="flex flex-wrap items-center gap-2">
          {rollup ? (
            <p className="text-sm font-medium text-text">
              {rollup.isActiveNextEra
                ? "Active Governor this era"
                : "Inactive Governor this era"}
            </p>
          ) : null}
          <GlassyStatusChip tone={copy.tone}>{copy.label}</GlassyStatusChip>
        </div>
        <p className="text-sm leading-5 text-muted">{copy.detail}</p>
      </div>
      {assessed ? (
        <section
          aria-label="Projected status next era"
          className="min-w-0 flex-1 space-y-2 border-t border-border/70 pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4"
        >
          <Kicker>Projected status next era</Kicker>
          <div className="flex flex-wrap items-center gap-2">
            <GlassyStatusChip tone={remaining ? "warn" : "ok"}>
              {remaining ? "Inactive" : "Active"}
            </GlassyStatusChip>
            <p className="text-sm font-medium text-text">
              {remaining
                ? `Still needed · ${pool.remaining} Pool · ${chamber.remaining} Chamber`
                : "No additional votes needed"}
            </p>
          </div>
          <p className="text-sm leading-5 text-muted">
            {pending
              ? "Assumes all pending stages count and nothing else changes before era close."
              : "Based on counted votes and targets today. New qualifying stages can change this result."}
          </p>
        </section>
      ) : null}
    </GlassyTile>
  );
}
