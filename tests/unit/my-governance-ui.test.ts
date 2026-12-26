import { expect, test } from "@rstest/core";
import { networkShareSchema } from "../../src/lib/api/networkShare";
import { formatDateTime } from "../../src/lib/dateTime";
import {
  canAppendGovernorOpportunities,
  mergeGovernorOpportunityPages,
} from "../../src/lib/governorOpportunityPages";

import {
  formatDayHourMinute,
  formatNetworkSharePercent,
  getRequirementProgress,
  governingStatusForCategories,
  governingStatusForProgress,
  governingStatusTermId,
  proposalRightsByTier,
  requirementLabel,
} from "../../src/lib/myGovernanceUi";
import {
  formatExposurePeriod,
  forecastGovernorTarget,
  GOVERNOR_OPPORTUNITY_STAGES,
  GOVERNOR_OPPORTUNITY_STATE_OPTIONS,
  getActiveGovernorReasonCopy,
  getGovernorOpportunityStateCopy,
  governorOpportunityToFeedItem,
  governorVoteNeed,
  isGovernorOpportunityStage,
  isGovernorOpportunityState,
  isOutstandingGovernorOpportunity,
} from "../../src/lib/governorOpportunityUi";

test("getRequirementProgress formats capped tier requirement progress", () => {
  expect(
    getRequirementProgress(
      "activeEras",
      {
        activeEras: 7,
        acceptedProposals: 0,
        formationParticipation: 0,
        governorEras: 0,
      },
      {
        activeEras: 5,
        acceptedProposals: 0,
        formationParticipation: 0,
        governorEras: 0,
      },
    ),
  ).toEqual({ done: 7, required: 5, percent: 100 });
});

test("getRequirementProgress treats zero requirements as complete", () => {
  expect(
    getRequirementProgress(
      "acceptedProposals",
      {
        activeEras: 0,
        acceptedProposals: 0,
        formationParticipation: 0,
        governorEras: 0,
      },
      {
        activeEras: 0,
        acceptedProposals: 0,
        formationParticipation: 0,
        governorEras: 0,
      },
    ),
  ).toEqual({ done: 0, required: 0, percent: 100 });
});

test("governingStatusForProgress classifies threshold bands", () => {
  expect(governingStatusForProgress(6, 5)).toEqual({
    label: "Ahead",
    termId: "governing_status_ahead",
  });
  expect(governingStatusForProgress(5, 5)).toEqual({
    label: "Stable",
    termId: "governing_status_stable",
  });
  expect(governingStatusForProgress(4, 5)).toEqual({
    label: "Falling behind",
    termId: "governing_status_falling_behind",
  });
  expect(governingStatusForProgress(3, 5)).toEqual({
    label: "At risk",
    termId: "governing_status_at_risk",
  });
  expect(governingStatusForProgress(2, 5)).toEqual({
    label: "Losing status",
    termId: "governing_status_losing_status",
  });
});

test("governingStatusTermId maps labels to glossary term ids", () => {
  expect(governingStatusTermId("Ahead")).toBe("governing_status_ahead");
  expect(governingStatusTermId("Stable")).toBe("governing_status_stable");
  expect(governingStatusTermId("Falling behind")).toBe(
    "governing_status_falling_behind",
  );
  expect(governingStatusTermId("At risk")).toBe("governing_status_at_risk");
  expect(governingStatusTermId("Losing status")).toBe(
    "governing_status_losing_status",
  );
});

test("live governing status caps surplus votes separately for Pool and chamber", () => {
  const status = (pool: number, chamber: number, required = 1) =>
    governingStatusForCategories(
      [
        { completed: pool, required },
        { completed: chamber, required },
      ],
      true,
    )?.label;
  expect(status(0, 2)).toBe("Losing status");
  expect(status(4, 0)).toBe("Losing status");
  expect(status(1, 1)).toBe("On track to retain");
  expect(status(1, 2)).toBe("Ahead");
  expect(status(0, 0, 0)).toBe("No requirements yet");
  expect(status(4, 1, 2)).toBe("Falling behind");
  expect(status(4, 1, 3)).toBe("At risk");
  expect(governingStatusForCategories([], undefined)).toBeNull();
  expect(
    governingStatusForCategories(
      [
        { completed: 0, required: 0 },
        { completed: 1, required: 1 },
      ],
      false,
      1,
    )?.label,
  ).toBe("On track to regain");
  expect(
    governingStatusForCategories([{ completed: 1, required: 1 }], false, 0)
      ?.label,
  ).toBe("On track to qualify");
});

