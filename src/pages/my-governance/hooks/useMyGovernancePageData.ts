import { useCallback, useEffect, useRef, useState } from "react";

import { useVerifyViewer } from "@/app/auth/AuthContext";
import {
  apiChamber,
  apiChambers,
  apiClock,
  apiCmMe,
  apiMyGovernance,
} from "@/lib/apiClient";
import {
  DEFAULT_OPPORTUNITY_PAGE_SIZE,
  MAX_OPPORTUNITY_PAGE_SIZE,
  OPPORTUNITY_REFRESH_MS,
  canAppendGovernorOpportunities,
  mergeGovernorOpportunityPages,
} from "@/lib/governorOpportunityPages";
import { toTimestampMs } from "@/lib/dateTime";
import type {
  ChamberDto,
  ChamberGovernorDto,
  CmSummaryDto,
  DelegationGovernanceItemDto,
  GetClockResponse,
  GetMyGovernanceResponse,
  GovernorOpportunityStageDto,
  GovernorOpportunityStateDto,
} from "@/types/api";

const ROLLOVER_RETRY_MS = 10_000;

type DelegationGovernorMap = Record<string, ChamberGovernorDto[]>;

async function loadDelegationGovernorMap(
  delegationChambers: DelegationGovernanceItemDto[],
): Promise<DelegationGovernorMap> {
  const results = await Promise.allSettled(
    delegationChambers.map(async (item) => ({
      chamberId: item.chamberId,
      detail: await apiChamber(item.chamberId),
    })),
  );

  const next: DelegationGovernorMap = {};
  for (const result of results) {
    if (result.status === "fulfilled") {
      next[result.value.chamberId] = result.value.detail.governors;
    }
  }
  return next;
}

type LedgerFilter = {
  stage: GovernorOpportunityStageDto | null;
  state: GovernorOpportunityStateDto | null;
};
type ReadMode = "refresh" | "more" | "action" | LedgerFilter;

// Keep the visible prefix on refresh. If a new row shifted an offset or
// the era changed, discard the prefix and restart once from the first page.
async function readGovernance(
  current: GetMyGovernanceResponse | null,
  mode: ReadMode,
  verifyViewer: ReturnType<typeof useVerifyViewer>,
) {
  const prior = current?.opportunityAccounting;
  const filter = typeof mode === "object" ? mode : prior?.page;
  const requested =
    typeof mode === "object"
      ? 0
      : (prior?.items.length ?? 0) +
        (mode === "more" ? (prior?.page.limit ?? 0) : 0);
  // Without a snapshot ID the next page cannot tell us whether an earlier
  // ballot changed in another tab. Read the visible prefix again in that case.
  let prefix = mode === "more" && prior?.snapshotId ? current : null;
  let restarted = false;
  while (true) {
    const previous = prefix?.opportunityAccounting;
    const fresh = await apiMyGovernance({
      opportunityStage: filter?.stage,
      opportunityState: filter?.state,
      opportunityOffset: previous?.items.length,
      opportunityLimit: previous
        ? previous.page.limit
        : requested > DEFAULT_OPPORTUNITY_PAGE_SIZE
          ? Math.min(MAX_OPPORTUNITY_PAGE_SIZE, requested)
          : undefined,
    });
    await verifyViewer(fresh.viewerAddress);
    let accounting = fresh.opportunityAccounting;
    // Older servers can return anonymous defaults after a failed read.
    // Keep the last complete ledger and use the normal refresh warning.
    if (!accounting && (prior || fresh.eraActivity.era === "Era 0"))
      throw new Error("Governor progress is temporarily unavailable.");
    if (!accounting) return fresh;
    if (previous) {
      if (
        fresh.eraActivity.era !== prefix?.eraActivity.era ||
        !canAppendGovernorOpportunities(previous, accounting)
      ) {
        if (restarted)
          throw new Error("The opportunity history changed. Please try again.");
        prefix = null;
        restarted = true;
        continue;
      }
      accounting = mergeGovernorOpportunityPages(previous, accounting);
    }
    prefix = { ...fresh, opportunityAccounting: accounting };
    if (
      fresh.eraActivity.era !== current?.eraActivity.era ||
      accounting.items.length >= Math.min(requested, accounting.page.total)
    )
      return prefix;
    if (!accounting.items.length)
      throw new Error("Opportunity history could not advance.");
  }
}

