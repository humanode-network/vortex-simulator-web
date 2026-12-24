import type { GovernorOpportunityAccountingDto } from "@/types/api";

// Keep the query limits aligned with the API's governor-opportunities/query.ts.
export const DEFAULT_OPPORTUNITY_PAGE_SIZE = 20;
export const MAX_OPPORTUNITY_PAGE_SIZE = 50;
export const OPPORTUNITY_REFRESH_MS = 60_000;

// A change at the head of an offset-based ledger can duplicate the tail
// indefinitely. Callers must also compare the response eras before appending.
export function canAppendGovernorOpportunities(
  current: GovernorOpportunityAccountingDto,
  fresh: GovernorOpportunityAccountingDto,
) {
  const seen = new Set(current.items.map((row) => row.occurrenceId));
  return (
    fresh.snapshotId === current.snapshotId &&
    fresh.page.offset === current.items.length &&
    fresh.page.total === current.page.total &&
    fresh.page.stage === current.page.stage &&
    fresh.page.state === current.page.state &&
    fresh.items.length > 0 &&
    fresh.items.every((row) => !seen.has(row.occurrenceId))
  );
}

export function mergeGovernorOpportunityPages(
  current: GovernorOpportunityAccountingDto,
  fresh: GovernorOpportunityAccountingDto,
): GovernorOpportunityAccountingDto {
  return {
    ...fresh,
    items: [
      ...new Map(
        [...current.items, ...fresh.items].map((item) => [
          item.occurrenceId,
          item,
        ]),
      ).values(),
    ],
  };
}