test("live progress describes qualification without implying an inactive Governor can lose status", () => {
  const status = (done: number, active: boolean | undefined, required = 5) =>
    governingStatusForCategories([{ completed: done, required }], active, 2)
      ?.label;
  expect(status(5, undefined)).toBe("On track to qualify");
  expect(status(0, undefined)).toBe("Missing qualification");
  expect(status(0, false, 0)).toBe("No requirements yet");
  expect([2, 3, 4, 5, 6].map((done) => status(done, false))).toEqual([
    "Missing qualification",
    "Unlikely to qualify",
    "Falling behind",
    "On track to regain",
    "Ahead",
  ]);
  expect([2, 3, 4, 5, 6].map((done) => status(done, true))).toEqual([
    "Losing status",
    "At risk",
    "Falling behind",
    "On track to retain",
    "Ahead",
  ]);
});

test("formatDayHourMinute formats time left", () => {
  expect(formatDayHourMinute(172_860_000, 0)).toBe("2d:00h:01m");
  expect(formatDayHourMinute(0, 60_000)).toBe("0d:00h:00m");
});

test("network shares retain precision for large populations and real zeroes", () => {
  const digits = (value: string) => value.replace(/[^\d.]/g, "");
  expect(digits(formatNetworkSharePercent(100))).toBe("100");
  expect(digits(formatNetworkSharePercent(100 / 10))).toBe("10");
  expect(digits(formatNetworkSharePercent(100 / 1_000_000))).toBe("0.0001");
  expect(digits(formatNetworkSharePercent(100 / 1_000_000_000))).toBe(
    "0.0000001",
  );
  expect(digits(formatNetworkSharePercent(0))).toBe("0");
});

test("network ownership rejects malformed or non-finite API metrics", () => {
  const share = {
    percent: 50,
    activeHumanNodes: 2,
    humanNodeActive: true,
    finalizedBlockHash: `0x${"ab".repeat(32)}`,
    checkedAt: "2026-10-24T12:00:00.000Z",
  };
  expect(networkShareSchema.parse(share)).toEqual(share);
  for (const invalid of [
    { items: [] },
    { ...share, percent: NaN },
    { ...share, percent: Infinity },
    { ...share, percent: 101 },
    { ...share, percent: -1 },
    { ...share, activeHumanNodes: -1 },
    { ...share, activeHumanNodes: 1.5 },
    { ...share, finalizedBlockHash: "unverified" },
    { ...share, checkedAt: "unknown" },
  ]) {
    expect(networkShareSchema.safeParse(invalid).success).toBe(false);
  }
});

test("tier requirement and proposal-rights vocabulary stays stable", () => {
  expect(requirementLabel.governorEras).toBe("Run a node as a governor (eras)");
  expect(proposalRightsByTier.Citizen).toContain("DAO core");
});

