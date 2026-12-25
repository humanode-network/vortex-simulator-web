import { expect, test, type Page } from "@playwright/test";

const address = "hmrGovernorOpportunityViewer1111111111111111111111111111";

const opportunities = [
  {
    occurrenceId: "long-policy:pool:2026-08-01",
    proposalId: "long-policy",
    proposalTitle:
      "A deliberately long proposal title that verifies governing opportunity cards wrap without hiding civic context",
    chamberId: "general",
    chamberTitle: "General",
    proposalStage: "pool",
    stage: "pool",
    state: "available",
    accountable: true,
    canBecomeAccountable: true,
    participated: false,
    openedAt: "2026-08-01T00:00:00.000Z",
    accountableAt: "2026-08-02T00:00:00.000Z",
    closedAt: null,
    exclusionReason: null,
  },
  {
    occurrenceId: "completed-policy:vote:2026-08-03",
    proposalId: "completed-policy",
    proposalTitle: "Completed chamber decision",
    chamberId: "media",
    chamberTitle: "Media and Communications",
    proposalStage: "failed",
    stage: "vote",
    state: "completed",
    accountable: true,
    canBecomeAccountable: true,
    participated: true,
    openedAt: "2026-08-03T00:00:00.000Z",
    accountableAt: "2026-08-04T00:00:00.000Z",
    closedAt: "2026-08-05T00:00:00.000Z",
    exclusionReason: null,
  },
  {
    occurrenceId: "fast-policy:pool:2026-08-06",
    proposalId: "fast-policy",
    proposalTitle: "Fast-closing proposal pool",
    chamberId: "general",
    chamberTitle: "General",
    proposalStage: "failed",
    stage: "pool",
    state: "closed_unaccountable",
    accountable: false,
    canBecomeAccountable: false,
    participated: true,
    openedAt: "2026-08-06T00:00:00.000Z",
    accountableAt: "2026-08-07T00:00:00.000Z",
    closedAt: "2026-08-06T02:00:00.000Z",
    exclusionReason: null,
  },
  {
    occurrenceId: "formation-policy:vote:2026-08-07",
    proposalId: "formation-policy",
    proposalTitle: "Formation milestone owned by this team",
    chamberId: "general",
    chamberTitle: "General",
    proposalStage: "vote",
    stage: "vote",
    state: "excluded",
    accountable: false,
    canBecomeAccountable: false,
    participated: false,
    openedAt: "2026-08-07T00:00:00.000Z",
    accountableAt: "2026-08-08T00:00:00.000Z",
    closedAt: null,
    exclusionReason: "formation_team_member",
  },
  {
    occurrenceId: "another-policy:vote:2026-08-08",
    proposalId: "another-policy",
    proposalTitle: "Optional chamber decision",
    chamberId: "general",
    chamberTitle: "General",
    proposalStage: "vote",
    stage: "vote",
    state: "available",
    accountable: true,
    canBecomeAccountable: true,
    participated: false,
    openedAt: "2026-08-08T00:00:00.000Z",
    accountableAt: "2026-08-09T00:00:00.000Z",
    closedAt: null,
    exclusionReason: null,
  },
] as const;

function governanceResponse(url: URL, onEraRoster: boolean) {
  const stage = url.searchParams.get("opportunityStage");
  const state = url.searchParams.get("opportunityState");
  const filtered = opportunities.filter(
    (item) =>
      (!stage || item.stage === stage) && (!state || item.state === state),
  );
  return {
    eraActivity: {
      era: "4",
      required: 2,
      completed: 1,
      actions: [
        { label: "Pool votes", done: 0, required: 1 },
        { label: "Chamber votes", done: 1, required: 1 },
      ],
      timeLeft: "9d:00h:00m",
    },
    myChamberIds: [],
    delegation: { chambers: [] },
    legitimacy: {
      percent: 100,
      objecting: false,
      objectingHumanNodes: 0,
      eligibleHumanNodes: 5,
      referendumTriggered: false,
      triggerThresholdPercent: 33.3,
    },
    tier: {
      tier: "Ecclesiast",
      nextTier: "Legate",
      metrics: {
        governorEras: 4,
        activeEras: 2,
        acceptedProposals: 2,
        formationParticipation: 1,
      },
      requirements: {
        governorEras: 3,
        activeEras: 2,
        acceptedProposals: 2,
        formationParticipation: 1,
      },
    },
    opportunityAccounting: {
      exposureSeconds: 86_400,
      onEraRoster,
      activeGovernorReason: onEraRoster
        ? "qualified_previous_era"
        : "not_evaluated_yet",
      pool: { raw: 2, accountable: 1, completed: 0, required: 1 },
      chamber: { raw: 2, accountable: 2, completed: 1, required: 1 },
      items: filtered,
      page: {
        offset: 0,
        limit: 20,
        total: filtered.length,
        stage: stage === "pool" || stage === "vote" ? stage : null,
        state: state || null,
      },
    },
    rollup: onEraRoster
      ? {
          era: 3,
          rolledAt: "2026-08-01T00:00:00.000Z",
          status: "Stable",
          requiredTotal: 2,
          completedTotal: 2,
          isActiveNextEra: true,
          activeGovernorsNextEra: 4,
        }
      : undefined,
  };
}

