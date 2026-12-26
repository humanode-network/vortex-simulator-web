import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useVerifyViewer } from "@/app/auth/AuthContext";
import { Button } from "@/components/primitives/button";
import { apiPreviousEraResult } from "@/lib/apiClient";
import { formatDateTime } from "@/lib/dateTime";
import { DEFAULT_OPPORTUNITY_PAGE_SIZE } from "@/lib/governorOpportunityPages";
import {
  getActiveGovernorReasonCopy,
  getGovernorOpportunityStateCopy,
} from "@/lib/governorOpportunityUi";
import { getVoteHistoryHref } from "@/lib/voteHistoryHref";
import type {
  GetMyGovernanceResponse,
  GovernorOpportunityItemDto,
  PreviousEraResultDto,
} from "@/types/api";
import { GovernanceDetails } from "./GovernanceDetails";

type Rollup = NonNullable<GetMyGovernanceResponse["rollup"]>;

function outcome(item: GovernorOpportunityItemDto, cutoff: number) {
  if (item.participatedAt && Date.parse(item.participatedAt) >= cutoff)
    return "Voted after the era cutoff";
  if (item.state === "excluded")
    return getGovernorOpportunityStateCopy(item).detail;
  if (item.carriedCredit && item.openingEra !== undefined)
    return `Credited from a stage opened in era ${item.openingEra}`;
  if (item.carriedCredit === false)
    return "Vote recorded without enough time for credit";
  if (item.state === "completed") return "Credited";
  if (item.accountable) return "No vote before the cutoff";
  return item.closedAt && Date.parse(item.closedAt) < cutoff
    ? "Closed before reaching the exposure period"
    : "Too little exposure before the era ended";
}

function Assessment({ result }: { result: PreviousEraResultDto }) {
  const { pool, chamber, rolledAt, assessmentReason, items } = result;
  const cutoff = Date.parse(rolledAt);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap justify-between gap-1">
        <p>
          {assessmentReason === "not_evaluated_yet"
            ? result.status
            : getActiveGovernorReasonCopy(assessmentReason).label}
        </p>
        <time dateTime={rolledAt} className="text-xs text-muted">
          Era ended {formatDateTime(rolledAt)}
        </time>
      </div>
      {pool && chamber ? (
        <table className="w-full text-right text-xs tabular-nums">
          <thead className="text-muted">
            <tr>
              <th className="text-left">Stage</th>
              <th>
                Counted
                <span className="sr-only sm:not-sr-only"> / eligible</span>
              </th>
              <th>Credited</th>
              <th>Target</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries({ Pool: pool, Chamber: chamber }).map(
              ([label, row]) => (
                <tr key={label} className="border-b border-border/50">
                  <th scope="row" className="py-2 text-left font-medium">
                    {label}
                  </th>
                  <td>
                    {row.raw ? `${row.accountable} of ${row.raw}` : "None"}
                  </td>
                  <td>{row.completed}</td>
                  <td>{row.required || "None"}</td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      ) : (
        <p>
          {result.completedTotal} credited · {result.requiredTotal} required
        </p>
      )}
      {!result.historyAvailable ? (
        <p className="text-xs text-muted">
          Individual stage records are unavailable for this result.
        </p>
      ) : items.length === 0 ? (
        <p className="text-xs text-muted">No voting stages in this era.</p>
      ) : (
        <ul className="divide-y divide-border/60">
          {items.map((item) => {
            const stage = item.stage === "pool" ? "Pool" : "Chamber";
            const href = getVoteHistoryHref(item);
            return (
              <li
                key={item.occurrenceId}
                className="grid gap-1 py-2 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] sm:gap-4"
              >
                <div>
                  <p className="font-medium [overflow-wrap:anywhere]">
                    {href ? (
                      <Link
                        to={href}
                        className="text-primary underline-offset-2 hover:underline"
                      >
                        {item.proposalTitle}
                      </Link>
                    ) : (
                      item.proposalTitle
                    )}
                  </p>
                  <p className="text-xs text-muted">
                    {stage}
                    {item.milestoneIndex != null &&
                      ` · Milestone ${item.milestoneIndex}`}{" "}
                    · {item.recovered ? "Pool recovered" : "Opened"}{" "}
                    <time
                      className="whitespace-nowrap"
                      dateTime={item.openedAt}
                    >
                      {formatDateTime(item.openedAt)}
                    </time>
                  </p>
                </div>
                <div className="sm:text-right">
                  <p>{outcome(item, cutoff)}</p>
                  {item.participatedAt && !item.recovered ? (
                    <time
                      className="text-xs text-muted"
                      dateTime={item.participatedAt}
                    >
                      Voted {formatDateTime(item.participatedAt)}
                    </time>
                  ) : item.closedAt ? (
                    <time
                      className="text-xs text-muted"
                      dateTime={item.closedAt}
                    >
                      Closed {formatDateTime(item.closedAt)}
                    </time>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function ResultDetails({ rollup }: { rollup: Rollup }) {
  const verifyViewer = useVerifyViewer();
  const [result, setResult] = useState<PreviousEraResultDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const request = useRef(0);
  useEffect(
    () => () => {
      request.current++;
    },
    [],
  );

  async function load(previous?: PreviousEraResultDto) {
    const revision = ++request.current;
    const offset = previous?.items.length ?? 0;
    setLoading(true);
    setError(false);
    try {
      const { viewerAddress, result: page } = await apiPreviousEraResult(
        offset,
        DEFAULT_OPPORTUNITY_PAGE_SIZE,
      );
      if (request.current !== revision) return;
      await verifyViewer(viewerAddress);
      if (request.current !== revision) return;
      // The clock or wallet may change between the dashboard and this read.
      if (
        !viewerAddress ||
        !page ||
        page.era !== rollup.era ||
        page.rolledAt !== rollup.rolledAt ||
        page.isActiveNextEra !== rollup.isActiveNextEra ||
        page.page.offset !== offset ||
        (previous &&
          (page.page.total !== previous.page.total || !page.items.length))
      ) {
        setResult(null);
        setError(true);
        return;
      }
      setResult(
        previous
          ? { ...page, items: [...previous.items, ...page.items] }
          : page,
      );
    } catch {
      if (request.current === revision) setError(true);
    } finally {
      if (request.current === revision) setLoading(false);
    }
  }

  return (
    <GovernanceDetails
      label={`Era ${rollup.era} result`}
      meta={rollup.isActiveNextEra ? "Active this era" : "Inactive this era"}
      onToggle={(open) => {
        if (open) void load();
        else {
          request.current++;
          setResult(null);
        }
      }}
    >
      <div className="space-y-2 text-sm text-text">
        {result && <Assessment result={result} />}
        {loading ? (
          <p role="status" className="text-sm text-muted">
            Loading result…
          </p>
        ) : error ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p role="alert">Could not load this era’s records.</p>
            <Button
              size="compact"
              variant="ghost"
              onClick={() => void load(result ?? undefined)}
            >
              Retry
            </Button>
          </div>
        ) : result && result.items.length < result.page.total ? (
          <Button
            size="compact"
            variant="ghost"
            onClick={() => void load(result)}
          >
            Load more records
          </Button>
        ) : null}
      </div>
    </GovernanceDetails>
  );
}

export function PreviousEraResult({
  rollup,
}: Pick<GetMyGovernanceResponse, "rollup">) {
  return rollup ? (
    <ResultDetails key={rollup.rolledAt} rollup={rollup} />
  ) : null;
}
