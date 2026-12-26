import { expect, test } from "@playwright/test";
import type { PreviousEraResultDto } from "../../src/types/api";
import {
  address,
  governanceResponse,
  installFixtures,
  opportunities,
} from "./helpers/governor-opportunities";

const endpoint = "**/api/my-governance/previous-era*";
const rollup = {
  ...governanceResponse(new URL("http://localhost/"), true).rollup!,
  status: "Losing status",
  isActiveNextEra: false,
  completedTotal: 0,
};
const result: PreviousEraResultDto = {
  ...rollup,
  assessmentReason: "missed_pool_and_chamber_requirements",
  accountingVersion: 2,
  pool: { raw: 1, accountable: 1, completed: 0, required: 1 },
  chamber: { raw: 1, accountable: 1, completed: 0, required: 1 },
  historyAvailable: true,
  items: [],
  page: { offset: 0, limit: 1, total: 2 },
};
const missed = {
  ...opportunities[0],
  state: "missed" as const,
  openedAt: "2026-07-28T00:00:00.000Z",
  accountableAt: "2026-07-29T00:00:00.000Z",
  closedAt: "2026-08-03T00:00:00.000Z",
};

test.beforeEach(async ({ page }) => {
  await installFixtures(page);
  await page.route(/\/api\/my-governance(\?.*)?$/, (route) => {
    const data = governanceResponse(new URL(route.request().url()), true);
    return route.fulfill({ json: { ...data, rollup } });
  });
});

test("expanding the previous era explains a late ballot and links to the recorded milestone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const offsets: number[] = [];
  await page.route(endpoint, (route) => {
    const params = new URL(route.request().url()).searchParams;
    const offset = Number(params.get("opportunityOffset"));
    offsets.push(offset);
    const item = offset
      ? { ...missed, snapshotId: "pool 1" }
      : {
          ...missed,
          occurrenceId: "milestone-1",
          stage: "vote",
          proposalTitle: "Validator monitor",
          proposalId: "monitor",
          milestoneIndex: 1,
          snapshotId: "vote 1",
          participatedAt: "2026-08-02T00:00:00.000Z",
        };
    return route.fulfill({
      json: {
        viewerAddress: address,
        result: { ...result, items: [item], page: { ...result.page, offset } },
      },
    });
  });
  await page.goto("/app/my-governance");
  const summary = page.getByText("Era 3 result", { exact: true });
  await expect(summary).toBeVisible();
  expect(offsets).toEqual([]);
  await summary.click();
  const details = page.locator("details").filter({ has: summary });
  await expect(details.getByText("Both requirements missed")).toBeVisible();
  await expect(details.getByText("Voted after the era cutoff")).toBeVisible();
  await expect(details.getByText(/Milestone 1/)).toBeVisible();
  await expect(
    details.getByRole("link", { name: "Validator monitor" }),
  ).toHaveAttribute(
    "href",
    "/app/proposals/monitor/chamber?snapshotStage=vote&snapshotId=vote+1",
  );
  await details.getByRole("button", { name: "Load more records" }).click();
  await expect(details.getByText("No vote before the cutoff")).toBeVisible();
  await expect(details.getByRole("link").last()).toHaveAttribute(
    "href",
    "/app/proposals/long-policy/pp?snapshotStage=pool&snapshotId=pool+1",
  );
  expect(offsets).toEqual([0, 1]);
  expect(await details.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  const reads = new Set<string>();
  await page.route("**/api/proposals/long-policy/**", (route) => {
    const url = new URL(route.request().url());
    reads.add(url.pathname + url.search);
    const items = ["pool 1", "pool 2"].map((id) => ({
      id,
      actionId: "42",
      title: `Recorded decision ${id}`,
      timestamp: missed.closedAt,
      snapshot: {
        fromStage: "pool",
        toStage: "vote",
        metrics: [{ label: "Upvotes", value: "10" }],
      },
    }));
    return route.fulfill({ json: { items } });
  });
  await details.getByRole("link").last().click();
  await expect(page.getByText("Recorded decision pool 1")).toBeVisible();
  await expect(page.getByText("Upvotes: 10")).toBeVisible();
  await expect(page.getByText("Recorded decision pool 2")).toHaveCount(0);
  await expect(
    page.getByRole("button", {
      name: /Upvote|Downvote|Report action|Return to drafts/,
    }),
  ).toHaveCount(0);
  expect([...reads]).toEqual([
    "/api/proposals/long-policy/timeline?snapshotId=pool+1",
  ]);
});