async function installFixtures(
  page: Page,
  onEraRoster = true,
  liveClockAt?: Date,
) {
  if (liveClockAt) await page.clock.install({ time: liveClockAt });
  else await page.clock.setFixedTime(new Date("2026-09-10T00:00:00.000Z"));
  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === "/api/me") {
      await route.fulfill({
        json: {
          authenticated: true,
          address,
          gate: { eligible: true, expiresAt: "2026-09-01T00:00:00.000Z" },
        },
      });
      return;
    }
    if (url.pathname === "/api/my-governance") {
      await route.fulfill({ json: governanceResponse(url, onEraRoster) });
      return;
    }
    if (url.pathname === "/api/feed") {
      await route.fulfill({
        json: {
          items: [
            {
              id: "generic-unverified-pool-card",
              title: "A proposal this viewer cannot vote on",
              meta: "General",
              stage: "pool",
              summaryPill: "Proposal Pool",
              summary:
                "Generic stage activity must not imply personal eligibility.",
              actionable: true,
              href: "/app/proposals/ineligible/pp",
              timestamp: "2026-08-24T00:00:00.000Z",
            },
          ],
        },
      });
      return;
    }
    if (url.pathname === "/api/chambers") {
      await route.fulfill({ json: { items: [] } });
      return;
    }
    if (url.pathname === "/api/clock") {
      await route.fulfill({
        json: {
          currentEra: 4,
          updatedAt: "2026-08-20T00:00:00.000Z",
          eraSeconds: 2_592_000,
          nextEraAt: "2026-09-19T00:00:00.000Z",
          activeGovernors: 4,
        },
      });
      return;
    }
    if (url.pathname === "/api/cm/me") {
      await route.fulfill({
        json: {
          address,
          totals: { lcm: 0, mcm: 0, acm: 0 },
          chambers: [],
          history: [],
        },
      });
      return;
    }
    if (url.pathname === `/api/humans/${address}`) {
      await route.fulfill({
        json: {
          id: address,
          name: "Phase 94 Governor",
          humanNodeActive: true,
          governor: true,
          governorActive: onEraRoster,
          activeGovernorReason: onEraRoster
            ? "qualified_previous_era"
            : "not_evaluated_yet",
          heroStats: [],
          quickDetails: [],
          proofSections: {},
          governanceActions: [],
          delegation: { chambers: [] },
          delegationEligibleChambers: [],
          projects: [],
          activity: [],
          history: [],
        },
      });
      return;
    }
    await route.fulfill({ json: { items: [] } });
  });
}