test("fair opportunity copy distinguishes exposure, completion, and exclusions", () => {
  expect(GOVERNOR_OPPORTUNITY_STAGES.map((stage) => stage.value)).toEqual([
    "pool",
    "vote",
  ]);
  expect(GOVERNOR_OPPORTUNITY_STATE_OPTIONS).toHaveLength(5);
  expect(isGovernorOpportunityStage("vote")).toBe(true);
  expect(isGovernorOpportunityStage("build")).toBe(false);
  expect(isGovernorOpportunityState("missed")).toBe(true);
  expect(isGovernorOpportunityState("unknown")).toBe(false);
  expect(formatExposurePeriod(86_400)).toBe("24 hours");
  expect(formatExposurePeriod(1_800)).toBe("30 minutes");
  expect(formatExposurePeriod(5_400)).toBe("1.5 hours");
  expect(formatExposurePeriod(45)).toBe("45 seconds");
  expect(
    getActiveGovernorReasonCopy("no_accountable_opportunities").label,
  ).toBe("No accountable opportunities");
  expect(
    getGovernorOpportunityStateCopy({
      occurrenceId: "proposal:pool:opened",
      proposalId: "proposal",
      proposalTitle: "Proposal",
      chamberId: "general",
      chamberTitle: "General",
      proposalStage: "pool",
      stage: "pool",
      state: "available",
      accountable: false,
      canBecomeAccountable: true,
      participated: false,
      openedAt: "2026-08-25T00:00:00.000Z",
      accountableAt: "2026-08-26T00:00:00.000Z",
      closedAt: null,
      exclusionReason: null,
    }).label,
  ).toBe("Exposure building");
  expect(
    getGovernorOpportunityStateCopy({
      occurrenceId: "proposal:vote:opened",
      proposalId: "proposal",
      proposalTitle: "Proposal",
      chamberId: "general",
      chamberTitle: "General",
      proposalStage: "vote",
      stage: "vote",
      state: "excluded",
      accountable: false,
      canBecomeAccountable: false,
      participated: false,
      openedAt: "2026-08-25T00:00:00.000Z",
      accountableAt: "2026-08-26T00:00:00.000Z",
      closedAt: null,
      exclusionReason: "formation_team_member",
    }).detail,
  ).toContain("Formation team members");
  expect(
    getGovernorOpportunityStateCopy({
      occurrenceId: "proposal:pool:court-delayed",
      proposalId: "proposal",
      proposalTitle: "Proposal",
      chamberId: "general",
      chamberTitle: "General",
      proposalStage: "failed",
      stage: "pool",
      state: "closed_unaccountable",
      accountable: false,
      canBecomeAccountable: false,
      participated: false,
      openedAt: "2026-08-25T00:00:00.000Z",
      accountableAt: "2026-08-27T00:00:00.000Z",
      closedAt: "2026-08-26T00:00:00.000Z",
      exclusionReason: "court_voting_restriction",
    }).detail,
  ).toContain("unrestricted exposure");
});

test("early participation is recorded without claiming completion", () => {
  const copy = getGovernorOpportunityStateCopy({
    occurrenceId: "proposal-early:pool:2026-08-01",
    proposalId: "proposal-early",
    proposalTitle: "Early action",
    chamberId: "general",
    chamberTitle: "General",
    proposalStage: "pool",
    stage: "pool",
    state: "available",
    accountable: false,
    canBecomeAccountable: true,
    participated: true,
    openedAt: "2026-08-01T00:00:00.000Z",
    accountableAt: "2026-08-02T00:00:00.000Z",
    closedAt: null,
    exclusionReason: null,
  });

  expect(copy.label).toBe("Action recorded");
  expect(copy.detail).toContain("will count if this stage remains open");
  expect(
    isOutstandingGovernorOpportunity({
      occurrenceId: "proposal-early:pool:2026-08-01",
      proposalId: "proposal-early",
      proposalTitle: "Early action",
      chamberId: "general",
      chamberTitle: "General",
      proposalStage: "pool",
      stage: "pool",
      state: "available",
      accountable: false,
      canBecomeAccountable: true,
      participated: true,
      openedAt: "2026-08-01T00:00:00.000Z",
      accountableAt: "2026-08-02T00:00:00.000Z",
      closedAt: null,
      exclusionReason: null,
    }),
  ).toBe(false);
});

test("fair opportunity feed cards preserve canonical source and occurrence timing", () => {
  const item = governorOpportunityToFeedItem(
    {
      occurrenceId: "proposal:vote:opened",
      proposalId: "proposal",
      proposalTitle: "A proposal requiring a chamber decision",
      chamberId: "media",
      chamberTitle: "Media and Communications",
      proposalStage: "vote",
      stage: "vote",
      state: "available",
      accountable: false,
      canBecomeAccountable: true,
      participated: false,
      openedAt: "2026-08-25T00:00:00.000Z",
      accountableAt: "2026-08-26T00:00:00.000Z",
      closedAt: null,
      exclusionReason: null,
    },
    targets,
  );

  expect(item.meta).toBe("Media and Communications");
  expect(item.href).toBe("/app/proposals/proposal/chamber");
  expect(item.summaryPill).toBe("Exposure building");
  expect(item.summary).toContain(
    `Exposure is due at ${formatDateTime("2026-08-26T00:00:00.000Z")}`,
  );
});

test("a late-era opportunity stays actionable without promising qualification credit", () => {
  const state = getGovernorOpportunityStateCopy({
    occurrenceId: "proposal:pool:late",
    proposalId: "proposal",
    proposalTitle: "Late-era proposal",
    chamberId: "general",
    chamberTitle: "General",
    proposalStage: "pool",
    stage: "pool",
    state: "available",
    accountable: false,
    canBecomeAccountable: false,
    participated: false,
    openedAt: "2026-08-28T12:00:00.000Z",
    accountableAt: "2026-08-29T12:00:00.000Z",
    closedAt: null,
    exclusionReason: null,
  });

  expect(state.label).toBe("Available, not counted");
  expect(state.detail).toContain("not enough actionable time");
});