test("unfinished or unidentifiable records never open the live ballot or a different result", async ({
  page,
}) => {
  const items = [
    { ...missed, proposalTitle: "Pool across eras", closedAt: null },
    {
      ...missed,
      occurrenceId: "earlier-chamber",
      proposalTitle: "Unmatched earlier milestone",
      stage: "vote",
      proposalStage: "vote",
    },
  ];
  await page.route(endpoint, (route) =>
    route.fulfill({
      json: {
        viewerAddress: address,
        result: { ...result, items, page: { ...result.page, limit: 20 } },
      },
    }),
  );
  await page.goto("/app/my-governance");
  const summary = page.getByText("Era 3 result", { exact: true });
  await summary.click();
  const details = page.locator("details").filter({ has: summary });
  await expect(details.getByText("Pool across eras")).toBeVisible();
  await expect(details.getByText("Unmatched earlier milestone")).toBeVisible();
  await expect(details.getByRole("link")).toHaveCount(0);
  await page.getByText("Current era voting history", { exact: true }).click();
  await expect(page.getByText(opportunities[1].proposalTitle)).toBeVisible();
  await expect(
    page.getByRole("link", { name: opportunities[1].proposalTitle }),
  ).toHaveCount(0);
});

test("a previous result rejects a different era or wallet and keeps saved legacy totals on retry", async ({
  page,
}) => {
  const legacy = {
    ...result,
    pool: null,
    chamber: null,
    accountingVersion: 1,
    historyAvailable: false,
    page: { offset: 0, limit: 20, total: 0 },
  };
  let step = 0;
  await page.route(endpoint, (route) => {
    step++;
    return route.fulfill({
      json: {
        viewerAddress: step === 1 ? "another-wallet" : address,
        result: step === 2 ? { ...legacy, era: 4 } : legacy,
      },
    });
  });
  await page.goto("/app/my-governance");
  await page.getByText("Era 3 result", { exact: true }).click();
  const retry = page.getByRole("button", { name: "Retry", exact: true });
  await expect(retry).toBeVisible();
  await retry.click();
  await expect(retry).toBeVisible();
  await retry.click();
  await expect(page.getByText("0 credited · 2 required")).toBeVisible();
  await expect(
    page.getByText(/Individual stage records are unavailable/),
  ).toBeVisible();
  expect(step).toBe(3);
});

test("a previous result can show credit from an older stage without a new target", async ({
  page,
}) => {
  const carried = {
    ...missed,
    openingEra: 2,
    carriedCredit: true,
    participatedAt: "2026-07-26T00:00:00.000Z",
    openedAt: "2026-06-26T00:00:00.000Z",
    participated: true,
    state: "completed",
    accountable: false,
  };
  await page.route(endpoint, (route) =>
    route.fulfill({
      json: {
        viewerAddress: address,
        result: {
          ...result,
          accountingVersion: 3,
          assessmentReason: "missed_chamber_requirement",
          requiredTotal: 1,
          completedTotal: 1,
          pool: { raw: 0, accountable: 0, required: 0, completed: 1 },
          items: [
            carried,
            { ...missed, occurrenceId: "chamber", stage: "vote" },
          ],
          page: { ...result.page, limit: 20 },
        },
      },
    }),
  );
  await page.goto("/app/my-governance");
  await page.getByText("Era 3 result", { exact: true }).click();
  await expect(
    page.getByText("Credited from a stage opened in era 2"),
  ).toBeVisible();
  const pool = page.getByRole("row", { name: /^Pool/ });
  await expect(pool.getByRole("cell")).toHaveText(["None", "1", "None"]);
});