test("Governor opportunity accounting is explainable and server-filtered", async ({
  page,
}) => {
  await installFixtures(page);
  await page.goto("/app/my-governance");
  await expect(
    page.getByText("Pool votes this era", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Era 3 result", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Active Governor this era", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Losing status", { exact: true })).toBeVisible();
  await expect(page.getByText("9d:00h:00m", { exact: true })).toBeVisible();
  await expect(
    page.locator('time[datetime="2026-09-19T00:00:00.000Z"]'),
  ).toBeVisible();
  await expect(
    page.getByText("1 more vote needed", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Target met", { exact: true })).toBeVisible();
  await page.getByText("Review opportunity history", { exact: true }).click();
  await expect(
    page.getByText(opportunities[0].proposalTitle, { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Counts toward target", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Optional vote", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Your ballot was recorded.", { exact: false }),
  ).toBeVisible();
  await expect(page.getByText("Exposure reached", { exact: true })).toHaveCount(
    3,
  );
  await expect(
    page
      .locator(".glassy-status-chip")
      .filter({ hasText: "Closed before exposure" }),
  ).toBeVisible();
  await page
    .getByLabel("Filter governing opportunities by stage")
    .selectOption("vote");
  await expect(
    page.getByText("Completed chamber decision", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Fast-closing proposal pool", { exact: true }),
  ).toHaveCount(0);
});

test("a failed refresh preserves the ledger and a later success clears the warning", async ({
  page,
}) => {
  await installFixtures(page, true, new Date("2026-09-10T00:00:00Z"));
  let state: "ok" | "unavailable" | "fallback" = "ok";
  await page.route(/\/api\/my-governance(\?.*)?$/, (route) => {
    const data = governanceResponse(new URL(route.request().url()), true);
    if (state === "unavailable")
      return route.fulfill({
        status: 503,
        json: {
          error: { message: "Governor progress is temporarily unavailable" },
        },
      });
    if (state === "fallback")
      return route.fulfill({
        json: {
          ...data,
          eraActivity: {
            era: "Era 0",
            actions: [],
            required: 0,
            completed: 0,
            timeLeft: "—",
          },
          opportunityAccounting: undefined,
          rollup: undefined,
        },
      });
    return route.fulfill({ json: data });
  });
  await page.goto("/app/my-governance");
  const result = page.getByText("Era 3 result");
  const warning = page.getByText(/Could not refresh My Governance/);
  await expect(result).toBeVisible();
  for (const failure of ["unavailable", "fallback"] as const) {
    state = failure;
    await page.clock.fastForward(61_000);
    await expect(warning).toBeVisible();
    await expect(result).toBeVisible();
    await expect(page.getByText("Review opportunity history")).toBeVisible();
    state = "ok";
    await page.clock.fastForward(61_000);
    await expect(warning).toHaveCount(0);
  }
});

test("era 0 protects Active status and explains the exemption after rollover", async ({
  page,
}) => {
  await installFixtures(page, true, new Date("2026-09-10T00:00:00Z"));
  let era = 0;
  await page.route("**/api/clock", (route) =>
    route.fulfill({
      json: { currentEra: era, nextEraAt: "2026-09-19T00:00:00.000Z" },
    }),
  );
  await page.route(/\/api\/my-governance(\?.*)?$/, (route) => {
    const data = governanceResponse(new URL(route.request().url()), true);
    return route.fulfill({
      json: {
        ...data,
        eraActivity: { ...data.eraActivity, era: String(era) },
        opportunityAccounting: {
          ...data.opportunityAccounting,
          bootstrapExempt: era === 0,
          activeGovernorReason:
            era === 0 ? "not_evaluated_yet" : "bootstrap_exemption",
        },
        rollup:
          era === 0 ? undefined : { ...data.rollup, era: 0, completedTotal: 1 },
      },
    });
  });
  await page.goto("/app/my-governance");
  await expect(
    page.getByText("Bootstrap exemption", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Losing status", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Optional during era 0")).toHaveCount(2);
  await expect(page.getByText("Projected status next era")).toHaveCount(0);
  await expect(page.locator("#sidebar-urgent-count")).toHaveCount(0);
  era = 1;
  await page.clock.fastForward(61_000);
  await expect(page.getByText("Era 0 result")).toBeVisible();
  await expect(
    page.getByText("Active Governor this era", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Bootstrap exemption", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/You met both the Pool/)).toHaveCount(0);
  await expect(page.locator("#sidebar-urgent-count")).toHaveCount(1);
});

test("a Governor outside the opening roster can vote without an assessment", async ({
  page,
}) => {
  await installFixtures(page, false);
  await page.goto("/app/my-governance");
  await expect(page.getByText("No assessment", { exact: true })).toBeVisible();
  await expect(page.getByText("Projected status next era")).toHaveCount(0);
  await expect(
    page.getByText("1 more vote needed", { exact: true }),
  ).toHaveCount(0);
  await page.getByText("Review opportunity history", { exact: true }).click();
  await expect(page.getByText("Optional vote", { exact: true })).toHaveCount(2);
  await expect(page.getByText("Exposure reached", { exact: true })).toHaveCount(
    0,
  );
  await expect(
    page.getByText("Counts toward target", { exact: true }),
  ).toHaveCount(0);
});

test("the dashboard refreshes its result and cutoff at rollover and clears personal results on logout", async ({
  page,
}) => {
  await installFixtures(page, true, new Date("2026-09-18T23:59:30Z"));
  let era = 4;
  const deadlines = [
    "2026-09-19T00:00:00.000Z",
    "2026-10-19T00:00:00.000Z",
    "2026-11-18T00:00:00.000Z",
  ];
  await page.route("**/api/clock", (route) =>
    route.fulfill({ json: { currentEra: era, nextEraAt: deadlines[era - 4] } }),
  );
  await page.route(/\/api\/my-governance(\?.*)?$/, (route) => {
    const data = governanceResponse(new URL(route.request().url()), true);
    return route.fulfill({
      json: {
        ...data,
        eraActivity: { ...data.eraActivity, era: String(era) },
        rollup: {
          ...data.rollup,
          era: era - 1,
          isActiveNextEra: era === 4,
          status: era === 4 ? "Stable" : "Losing status",
        },
        opportunityAccounting: {
          ...data.opportunityAccounting,
          activeGovernorReason:
            era === 4 ? "qualified_previous_era" : "missed_pool_requirement",
        },
      },
    });
  });
  await page.goto("/app/my-governance");
  await expect(
    page.getByText("Active Governor this era", { exact: true }),
  ).toBeVisible();
  era = 5;
  await page.clock.fastForward(31000);
  await expect(
    page.getByText("Inactive Governor this era", { exact: true }),
  ).toBeVisible();
  await expect(page.locator("main time")).toHaveAttribute(
    "datetime",
    deadlines[1],
  );
  await page.getByText("Review opportunity history").click();
  era = 6;
  await page
    .getByLabel("Filter governing opportunities by stage")
    .selectOption("pool");
  await expect(page.getByText("Era 5 result")).toBeVisible();
  await expect(
    page.getByText("Missing qualification", { exact: true }),
  ).toBeVisible();
  const progress = page.getByRole("link", {
    name: "Missing qualification. Open in Vortexopedia.",
  });
  await progress.hover();
  await expect(
    page
      .locator(".hint-card")
      .getByText("Missing qualification", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/Losing status/)).toHaveCount(0);
  await page.mouse.move(0, 0);
  await expect(page.locator("main time")).toHaveAttribute(
    "datetime",
    deadlines[2],
  );
  await page.route("**/api/me", (route) =>
    route.fulfill({ json: { authenticated: false } }),
  );
  await page.clock.fastForward(61000);
  await expect(
    page.getByText("Connect your wallet to view your governance progress."),
  ).toBeVisible();
  await expect(
    page.getByText("Inactive Governor this era", { exact: true }),
  ).toHaveCount(0);
  await expect(page.getByText("Review opportunity history")).toHaveCount(0);
});

test("a ledger read from another wallet refreshes the session before displaying its results", async ({
  page,
}) => {
  await installFixtures(page);
  let wallet = address;
  await page.route("**/api/me", (route) =>
    route.fulfill({
      json: { authenticated: true, address: wallet, gate: { eligible: true } },
    }),
  );
  await page.route("**/api/cm/me", (route) =>
    route.fulfill({
      json: {
        address: wallet,
        totals: { lcm: 0, mcm: 0, acm: 0 },
        chambers: [],
        history: [],
      },
    }),
  );
  await page.route(/\/api\/my-governance(\?.*)?$/, (route) => {
    const data = governanceResponse(new URL(route.request().url()), true);
    return route.fulfill({
      json: {
        ...data,
        viewerAddress: wallet,
        rollup: { ...data.rollup, isActiveNextEra: wallet === address },
      },
    });
  });
  await page.goto("/app/my-governance");
  await expect(
    page.getByText("Active Governor this era", { exact: true }),
  ).toBeVisible();
  await page.getByText("Review opportunity history").click();
  wallet = "hmrSecondWallet22222222222222222222222222222222222222222";
  // No focus event. The session cookie changed between requests.
  await page
    .getByLabel("Filter governing opportunities by stage")
    .selectOption("pool");
  await expect(
    page.getByText("Inactive Governor this era", { exact: true }),
  ).toBeVisible();
  await expect(page.locator(".sidebar__accountTrigger")).toHaveAttribute(
    "aria-label",
    /222222$/,
  );
  await expect(
    page.getByLabel("Filter governing opportunities by stage"),
  ).toHaveValue("all");
  wallet = address;
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(
    page.getByText("Active Governor this era", { exact: true }),
  ).toBeVisible();
  await expect(page.locator(".sidebar__accountTrigger")).toHaveAttribute(
    "aria-label",
    /111111$/,
  );
});

test("a shifted ledger page recovers without skipping a new row or repeating the last row", async ({
  page,
}) => {
  await installFixtures(page);
  let first = 1;
  let era = 4;
  await page.route("**/api/clock", (route) =>
    route.fulfill({
      json: {
        currentEra: era,
        nextEraAt:
          era === 4 ? "2026-09-19T00:00:00.000Z" : "2026-10-19T00:00:00.000Z",
      },
    }),
  );
  await page.route(/\/api\/my-governance(\?.*)?$/, (route) => {
    const url = new URL(route.request().url());
    const data = governanceResponse(url, true);
    const offset = Number(url.searchParams.get("opportunityOffset") ?? 0);
    const limit = Number(url.searchParams.get("opportunityLimit") ?? 20);
    const rows = Array.from({ length: era === 4 ? 22 - first : 0 }, (_, i) => ({
      ...opportunities[0],
      proposalTitle: `Policy ${i + first}`,
      proposalId: `p${i + first}`,
      occurrenceId: `p${i + first}:pool`,
    }));
    return route.fulfill({
      json: {
        ...data,
        eraActivity: { ...data.eraActivity, era: String(era) },
        opportunityAccounting: {
          ...data.opportunityAccounting,
          items: rows.slice(offset, offset + limit),
          page: {
            ...data.opportunityAccounting.page,
            offset,
            limit,
            total: rows.length,
          },
        },
      },
    });
  });
  await page.goto("/app/my-governance");
  await page.getByText("Review opportunity history").click();
  await expect(page.getByText("Showing 20 of 21")).toBeVisible();
  first = 0;
  await page.getByRole("button", { name: "Load more" }).click();
  await expect(page.getByText("Showing 22 of 22")).toBeVisible();
  await expect(page.getByText("Policy 0", { exact: true })).toBeVisible();
  await expect(page.getByText("Policy 21", { exact: true })).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Load more" })).toHaveCount(0);
  await page
    .getByLabel("Filter governing opportunities by stage")
    .selectOption("pool");
  await expect(page.getByText("Showing 20 of 22")).toBeVisible();
  era = 5;
  await page.getByRole("button", { name: "Load more" }).click();
  await expect(page.getByText("Showing 0 of 0")).toBeVisible();
  await expect(page.getByText("Policy 0", { exact: true })).toHaveCount(0);
  await expect(
    page.getByLabel("Filter governing opportunities by stage"),
  ).toHaveValue("pool");
});

test("loading another ledger page reconciles an earlier ballot recorded in another tab", async ({
  page,
}) => {
  await installFixtures(page);
  let voted = false;
  await page.route(/\/api\/my-governance(\?.*)?$/, (route) => {
    const url = new URL(route.request().url());
    const data = governanceResponse(url, true);
    const offset = Number(url.searchParams.get("opportunityOffset") ?? 0);
    const limit = Number(url.searchParams.get("opportunityLimit") ?? 20);
    const rows = Array.from({ length: 21 }, (_, i) => {
      const participated = i >= 15 || (i === 0 && voted);
      return {
        ...opportunities[0],
        proposalTitle: `Pool ${i}`,
        proposalId: `p${i}`,
        occurrenceId: `p${i}:pool`,
        participated,
        state: participated ? "completed" : "available",
      };
    });
    return route.fulfill({
      json: {
        ...data,
        opportunityAccounting: {
          ...data.opportunityAccounting,
          snapshotId: voted ? "after-vote" : "before-vote",
          pool: {
            raw: 21,
            accountable: 21,
            required: 7,
            completed: voted ? 7 : 6,
          },
          items: rows.slice(offset, offset + limit),
          page: {
            ...data.opportunityAccounting.page,
            offset,
            limit,
            total: rows.length,
          },
        },
      },
    });
  });
  await page.goto("/app/my-governance");
  await page.getByText("Review opportunity history").click();
  await expect(page.getByText("Showing 20 of 21")).toBeVisible();
  await expect(page.getByText("6 / 7", { exact: true })).toBeVisible();
  voted = true;
  await page.getByRole("button", { name: "Load more" }).click();
  await expect(page.getByText("Showing 21 of 21")).toBeVisible();
  await expect(page.getByText("7 / 7", { exact: true })).toBeVisible();
  await expect(
    page.locator(".glassy-status-chip").filter({ hasText: "Completed" }),
  ).toHaveCount(7);
});

test("an empty era and two pending Pools have different projections before any vote is required", async ({
  page,
}) => {
  await installFixtures(page);
  let pending = 0;
  await page.route(/\/api\/my-governance(\?.*)?$/, (route) => {
    const data = governanceResponse(new URL(route.request().url()), true);
    const empty = {
      raw: 0,
      accountable: 0,
      required: 0,
      completed: 0,
      pending: 0,
      pendingCompleted: 0,
    };
    const items = Array.from({ length: pending }, (_, index) => ({
      ...opportunities[0],
      proposalId: `p${index}`,
      occurrenceId: `p${index}:pool`,
      proposalTitle: `Open Pool ${index}`,
      standingVote: index === 1,
      accountable: false,
      accountableAt: index
        ? "2026-08-02T00:00:00.537Z"
        : "2026-08-02T00:00:00.305Z",
    }));
    return route.fulfill({
      json: {
        ...data,
        eraActivity: {
          ...data.eraActivity,
          completed: 0,
          required: 0,
          actions: [],
        },
        opportunityAccounting: {
          ...data.opportunityAccounting,
          snapshotId: `pools-${pending}`,
          pool: { ...empty, raw: pending, pending },
          chamber: empty,
          items,
          page: { ...data.opportunityAccounting.page, total: pending },
        },
      },
    });
  });
  await page.goto("/app/my-governance");
  const projection = page.getByRole("region", {
    name: "Projected status next era",
  });
  const status = page.getByText("No requirements yet", { exact: true });
  await expect(status).toBeVisible();
  await expect(projection.getByText("Active", { exact: true })).toBeVisible();
  await expect(
    projection.getByText("No additional votes needed"),
  ).toBeVisible();
  await expect(page.locator("#sidebar-urgent-count")).toHaveCount(0);
  pending = 2;
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(projection.getByText("Inactive", { exact: true })).toBeVisible();
  await expect(status).toBeVisible();
  await expect(page.getByText("0 / 0", { exact: true })).toHaveCount(2);
  await expect(
    page.getByText(/If all count, you’ll need 1 more vote to reach 1/),
  ).toBeVisible();
  await expect(page.locator("#sidebar-urgent-count")).toHaveText(
    "1 urgent feed item available",
  );
  await page.getByText("Review opportunity history", { exact: true }).click();
  await expect(
    page.getByText("Earlier vote on file", { exact: true }),
  ).toBeVisible();
  await page.goto("/app/feed");
  const group = page.getByRole("region", {
    name: "1 Pool vote needed if pending stages count",
  });
  await expect(
    group.getByText("2 options shown. Choose any one."),
  ).toBeVisible();
  await expect(group.getByText("Open Pool 0", { exact: true })).toBeVisible();
  await expect(group.getByText("Open Pool 1", { exact: true })).toBeVisible();
  await expect(
    group.getByText(/Keep or change it to record participation/),
  ).toBeVisible();
});

test("two pending Pools surface one potential shortfall without changing current progress", async ({
  page,
}) => {
  await installFixtures(page);
  let recorded = 0;
  await page.route(/\/api\/my-governance(\?.*)?$/, (route) => {
    const data = governanceResponse(new URL(route.request().url()), true);
    return route.fulfill({
      json: {
        ...data,
        opportunityAccounting: {
          ...data.opportunityAccounting,
          pool: {
            raw: 4,
            accountable: 2,
            completed: 1,
            required: 1,
            pending: 2,
            pendingCompleted: recorded,
          },
          items: [0, 1].map((i) => ({
            ...opportunities[0],
            accountable: false,
            participated: i < recorded,
            proposalTitle: `Pending ${i}`,
            proposalId: `p${i}`,
            occurrenceId: `p${i}:pool`,
          })),
          page: { ...data.opportunityAccounting.page, total: 2 },
        },
      },
    });
  });
  await page.goto("/app/my-governance");
  await expect(
    page.getByText(/If all count, you’ll need 1 more vote to reach 2/),
  ).toBeVisible();
  await expect(
    page.getByText("On track to retain", { exact: true }),
  ).toBeVisible();
  const projection = page.getByRole("region", {
    name: "Projected status next era",
  });
  await expect(projection.getByText("Inactive", { exact: true })).toBeVisible();
  await expect(
    projection.getByText("Still needed · 1 Pool · 0 Chamber"),
  ).toBeVisible();
  await expect(page.locator("#sidebar-urgent-count")).toHaveText(
    "1 urgent feed item available",
  );
  recorded = 1;
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(
    page.getByText(/If all count, your recorded votes cover the target/),
  ).toBeVisible();
  await expect(projection.getByText("Active", { exact: true })).toBeVisible();
  await expect(
    projection.getByText("No additional votes needed"),
  ).toBeVisible();
  await expect(page.locator("#sidebar-urgent-count")).toHaveCount(0);
});

test("a later pending credit turns an earlier Pool into an optional backup", async ({
  page,
}) => {
  await installFixtures(page, true, new Date("2026-08-01T23:59:00Z"));
  let voted = false;
  await page.route(/\/api\/my-governance(\?.*)?$/, (route) => {
    const data = governanceResponse(new URL(route.request().url()), true);
    const early = {
      ...opportunities[0],
      proposalTitle: "Early Pool",
      accountable: false,
      participated: voted,
    };
    const later = {
      ...early,
      proposalId: "later",
      occurrenceId: "later:pool",
      proposalTitle: "Later Pool",
      participated: true,
      openedAt: "2026-08-01T06:00:00.000Z",
      accountableAt: "2026-08-02T06:00:00.000Z",
    };
    return route.fulfill({
      json: {
        ...data,
        opportunityAccounting: {
          ...data.opportunityAccounting,
          snapshotId: voted ? "covered" : "risk",
          pool: {
            raw: 2,
            accountable: 0,
            completed: 0,
            required: 0,
            pending: 2,
            pendingCompleted: voted ? 2 : 1,
            lastPendingShortfallAt: voted ? undefined : early.accountableAt,
          },
          items: [later, early],
          page: { ...data.opportunityAccounting.page, total: 2 },
        },
      },
    });
  });
  await page.goto("/app/my-governance");
  await expect(
    page.getByText(/your recorded votes cover the target of 1/),
  ).toBeVisible();
  await page.getByText("Review opportunity history", { exact: true }).click();
  await expect(
    page.getByText("Optional backup", { exact: true }),
  ).toBeVisible();
  await expect(page.locator("#sidebar-urgent-count")).toHaveCount(0);
  voted = true;
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.getByText("Optional backup", { exact: true })).toHaveCount(
    0,
  );
  await expect(page.locator("#sidebar-urgent-count")).toHaveCount(0);
});

test("Governor opportunity layout remains contained on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await installFixtures(page);
  await page.goto("/app/my-governance");
  await page.getByText("Review opportunity history", { exact: true }).click();
  await expect(
    page.getByText(opportunities[0].proposalTitle, { exact: true }),
  ).toBeVisible();
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("Urgent Feed uses the same verified opportunity projection", async ({
  page,
}) => {
  await installFixtures(page);
  await page.goto("/app/feed");

  await expect(
    page.getByText("A deliberately long proposal title", { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByText("A proposal this viewer cannot vote on"),
  ).toHaveCount(0);
  await expect(
    page.getByText("A vote here counts toward your target", { exact: false }),
  ).toBeVisible();
  await expect(page.getByText("Optional chamber decision")).toHaveCount(0);
});

async function installSecondPageFeed(
  page: Page,
  state: { restricted: boolean; unavailable: boolean },
) {
  await installFixtures(page, true, new Date("2026-09-10T00:00:00Z"));
  await page.route(/\/api\/my-governance(\?.*)?$/, (route) => {
    const url = new URL(route.request().url());
    const data = governanceResponse(url, true);
    const offset = Number(url.searchParams.get("opportunityOffset") ?? 0);
    if (offset === 50 && state.unavailable)
      return route.fulfill({
        status: 503,
        json: { error: { message: "Service unavailable" } },
      });
    const pools = Array.from({ length: 50 }, (_, i) => ({
      ...opportunities[0],
      proposalTitle: `Pool ${i}`,
      proposalId: `p${i}`,
      occurrenceId: `p${i}:pool`,
    }));
    const vote = {
      ...opportunities[4],
      proposalTitle: "Required Chamber vote",
      votingRestricted: state.restricted,
      exclusionReason: "court_voting_restriction",
    };
    return route.fulfill({
      json: {
        ...data,
        opportunityAccounting: {
          ...data.opportunityAccounting,
          snapshotId: state.restricted ? "restricted" : "open",
          pool: {
            raw: 75,
            accountable: 75,
            required: 25,
            completed: 25,
            pending: 0,
          },
          chamber: {
            raw: 1,
            accountable: 1,
            required: 1,
            completed: 0,
            pending: 0,
          },
          items: offset === 0 ? pools : [vote],
          page: {
            ...data.opportunityAccounting.page,
            offset,
            limit: 50,
            total: 51,
          },
        },
      },
    });
  });
  await page.goto("/app/feed");
}

test("Urgent Feed polls invitations even when the viewer and ledger stay unchanged", async ({
  page,
}) => {
  await installFixtures(page, false, new Date("2026-09-10T00:00:00.000Z"));
  let invited = false;
  await page.route(/\/api\/feed(\?.*)?$/, (route) => {
    const stage = new URL(route.request().url()).searchParams.get("stage");
    const items =
      invited && stage === "faction"
        ? [
            {
              id: "faction_invite_42",
              stage: "faction",
              title: "Cofounder invitation",
              meta: "Test faction",
              summaryPill: "Cofounder invitation",
              summary: "J invited you to become cofounder.",
              actionable: true,
              href: "/app/factions/example",
              timestamp: "2026-09-10T00:00:00.000Z",
            },
          ]
        : [];
    return route.fulfill({ json: { items } });
  });
  await page.goto("/app/feed");
  const empty = page.getByText("No feed activity yet.");
  const invitation = page
    .getByText("Cofounder invitation", { exact: true })
    .first();
  await expect(empty).toBeVisible();
  invited = true;
  await page.clock.fastForward(61_000);
  await expect(invitation).toBeVisible();
  await expect(page.locator("#sidebar-urgent-count")).toHaveCount(1);
  invited = false;
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(empty).toBeVisible();
  await expect(invitation).toHaveCount(0);
});

test("Urgent Feed retries a failed second page with the same snapshot", async ({
  page,
}) => {
  const state = { restricted: false, unavailable: true };
  await installSecondPageFeed(page, state);
  const warning = page.getByText(/Feed unavailable/);
  await expect(warning).toBeVisible();
  state.unavailable = false;
  await page.clock.fastForward(61_000);
  await expect(
    page.getByText("Required Chamber vote", { exact: true }),
  ).toBeVisible();
  await expect(warning).toHaveCount(0);
  await expect(page.locator("#sidebar-urgent-count")).toHaveCount(1);
});

test("Urgent Feed refreshes a restriction on page two when totals and the first page stay the same", async ({
  page,
}) => {
  const state = { restricted: true, unavailable: false };
  await installSecondPageFeed(page, state);
  const empty = page.getByText("No feed activity yet.");
  const ballot = page.getByText("Required Chamber vote", { exact: true });
  await expect(empty).toBeVisible();
  state.restricted = false;
  await page.clock.fastForward(61_000);
  await expect(ballot).toBeVisible();
  await expect(page.locator("#sidebar-urgent-count")).toHaveCount(1);
  state.restricted = true;
  await page.clock.fastForward(61_000);
  await expect(empty).toBeVisible();
  await expect(ballot).toHaveCount(0);
  await expect(page.locator("#sidebar-urgent-count")).toHaveCount(0);
});

for (const theme of ["sky", "light", "night", "fire"] as const) {
  test(`Governor opportunity surface remains legible in ${theme}`, async ({
    page,
  }, testInfo) => {
    await page.addInitScript((selectedTheme) => {
      localStorage.setItem("vortex.theme", selectedTheme);
    }, theme);
    await page.setViewportSize({ width: 1440, height: 1000 });
    await installFixtures(page);
    await page.goto("/app/my-governance");
    await page.getByText("Review opportunity history", { exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await expect(
      page.getByText(opportunities[0].proposalTitle, { exact: true }),
    ).toBeVisible();
    await page.screenshot({
      path: testInfo.outputPath(`governor-opportunities-${theme}.png`),
      fullPage: true,
    });
  });
}

test("switching Feed events retries a failed result for the same proposal", async ({
  page,
}) => {
  await installFixtures(page);
  const items = ["Vote ended", "Result posted"].map((title, index) => ({
    id: `event-${index}`,
    title,
    meta: "General",
    stage: "passed",
    summaryPill: "Passed",
    summary: "Chamber decision",
    href: "/app/proposals/same-policy/finished",
    timestamp: `2026-09-0${index + 1}T00:00:00.000Z`,
  }));
  await page.route(/\/api\/feed(\?.*)?$/, (route) =>
    route.fulfill({ json: { items } }),
  );
  const result = "/api/proposals/same-policy/finished";
  let reads = 0;
  await page.route(`**${result}`, (route) =>
    ++reads === 1
      ? route.fulfill({ status: 503, json: {} })
      : route.fulfill({
          json: {
            terminalSummary: "Voting completed",
            stageData: [],
            stats: [],
          },
        }),
  );
  await page.goto("/app/feed");
  await page.getByRole("button", { name: "All activity", exact: true }).click();
  const first = page.waitForResponse(`**${result}`);
  await page.getByText(items[0].title, { exact: true }).click();
  expect((await first).status()).toBe(503);
  await page.getByText(items[1].title, { exact: true }).click();
  await expect(
    page.getByText("Voting completed", { exact: true }),
  ).toBeVisible();
  expect(reads).toBe(2);
});

test("Urgent Feed fetches each milestone’s Chamber tally for the same proposal", async ({
  page,
}) => {
  await installFixtures(page);
  let milestone = 1;
  const openedAt = () =>
    milestone === 1 ? "2026-09-04T00:00:00.000Z" : "2026-09-07T00:00:00.000Z";
  const reads: number[] = [];
  await page.route(/\/api\/my-governance(\?.*)?$/, (route) => {
    const data = governanceResponse(new URL(route.request().url()), true);
    return route.fulfill({
      json: {
        ...data,
        opportunityAccounting: {
          ...data.opportunityAccounting,
          snapshotId: "ledger-" + milestone,
          chamber: { raw: 1, accountable: 1, completed: 0, required: 1 },
          items: [
            {
              ...opportunities[4],
              proposalTitle: "Project milestone",
              openedAt: openedAt(),
              occurrenceId: "another-policy:vote:" + openedAt(),
            },
          ],
          page: { ...data.opportunityAccounting.page, total: 1 },
        },
      },
    });
  });
  await page.route("**/api/proposals/another-policy/chamber", (route) => {
    reads.push(milestone);
    return route.fulfill({
      json: {
        occurrenceStartedAt: openedAt(),
        milestoneIndex: milestone,
        activeGovernors: 4,
        attentionQuorum: 0.5,
        engagedGovernors: 1,
        votes: {
          yes: milestone === 1 ? 1 : 0,
          no: milestone === 2 ? 1 : 0,
          abstain: 0,
        },
        timeLeft: milestone === 1 ? "1h 30m" : "4d 00h",
        passingRule: "Two thirds",
      },
    });
  });
  await page.goto("/app/feed");
  const card = page.getByText("Project milestone", { exact: true });
  await card.click();
  await expect(page.getByText("Yes 1", { exact: true })).toBeVisible();
  await expect(page.getByText(/Total 1 · Time left 1h 30m/)).toBeVisible();
  milestone = 2;
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.getByText("Vote snapshot")).toHaveCount(0);
  await card.click();
  await expect(page.getByText("No 1", { exact: true })).toBeVisible();
  await expect(page.getByText(/Total 1 · Time left 4d 00h/)).toBeVisible();
  expect(reads).toEqual([1, 2]);
});