export function useMyGovernancePageData() {
  const verifyViewer = useVerifyViewer();
  const [gov, setGov] = useState<GetMyGovernanceResponse | null>(null);
  const [chambers, setChambers] = useState<ChamberDto[] | null>(null);
  const [delegationGovernorsByChamber, setDelegationGovernorsByChamber] =
    useState<DelegationGovernorMap>({});
  const [clock, setClock] = useState<GetClockResponse | null>(null);
  const [cmSummary, setCmSummary] = useState<CmSummaryDto | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [opportunityLoading, setOpportunityLoading] = useState(false);
  const [opportunityError, setOpportunityError] = useState<string | null>(null);
  const revision = useRef(0);
  const busy = useRef(false);
  const latest = useRef<GetMyGovernanceResponse | null>(null);
  const nextEraAt = useRef<string | undefined>(undefined);

  const read = useCallback(
    async (mode: ReadMode) => {
      if (mode === "refresh" && busy.current) return;
      const request = ++revision.current;
      const previous = latest.current;
      busy.current = true;
      const ledgerAction = mode === "more" || typeof mode === "object";
      setOpportunityLoading(ledgerAction);
      if (mode !== "refresh") setOpportunityError(null);
      try {
        const load = () =>
          Promise.all([
            readGovernance(previous, mode, verifyViewer),
            apiClock().catch(() => null),
          ]);
        let [fresh, nextClock] = await load();
        // A rollover can happen between the clock and the governance read.
        if (
          nextClock &&
          Number(fresh.eraActivity.era) !== nextClock.currentEra
        ) {
          [fresh, nextClock] = await load();
          if (
            nextClock &&
            Number(fresh.eraActivity.era) !== nextClock.currentEra
          )
            throw new Error("The governing era changed. Please try again.");
        }
        if (request !== revision.current) return;
        if (
          !previous ||
          previous.eraActivity.era !== fresh.eraActivity.era ||
          mode === "action"
        ) {
          const [chamberList, cm, governorMap] = await Promise.all([
            apiChambers(),
            apiCmMe().catch(() => null),
            loadDelegationGovernorMap(fresh.delegation.chambers),
          ]);
          if (request !== revision.current) return;
          if (cm) await verifyViewer(cm.address);
          if (request !== revision.current) return;
          setChambers(chamberList.items);
          setCmSummary(cm);
          setDelegationGovernorsByChamber(governorMap);
        }
        latest.current = fresh;
        nextEraAt.current = nextClock?.nextEraAt;
        setGov(fresh);
        setClock(nextClock);
        setLoadError(null);
        setOpportunityError(null);
      } catch (error) {
        if (request !== revision.current) return;
        if (mode === "action") throw error;
        if (ledgerAction) setOpportunityError((error as Error).message);
        else setLoadError((error as Error).message);
      } finally {
        if (request === revision.current) {
          busy.current = false;
          setOpportunityLoading(false);
        }
      }
    },
    [verifyViewer],
  );

  useEffect(() => {
    let active = true;
    let timer: number;
    const refresh = async () => {
      if (!document.hidden) await read("refresh");
      if (!active) return;
      const untilRollover =
        toTimestampMs(nextEraAt.current ?? "", NaN) - Date.now();
      const delay = !Number.isFinite(untilRollover)
        ? OPPORTUNITY_REFRESH_MS
        : untilRollover <= 0
          ? ROLLOVER_RETRY_MS
          : Math.min(untilRollover, OPPORTUNITY_REFRESH_MS);
      window.clearTimeout(timer);
      timer = window.setTimeout(refresh, delay);
    };
    void refresh();
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      active = false;
      revision.current++;
      busy.current = false;
      window.clearTimeout(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [read]);

  const filterOpportunities = (
    stage: GovernorOpportunityStageDto | null,
    state: GovernorOpportunityStateDto | null,
  ) => read({ stage, state });
  const loadMoreOpportunities = () => read("more");
  const refreshGovernance = () => read("action");

  return {
    chambers,
    clock,
    cmSummary,
    delegationGovernorsByChamber,
    gov,
    loadError,
    opportunityError,
    opportunityLoading,
    filterOpportunities,
    loadMoreOpportunities,
    refreshGovernance,
  };
}
