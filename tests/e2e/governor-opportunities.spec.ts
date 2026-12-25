import { expect, test, type Page } from "@playwright/test";
import {
  address,
  governanceResponse,
  installFixtures,
  opportunities,
} from "./helpers/governor-opportunities";

test("Governor opportunity accounting is explainable and server-filtered", async ({
  page,
}) => {
  await installFixtures(page);
  await page.goto("/app/my-governance");
  await expect(
    page.locator("dt").filter({ hasText: "Proposal Pool" }),
  ).toBeVisible();
  await expect(page.getByText("Era 3 result", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Active this era", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("exposure period", { exact: true })).toBeHidden();
  await page.getByText("How qualification works").click();
  await expect(
    page.getByText("exposure period", { exact: true }),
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
  await page.getByText("Current era voting history", { exact: true }).click();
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

test("pending and cross-era ballots stay visible when neither category has a target", async ({
  page,
}) => {
  await installFixtures(page);
  const recoveredAt = "2026-09-09T15:00:00Z";
  const exposureAt = "2026-09-10T15:00:00Z";
  await page.route(/\/api\/my-governance(\?.*)?$/, (route) => {
    const data = governanceResponse(new URL(route.request().url()), true);
    const pool = {
      ...opportunities[0],
      accountable: false,
      openedAt: recoveredAt,
      accountableAt: exposureAt,
    };
    const items = [
      {
        ...pool,
        participated: true,
        recovered: true,
        participatedAt: recoveredAt,
      },
      {
        ...pool,
        occurrenceId: "other-pool",
        proposalId: "other",
        proposalTitle: "Another Pool",
      },
      {
        ...opportunities[1],
        openingEra: 3,
        snapshotId: "recorded",
        accountable: false,
        carriedCredit: true,
        participatedAt: "2026-08-03T17:00:00Z",
        openedAt: "2026-07-30T00:00:00Z",
        accountableAt: "2026-07-31T00:00:00Z",
      },
    ];
    return route.fulfill({
      json: {
        ...data,
        rollup: { ...data.rollup, isActiveNextEra: false, completedTotal: 0 },
        opportunityAccounting: {
          ...data.opportunityAccounting,
          activeGovernorReason: "missed_pool_and_chamber_requirements",
          pool: {
            raw: 2,
            accountable: 0,
            required: 0,
            completed: 0,
            pending: 2,
            pendingCompleted: 1,
            pendingCreditAt: exposureAt,
          },
          chamber: { raw: 0, accountable: 0, required: 0, completed: 1 },
          items,
          page: { ...data.opportunityAccounting.page, total: items.length },
        },
      },
    });
  });
  await page.goto("/app/my-governance");
  await expect(
    page.getByText("1 vote pending credit", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("1 vote credited", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/^[01]\s*\/\s*0$/)).toHaveCount(0);
  await expect(page.getByText("Inactive", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Projected status next era" }),
  ).toContainText("Active");
  await page.getByText("Current era voting history", { exact: true }).click();
  await expect(
    page.getByText("Earlier vote recognized", { exact: true }),
  ).toHaveCount(1);
  await expect(
    page.getByText("Credited this era", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: opportunities[1].proposalTitle }),
  ).toHaveAttribute(
    "href",
    "/app/proposals/completed-policy/chamber?snapshotStage=vote&snapshotId=recorded",
  );
});

test("a missed Pool target can be met through an earlier opening in both views", async ({
  page,
}) => {
  await installFixtures(page);
  const earlier = {
    ...opportunities[0],
    proposalTitle: "Open Pool from era 3",
    openingEra: 3,
    creditOnly: true,
    accountable: false,
  };
  await page.route(/\/api\/my-governance(\?.*)?$/, (route) => {
    const url = new URL(route.request().url());
    const data = governanceResponse(url, true);
    const missed = {
      ...opportunities[2],
      state: "missed",
      accountable: true,
      participated: false,
      closedAt: "2026-08-08T00:00:00.000Z",
    };
    const items =
      url.searchParams.get("opportunityState") === "available"
        ? [earlier]
        : [missed, earlier];
    return route.fulfill({
      json: {
        ...data,
        opportunityAccounting: {
          ...data.opportunityAccounting,
          pool: {
            raw: 1,
            accountable: 1,
            required: 1,
            completed: 0,
            pending: 0,
          },
          items,
          page: { ...data.opportunityAccounting.page, total: items.length },
        },
      },
    });
  });
  await page.goto("/app/my-governance");
  await expect(
    page.getByText("1 more vote needed", { exact: true }),
  ).toBeVisible();
  await expect(page.locator("#sidebar-urgent-count")).toHaveText(
    "1 urgent feed item available",
  );
  await page.getByText("Current era voting history", { exact: true }).click();
  await expect(
    page.getByRole("link", { name: earlier.proposalTitle }),
  ).toHaveAttribute("href", "/app/proposals/long-policy/pp");
  await expect(
    page.getByText("First vote eligible", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Exposure due", { exact: true })).toHaveCount(0);
  await page.goto("/app/feed");
  const group = page.getByRole("region", {
    name: "1 Pool vote needed",
    exact: true,
  });
  await expect(
    group.getByText(earlier.proposalTitle, { exact: true }),
  ).toBeVisible();
  await expect(group.getByText(/without raising the target/)).toBeVisible();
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
    await expect(page.getByText("Current era voting history")).toBeVisible();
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
  await expect(page.getByText(/Voting is optional during era 0/)).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Projected status next era" }),
  ).toHaveCount(0);
  await expect(page.locator("#sidebar-urgent-count")).toHaveCount(0);
  era = 1;
  await page.clock.fastForward(61_000);
  await expect(page.getByText("Era 0 result")).toBeVisible();
  await expect(
    page.getByText("Active this era", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Bootstrap exemption", { exact: true }),
  ).toHaveCount(0);
  await expect(page.getByText(/You met both the Pool/)).toHaveCount(0);
  await expect(page.locator("#sidebar-urgent-count")).toHaveCount(1);
});

test("a nominee without a confirmed opening roster has no projection", async ({
  page,
}) => {
  await installFixtures(page, false);
  await page.route(/\/api\/my-governance(\?.*)?$/, (route) => {
    const data = governanceResponse(new URL(route.request().url()), false);
    const empty = { raw: 0, accountable: 0, completed: 0, required: 0 };
    return route.fulfill({
      json: {
        ...data,
        tier: { ...data.tier, tier: "Nominee" },
        opportunityAccounting: {
          ...data.opportunityAccounting,
          onEraRoster: undefined,
          pool: empty,
          chamber: empty,
          items: [],
          page: { ...data.opportunityAccounting.page, total: 0 },
        },
      },
    });
  });
  await page.goto("/app/my-governance");
  await expect(
    page.getByText("Roster unavailable", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Projected status next era" }),
  ).toHaveCount(0);
  await expect(
    page.getByText("No requirement yet", { exact: true }),
  ).toHaveCount(0);
  await expect(page.locator("#sidebar-urgent-count")).toHaveCount(0);
});

test("a Governor outside the opening roster can vote without an assessment", async ({
  page,
}) => {
  await installFixtures(page, false);
  await page.goto("/app/my-governance");
  await expect(page.getByText("No assessment", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Projected status next era" }),
  ).toHaveCount(0);
  await expect(
    page.getByText("1 more vote needed", { exact: true }),
  ).toHaveCount(0);
  await page.getByText("Current era voting history", { exact: true }).click();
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
    page.getByText("Active this era", { exact: true }),
  ).toBeVisible();
  era = 5;
  await page.clock.fastForward(31000);
  await expect(
    page.getByText("Inactive this era", { exact: true }),
  ).toBeVisible();
  await expect(page.locator("main time")).toHaveAttribute(
    "datetime",
    deadlines[1],
  );
  await page.getByText("Current era voting history").click();
  era = 6;
  await page
    .getByLabel("Filter governing opportunities by stage")
    .selectOption("pool");
  await expect(page.getByText("Era 5 result")).toBeVisible();
  await page.getByText("How qualification works").click();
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
    page.getByText("Inactive this era", { exact: true }),
  ).toHaveCount(0);
  await expect(page.getByText("Current era voting history")).toHaveCount(0);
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
    page.getByText("Active this era", { exact: true }),
  ).toBeVisible();
  await page.getByText("Current era voting history").click();
  wallet = "hmrSecondWallet22222222222222222222222222222222222222222";
  // No focus event. The session cookie changed between requests.
  await page
    .getByLabel("Filter governing opportunities by stage")
    .selectOption("pool");
  await expect(
    page.getByText("Inactive this era", { exact: true }),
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
    page.getByText("Active this era", { exact: true }),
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
  await page.getByText("Current era voting history").click();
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
  await page.getByText("Current era voting history").click();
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
  await page.getByText("How qualification works").click();
  const status = page.getByText("No requirements yet", { exact: true });
  await expect(status).toBeVisible();
  await expect(projection.getByText("Active", { exact: true })).toBeVisible();
  await expect(
    page.getByText("No requirement yet", { exact: true }),
  ).toHaveCount(2);
  await expect(page.locator("#sidebar-urgent-count")).toHaveCount(0);
  pending = 2;
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(projection.getByText("Inactive", { exact: true })).toBeVisible();
  await expect(status).toBeVisible();
  await expect(page.getByText("0 / 0", { exact: true })).toHaveCount(0);
  await expect(
    page.getByText("1 more vote needed", { exact: true }),
  ).toBeVisible();
  await expect(page.locator("#sidebar-urgent-count")).toHaveText(
    "1 urgent feed item available",
  );
  await page.getByText("Current era voting history", { exact: true }).click();
  await expect(
    page.getByText("Exposure building", { exact: true }),
  ).toHaveCount(2);
  await page.goto("/app/feed");
  const group = page.getByRole("region", {
    name: "1 Pool vote needed if pending stages count",
  });
  await expect(
    group.getByText("2 options shown. Choose any one."),
  ).toBeVisible();
  await expect(group.getByText("Open Pool 0", { exact: true })).toBeVisible();
  await expect(group.getByText("Open Pool 1", { exact: true })).toBeVisible();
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
  await page.getByText("How qualification works").click();
  await expect(
    page.getByText("On track to retain", { exact: true }),
  ).toBeVisible();
  const projection = page.getByRole("region", {
    name: "Projected status next era",
  });
  await expect(projection.getByText("Inactive", { exact: true })).toBeVisible();
  await expect(
    page.getByText("1 more vote needed", { exact: true }),
  ).toBeVisible();
  await expect(page.locator("#sidebar-urgent-count")).toHaveText(
    "1 urgent feed item available",
  );
  recorded = 1;
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(projection.getByText("Active", { exact: true })).toBeVisible();
  await expect(
    page.getByText("1 vote pending credit", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/2 pending stages/)).toHaveCount(0);
  await expect(page.getByText("1 more vote needed")).toHaveCount(0);
  await expect(page.locator("#sidebar-urgent-count")).toHaveCount(0);
});

test("a partial pending credit reduces only the projected gap", async ({
  page,
}) => {
  await installFixtures(page);
  await page.route(/\/api\/my-governance(\?.*)?$/, (route) => {
    const data = governanceResponse(new URL(route.request().url()), true);
    return route.fulfill({
      json: {
        ...data,
        opportunityAccounting: {
          ...data.opportunityAccounting,
          pool: {
            raw: 5,
            accountable: 4,
            completed: 0,
            required: 2,
            pending: 1,
            pendingCompleted: 1,
          },
        },
      },
    });
  });
  await page.goto("/app/my-governance");
  await expect(page.getByText("0 / 2", { exact: true })).toBeVisible();
  await expect(
    page.getByText("2 more votes needed now", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("1 if pending votes count", { exact: true }),
  ).toBeVisible();
  await page.goto("/app/feed");
  await expect(
    page.getByRole("region", {
      name: "2 Pool votes needed now · 1 if pending votes count",
      exact: true,
    }),
  ).toBeVisible();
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
    page.getByText("1 vote pending credit", { exact: true }),
  ).toBeVisible();
  await page.getByText("Current era voting history", { exact: true }).click();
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
  await page.getByText("Current era voting history", { exact: true }).click();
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
    await page.getByText("Current era voting history", { exact: true }).click();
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
