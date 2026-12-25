import { GlassyTile, GlassyTileHeading } from "@/components/GlassySection";
import { Kicker } from "@/components/Kicker";
import type { GovernorOpportunitySummaryDto } from "@/types/api";

type GovernorOpportunitySummaryTileProps = {
  label: string;
  bootstrap: boolean;
  summary: GovernorOpportunitySummaryDto;
};

export function GovernorOpportunitySummaryTile({
  label,
  bootstrap,
  summary,
}: GovernorOpportunitySummaryTileProps) {
  const remaining = Math.max(0, summary.required - summary.completed);
  return (
    <GlassyTile className="flex h-full flex-col gap-3 px-4 py-4">
      <div className="flex items-baseline justify-between gap-3">
        <Kicker>{label}</Kicker>
        <GlassyTileHeading className="text-base">
          {summary.completed} / {summary.required}
        </GlassyTileHeading>
      </div>
      <p className="text-sm text-text">
        {bootstrap
          ? "Optional during era 0"
          : summary.required === 0
            ? "No votes required yet"
            : remaining === 0
              ? "Target met"
              : `${remaining} more ${remaining === 1 ? "vote" : "votes"} needed`}
      </p>
      <div className="mt-auto grid grid-cols-2 gap-2 text-center text-xs text-muted">
        <div className="rounded-lg border border-border/70 px-2 py-2">
          <strong className="block text-sm text-text">
            {summary.accountable}
          </strong>
          Counted stages
        </div>
        <div className="rounded-lg border border-border/70 px-2 py-2">
          <strong className="block text-sm text-text">{summary.raw}</strong>
          Eligible stages
        </div>
      </div>
    </GlassyTile>
  );
}