const openPool = {
  occurrenceId: "policy:pool:opened",
  proposalId: "policy",
  proposalTitle: "Policy",
  chamberId: "general",
  chamberTitle: "General",
  proposalStage: "pool",
  stage: "pool",
  state: "available",
  accountable: true,
  canBecomeAccountable: true,
  participated: false,
  openedAt: "2026-08-25T00:00:00.000Z",
  accountableAt: "2026-08-26T00:00:00.000Z",
  closedAt: null,
  exclusionReason: null,
} as const;

const target = { raw: 2, accountable: 2, completed: 1, required: 1 };
const targets = {
  onEraRoster: true,
  pool: target,
  chamber: { ...target, completed: 0 },
};

function opportunityPages() {
  const current = {
    ...targets,
    exposureSeconds: 86_400,
    activeGovernorReason: "not_evaluated_yet" as const,
    snapshotId: "initial",
    items: [openPool],
    page: { offset: 0, limit: 1, total: 2, stage: null, state: null },
  };
  const fresh = {
    ...current,
    items: [
      {
        ...openPool,
        occurrenceId: "policy:vote:opened",
        stage: "vote" as const,
      },
    ],
    page: { ...current.page, offset: 1 },
  };
  return { current, fresh };
}

test("opportunity pages can only advance an unchanged ledger without overlap", () => {
  const { current, fresh } = opportunityPages();
  expect(canAppendGovernorOpportunities(current, fresh)).toBe(true);
  for (const change of [
    { snapshotId: "changed" },
    { items: current.items },
    { items: [] },
    { page: { ...fresh.page, state: "available" as const } },
    { page: { ...fresh.page, stage: "pool" as const } },
    { page: { ...fresh.page, offset: 2 } },
    { page: { ...fresh.page, total: 3 } },
  ]) {
    expect(
      canAppendGovernorOpportunities(current, { ...fresh, ...change }),
    ).toBe(false);
  }
});

test("opportunity page merging preserves order and removes retry duplicates", () => {
  const { current, fresh } = opportunityPages();
  const merged = mergeGovernorOpportunityPages(current, {
    ...fresh,
    items: [...current.items, ...fresh.items],
  });
  expect(merged.items).toEqual([...current.items, ...fresh.items]);
  expect(merged.page.offset).toBe(1);
});

test("a satisfied category remains optional while the other can still need votes", () => {
  expect(getGovernorOpportunityStateCopy(openPool, targets).label).toBe(
    "Optional vote",
  );
  expect(isOutstandingGovernorOpportunity(openPool, targets)).toBe(false);
  const skipped = { ...openPool, state: "missed" as const };
  expect(getGovernorOpportunityStateCopy(skipped, targets).tone).toBe(
    "neutral",
  );
  const chamber = {
    ...openPool,
    stage: "vote" as const,
    proposalStage: "vote" as const,
  };
  expect(isOutstandingGovernorOpportunity(chamber, targets)).toBe(true);
  expect(getGovernorOpportunityStateCopy(chamber, targets).label).toBe(
    "Counts toward target",
  );
  expect(
    isOutstandingGovernorOpportunity(chamber, {
      ...targets,
      onEraRoster: false,
    }),
  ).toBe(false);
  const closed = { ...chamber, votingClosed: true };
  expect(getGovernorOpportunityStateCopy(closed, targets).label).toBe(
    "Voting closed",
  );
  expect(isOutstandingGovernorOpportunity(closed, targets)).toBe(false);
});

test("pending exposure matters when it could raise the category target", () => {
  const pending = { ...openPool, accountable: false };
  const fourth = { ...targets, pool: { ...target, raw: 4, accountable: 3 } };
  expect(isOutstandingGovernorOpportunity(pending, targets)).toBe(false);
  expect(isOutstandingGovernorOpportunity(pending, fourth)).toBe(true);
  expect(getGovernorOpportunityStateCopy(pending, fourth).label).toBe(
    "Exposure building",
  );
  expect(
    isOutstandingGovernorOpportunity(
      { ...pending, canBecomeAccountable: false },
      fourth,
    ),
  ).toBe(false);
  expect(
    isOutstandingGovernorOpportunity(
      { ...pending, participated: true },
      fourth,
    ),
  ).toBe(false);
});

