import type { ReactNode } from "react";
import { StatTile } from "@/components/StatTile";

export function BallotStatsGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid gap-3 text-sm text-text sm:grid-cols-2 lg:grid-cols-4">
      {children}
    </div>
  );
}

export function BallotStat({
  label,
  value,
  detail,
}: {
  label: ReactNode;
  value: ReactNode;
  detail?: string;
}) {
  return (
    <StatTile
      label={label}
      value={
        detail ? (
          <>
            <span>{value}</span>
            <span className="text-xs font-semibold text-muted">{detail}</span>
          </>
        ) : (
          value
        )
      }
      variant="panel"
      className="flex min-h-24 flex-col items-center justify-center gap-1 py-4"
      valueClassName={
        detail
          ? "flex flex-col items-center gap-1 text-2xl font-semibold"
          : "text-2xl font-semibold"
      }
    />
  );
}