test("a withdrawn stage acknowledges a ballot without claiming qualifying credit", () => {
  const withdrawn = {
    ...openPool,
    accountable: false,
    participated: true,
    state: "closed_unaccountable" as const,
    closedAt: "2026-08-25T05:10:00.000Z",
    canBecomeAccountable: false,
  };
  const result = getGovernorOpportunityStateCopy(withdrawn, targets);
  expect(result.label).toBe("Closed before exposure");
  expect(result.detail).toContain("ballot was recorded");
  expect(result.detail).toContain("neither a requirement nor credit");
});

test("pending first votes on older stages cover a shortfall without raising the target", () => {
  const category = {
    raw: 3,
    accountable: 3,
    completed: 0,
    required: 1,
    pending: 0,
    pendingEarlier: 1,
  };
  expect(forecastGovernorTarget(category)).toMatchObject({
    pending: 0,
    recorded: 1,
    required: 1,
    remaining: 0,
  });
  expect(
    getGovernorOpportunityStateCopy({
      ...openPool,
      openingEra: 8,
      participated: true,
      state: "completed",
      accountable: false,
      carriedCredit: true,
    }),
  ).toMatchObject({
    label: "Credited this era",
    detail: expect.stringContaining("era 8"),
  });
});

test("an earlier opening can cover either target without becoming another requirement", () => {
  const category = { ...target, raw: 3, accountable: 3 };
  for (const stage of ["pool", "vote"] as const) {
    const item = {
      ...openPool,
      openingEra: 3,
      creditOnly: true,
      accountable: false,
      stage,
      proposalStage: stage,
    };
    const met = { ...targets, pool: category, chamber: category };
    expect(isOutstandingGovernorOpportunity(item, met)).toBe(false);
    const unmet = { ...category, completed: 0 };
    const needsVote = { ...targets, pool: unmet, chamber: unmet };
    const entry = governorOpportunityToFeedItem(item, needsVote);
    expect(entry.governorNeed).toEqual({
      stage,
      currentRemaining: 1,
      remaining: 1,
    });
    expect(entry.summary).toContain("without raising the target");
    expect(entry.summary).not.toContain("Exposure is due");
    expect(entry.href).toBe(
      `/app/proposals/policy/${stage === "pool" ? "pp" : "chamber"}`,
    );
    for (const change of [
      { votingRestricted: true },
      { participated: true },
      { closedAt: item.accountableAt },
      { proposalStage: "failed" as const },
      { canBecomeAccountable: false },
    ]) {
      expect(
        isOutstandingGovernorOpportunity({ ...item, ...change }, needsVote),
      ).toBe(false);
    }
  }
});

test("only changes to the current shortfall make a forecast conditional", () => {
  const base = {
    raw: 5,
    accountable: 4,
    completed: 0,
    required: 2,
    pending: 1,
  };
  const unchanged = forecastGovernorTarget(base);
  expect(governorVoteNeed(unchanged, "Pool")).toEqual({
    needed: "2 Pool votes needed",
  });
  for (const votes of [
    { pendingCompleted: 1 },
    { pendingEarlier: 1, pending: 0 },
  ]) {
    const pool = { ...base, ...votes };
    const forecast = forecastGovernorTarget(pool);
    expect(forecast).toMatchObject({ currentRemaining: 2, remaining: 1 });
    expect(governorVoteNeed(forecast)).toEqual({
      needed: "2 more votes needed now",
      condition: "1 if pending votes count",
    });
    expect(
      governorOpportunityToFeedItem(openPool, { ...targets, pool })
        .governorNeed,
    ).toEqual({
      stage: "pool",
      currentRemaining: 2,
      remaining: 1,
    });
  }
  expect(
    governorVoteNeed(forecastGovernorTarget({ ...base, raw: 7, pending: 3 })),
  ).toEqual({
    needed: "2 more votes needed now",
    condition: "3 if pending stages count",
  });
});

test("pending stages forecast combined exposure across the entire category", () => {
  const pending = { ...openPool, accountable: false };
  const pool = { ...target, raw: 4, pending: 2, pendingCompleted: 0 };
  const forecast = forecastGovernorTarget(pool);
  expect(forecast).toMatchObject({ required: 2, remaining: 1 });
  expect(
    governorOpportunityToFeedItem(pending, { ...targets, pool }).governorNeed,
  ).toEqual({ stage: "pool", remaining: 1, currentRemaining: 0 });
  expect(
    governorOpportunityToFeedItem(openPool, { ...targets, pool }).governorNeed,
  ).toEqual({ stage: "pool", remaining: 1, currentRemaining: 0 });
  expect(isOutstandingGovernorOpportunity(pending, { ...targets, pool })).toBe(
    true,
  );
  expect(
    getGovernorOpportunityStateCopy(pending, { ...targets, pool }).label,
  ).toBe("Exposure building");
  const voted = { ...pool, pendingCompleted: 1 };
  expect(forecastGovernorTarget(voted).remaining).toBe(0);
  expect(
    isOutstandingGovernorOpportunity(pending, { ...targets, pool: voted }),
  ).toBe(false);
  expect(
    getGovernorOpportunityStateCopy(pending, { ...targets, pool: voted }).label,
  ).toBe("Optional vote");
  expect(governingStatusForCategories([pool], true)?.label).toBe(
    "On track to retain",
  );
});

test("an earlier ballot is an optional backup when pending votes cover the forecast", () => {
  const early = { ...openPool, accountable: false };
  const late = { ...early, accountableAt: "2026-08-26T06:00:00.000Z" };
  const risk = {
    ...targets,
    pool: {
      raw: 3,
      accountable: 0,
      required: 0,
      completed: 0,
      pending: 3,
      pendingCompleted: 1,
      lastPendingShortfallAt: early.accountableAt,
    },
  };
  expect(isOutstandingGovernorOpportunity(early, risk)).toBe(false);
  expect(governorOpportunityToFeedItem(early, risk)).toMatchObject({
    actionable: false,
    summaryPill: "Optional backup",
    summary: expect.stringContaining("cover the projected target"),
  });
  expect(governorOpportunityToFeedItem(late, risk).summaryPill).toBe(
    "Optional vote",
  );
  expect(isOutstandingGovernorOpportunity(late, risk)).toBe(false);
  expect(
    isOutstandingGovernorOpportunity(early, { ...risk, bootstrapExempt: true }),
  ).toBe(false);
  expect(
    isOutstandingGovernorOpportunity(
      { ...early, votingRestricted: true },
      risk,
    ),
  ).toBe(false);
  expect(
    isOutstandingGovernorOpportunity({ ...early, awaitingTally: true }, risk),
  ).toBe(false);
});

test("a pending ballot can cover an existing shortfall without prematurely changing current progress", () => {
  const pool = {
    raw: 3,
    accountable: 2,
    required: 1,
    completed: 0,
    pending: 1,
    pendingCompleted: 1,
  };
  expect(governingStatusForCategories([pool], false)?.label).toBe(
    "Missing qualification",
  );
  expect(forecastGovernorTarget(pool).remaining).toBe(0);
  expect(
    governorOpportunityToFeedItem(openPool, { ...targets, pool }),
  ).toMatchObject({
    actionable: false,
    summaryPill: "Optional backup",
  });
});

test("current restrictions and pending tallies suppress prompts without treating a ballot as missed", () => {
  const item = {
    ...openPool,
    exclusionReason: "court_voting_restriction" as const,
  };
  const restricted = { ...item, votingRestricted: true };
  const needsPool = { ...targets, pool: targets.chamber };
  expect(isOutstandingGovernorOpportunity(restricted, needsPool)).toBe(false);
  expect(getGovernorOpportunityStateCopy(restricted).label).toBe(
    "Voting restricted",
  );
  expect(isOutstandingGovernorOpportunity(item, needsPool)).toBe(true);
  const paused = { ...item, awaitingTally: true };
  expect(isOutstandingGovernorOpportunity(paused, needsPool)).toBe(false);
  expect(
    getGovernorOpportunityStateCopy({ ...paused, state: "missed" }).label,
  ).toBe("Awaiting tally");
  const early = {
    ...openPool,
    stage: "vote" as const,
    votingClosed: true,
    participated: true,
    accountable: false,
  };
  expect(getGovernorOpportunityStateCopy(early).detail).toContain(
    "ballot was recorded",
  );
  expect(isOutstandingGovernorOpportunity(early)).toBe(false);
});
