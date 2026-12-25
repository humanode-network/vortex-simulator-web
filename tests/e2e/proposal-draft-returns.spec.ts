import { expect, test, type Page } from "@playwright/test";

import type {
  ChamberProposalPageDto,
  PoolProposalPageDto,
  ProposalFinishedPageDto,
  ProposalListItemDto,
  ProposalStatusDto,
} from "../../src/types/api";

const proposalId = "revision-safe-policy";
const owner = "hmr1GRb1SRdDfJZmFaYh5L1RNev3dFcTVLGS2Rqqmk3Fbgj2W";
const other = "hmrNAGavT2UK35yZN9Txv7yucaH36cmztkseoqfgFTcPyfEU6";
const returnedDraftId = `draft-reconsider-${proposalId}`;

const authoring = {
  kind: "project" as const,
  presetId: "project.policy",
  proposalType: "basic",
  what: "Keep governance history while revision work continues privately.",
  why: "Reviewers need an auditable outcome and proposers need an editable copy.",
  how: "Close the live entry, create one linked draft, and resubmit through Proposal Pool.",
  aboutMe: "Policy proposer",
  outputs: [],
  timeline: [],
  budgetItems: [],
  systemAction: null,
};

const poolPage = {
  title: "Revision-safe policy",
  proposer: owner,
  proposerId: owner,
  chamber: "General Chamber",
  focus: "Basic",
  tier: "Consul",
  budget: "0 HMND",
  cooldown: "Ready",
  formationEligible: false,
  timeLeft: "2d 4h",
  teamSlots: "0 / 0",
  milestones: "0",
  upvotes: 2,
  downvotes: 0,
  attentionQuorum: 0.3,
  activeGovernors: 5,
  upvoteFloor: 1,
  rules: ["Eligible Governors may change their vote while Pool is open."],
  attachments: [],
  teamLocked: [],
  openSlotNeeds: [],
  milestonesDetail: [],
  summary:
    "A safe way to revise proposals without erasing their governance record.",
  overview: authoring.what,
  executionPlan: [],
  budgetScope: "No Formation budget",
  authoring,
} satisfies PoolProposalPageDto;

const chamberPage = {
  ...poolPage,
  occurrenceStartedAt: "2026-08-27T10:00:00.000Z",
  voteKind: "chamber",
  voterLabel: "Governors",
  scoreEnabled: false,
  scoreLabel: null,
  milestoneIndex: null,
  votePassedAt: null,
  voteFinalizesAt: null,
  ordinaryVoteClosed: false,
  timeContextLabel: "Time left",
  votes: { yes: 0, no: 0, abstain: 0 },
  quorumNeeded: 2,
  passingRule: "Two thirds",
  engagedGovernors: 0,
  engagedVoters: 0,
  eligibleVoters: 5,
  viewerVote: null,
  delegation: null,
  citizenVeto: {
    available: false,
    attemptsUsed: 0,
    attemptsRemaining: 2,
    eligibleCitizens: 0,
    quorumNeeded: 0,
    vetoNeeded: 0,
    votes: { veto: 0, keep: 0 },
    viewer: { eligible: false, currentVote: null },
  },
  chamberVeto: {
    activeChambers: 1,
    chamberThreshold: 1,
    vetoingChambers: 0,
    chambers: [],
  },
} satisfies ChamberProposalPageDto;

function statusFor(stage: "pool" | "failed"): ProposalStatusDto {
  return {
    proposalId,
    canonicalStage: stage,
    canonicalRoute:
      stage === "pool"
        ? `/app/proposals/${proposalId}/pp`
        : `/app/proposals/${proposalId}/finished`,
    ...(stage === "failed"
      ? {
          redirectReason: "returned_to_draft",
          draftReturn: {
            reason: "failed_chamber_vote" as const,
            available: true,
            draftId: returnedDraftId,
            route: `/app/proposals/new?draftId=${returnedDraftId}`,
          },
        }
      : {}),
    updatedAt: "2026-08-27T10:00:00.000Z",
  };
}

const finishedPage = {
  title: poolPage.title,
  chamber: poolPage.chamber,
  proposer: owner,
  proposerId: owner,
  terminalStage: "failed",
  resolutionKind: "ordinary_failed_vote",
  terminalLabel: "Returned after chamber vote",
  terminalSummary:
    "This proposal did not pass chamber vote. Its governance history remains here, and a private revision draft was returned to the proposer.",
  decisionRootProposalId: proposalId,
  canReconsider: true,
  reconsiderationDraftId: returnedDraftId,
  draftReturn: {
    reason: "failed_chamber_vote",
    available: true,
    draftId: returnedDraftId,
    route: `/app/proposals/new?draftId=${returnedDraftId}`,
  },
  formationEligible: false,
  budget: "0 HMND",
  timeLeft: "Ended",
  stageData: [
    {
      title: "Outcome",
      description: "Chamber vote did not pass",
      value: "Returned to private draft",
    },
  ],
  stats: [
    { label: "Budget ask", value: "0 HMND" },
    { label: "Result", value: "Returned to draft" },
  ],
  lockedTeam: [],
  openSlots: [],
  milestonesDetail: [],
  attachments: [],
  summary: poolPage.summary,
  overview: poolPage.overview,
  executionPlan: [],
  budgetScope: poolPage.budgetScope,
  authoring,
} satisfies ProposalFinishedPageDto;

async function installProposalFixtures(
  page: Page,
  input: {
    viewer: string;
    stage?: "pool" | "failed";
    pool?: PoolProposalPageDto;
    onCommand?: (body: Record<string, unknown>) => void;
  },
) {
  const stage = input.stage ?? "pool";
  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname === "/api/me") {
      await route.fulfill({
        json: {
          authenticated: true,
          address: input.viewer,
          gate: { eligible: true, expiresAt: "2026-09-01T00:00:00.000Z" },
        },
      });
      return;
    }
    if (url.pathname.startsWith("/api/humans/")) {
      await route.fulfill({
        json: {
          id: input.viewer,
          name: "Proposal reviewer",
          humanNodeActive: true,
          governor: true,
          governorActive: true,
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
    if (url.pathname === `/api/proposals/${proposalId}/pool`) {
      await route.fulfill({ json: input.pool ?? poolPage });
      return;
    }
    if (url.pathname === `/api/proposals/${proposalId}/finished`) {
      await route.fulfill({ json: finishedPage });
      return;
    }
    if (url.pathname === `/api/proposals/${proposalId}/status`) {
      await route.fulfill({ json: statusFor(stage) });
      return;
    }
    if (url.pathname === `/api/proposals/${proposalId}/timeline`) {
      await route.fulfill({ json: { items: [] } });
      return;
    }
    if (url.pathname === `/api/proposals/${proposalId}/threads`) {
      await route.fulfill({
        json: { proposalId, permissions: { canCreate: true }, items: [] },
      });
      return;
    }
    if (url.pathname === "/api/command" && request.method() === "POST") {
      const body = request.postDataJSON() as Record<string, unknown>;
      input.onCommand?.(body);
      if (body.type === "pool.vote") {
        await route.fulfill({
          json: {
            ok: true,
            type: "pool.vote",
            proposalId,
            direction: input.pool?.viewerVote,
            poolGraceEndsAt: input.pool?.poolGraceEndsAt,
            counts: {
              upvotes: input.pool?.upvotes,
              downvotes: input.pool?.downvotes,
            },
          },
        });
        return;
      }
      await route.fulfill({
        json: {
          ok: true,
          type: "proposal.returnToDraft",
          proposalId,
          draftId: returnedDraftId,
          draftRoute: `/app/proposals/new?draftId=${returnedDraftId}`,
        },
      });
      return;
    }
    await route.fulfill({ json: { items: [] } });
  });
}

function holdResponse() {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { pending, release };
}

async function prepareUpvote(page: Page) {
  await page.getByRole("button", { name: /Upvote/ }).click();
  const rules = page.getByRole("dialog", { name: "Pool rules" });
  await rules.getByRole("checkbox").check();
  return rules;
}

function recoveredPool(): PoolProposalPageDto {
  return {
    ...poolPage,
    viewerAddress: other,
    viewerVote: "down",
    viewerCanReconfirm: true,
    downvotes: 1,
    upvotes: 0,
    poolGraceEndsAt: null,
    thresholdContext: {
      activityThreshold: {
        categories: ["pool"],
        qualificationEra: 8,
        activationEra: 9,
      },
      quorumThreshold: {
        stage: "pool",
        denominator: 5,
        source: "snapshot",
        snapshotEra: 9,
        snapshotCapturedAt: "2026-12-25T12:13:31.537Z",
        attentionQuorumFraction: 0.3,
        upvoteFloorFraction: 0.1,
      },
    },
  };
}

test("a minimum quorum basis of one never invents an Active Governor", async ({
  page,
}) => {
  const pool = recoveredPool();
  pool.viewerVote = null;
  pool.viewerCanReconfirm = false;
  pool.downvotes = 0;
  pool.activeGovernors = 1;
  Object.assign(pool.thresholdContext!.quorumThreshold, {
    denominator: 1,
    snapshotActiveGovernors: 0,
  });
  await installProposalFixtures(page, { viewer: other, pool });
  await page.goto(`/app/proposals/${proposalId}/pp`);
  await expect(
    page.getByText(
      "0 eligible Active Governors at opening · Minimum quorum basis of 1",
    ),
  ).toBeVisible();
  await expect(page.getByText("0 / 1 engaged")).toBeVisible();
  await expect(page.getByText("0 / 1 upvotes")).toBeVisible();
});

test("keeping a recovered vote records participation once without adding a ballot", async ({
  page,
}) => {
  const pool = recoveredPool();
  const commands: unknown[] = [];
  await installProposalFixtures(page, {
    viewer: other,
    pool,
    onCommand(body) {
      commands.push(body.payload);
      pool.viewerCanReconfirm = false;
    },
  });
  await page.goto(`/app/proposals/${proposalId}/pp`);
  await expect(
    page.getByText("Saved quorum basis · 5 Governors for this Pool"),
  ).toBeVisible();
  const keep = page.getByRole("button", { name: /Keep my vote/ });
  await keep.click();
  const rules = page.getByRole("dialog", { name: "Pool rules" });
  await expect(rules.getByText(/Keep your downvote/)).toBeVisible();
  const submit = rules.getByRole("button", { name: "Confirm participation" });
  await expect(submit).toBeDisabled();
  await rules.getByRole("checkbox").check();
  await submit.click();
  await expect(page.getByText(/Vote confirmed for this era/)).toBeVisible();
  await expect(keep).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Downvote/ })).toBeDisabled();
  await expect(page.getByText("1 / 2 engaged")).toBeVisible();
  expect(commands).toEqual([
    {
      proposalId,
      expectedActorAddress: other,
      direction: "down",
      reconfirm: true,
    },
  ]);
});

test("a stale confirmation refreshes the changed ballot without voting again", async ({
  page,
}) => {
  const pool = recoveredPool();
  await installProposalFixtures(page, { viewer: other, pool });
  await page.goto(`/app/proposals/${proposalId}/pp`);
  await page.getByRole("button", { name: /Keep my vote/ }).click();
  const rules = page.getByRole("dialog", { name: "Pool rules" });
  await rules.getByRole("checkbox").check();
  let requests = 0;
  await page.route("**/api/command", async (route) => {
    requests++;
    pool.viewerVote = "up";
    pool.viewerCanReconfirm = false;
    pool.upvotes = 1;
    pool.downvotes = 0;
    await route.fulfill({
      status: 409,
      json: { error: { code: "pool_reconfirmation_unavailable" } },
    });
  });
  await rules.getByRole("button", { name: "Confirm participation" }).click();
  await expect(page.getByRole("alert")).toContainText(
    "can no longer be confirmed",
  );
  await expect(page.getByText("Your vote · Upvote")).toBeVisible();
  await expect(page.getByRole("button", { name: /Keep my vote/ })).toHaveCount(
    0,
  );
  expect(requests).toBe(1);
});

test("a Pool never shows a new wallet's ballot while the old session check is pending", async ({
  page,
}) => {
  const pool: PoolProposalPageDto = {
    ...poolPage,
    viewerVote: "down",
    viewerAddress: other,
  };
  const fixture = { viewer: other, pool };
  await installProposalFixtures(page, fixture);
  await page.goto(`/app/proposals/${proposalId}/pp`);
  const rules = await prepareUpvote(page);
  const session = holdResponse();
  await page.route("**/api/me", async (route) => {
    await session.pending;
    await route.fallback();
  });
  fixture.viewer = owner;
  pool.viewerAddress = owner;
  pool.viewerVote = null;
  const refreshed = page.waitForResponse(`**/api/proposals/${proposalId}/pool`);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await (await refreshed).finished();
  await expect(page.getByText("Your vote · Downvote")).toBeAttached();
  await expect(
    rules.getByRole("button", { name: "Confirm upvote" }),
  ).toBeDisabled();
  session.release();
  await expect(
    page.getByText("You cannot vote on your own proposal."),
  ).toBeVisible();
  await expect(page.getByText(/Your vote ·/)).toHaveCount(0);
  await expect(rules).toHaveCount(0);
});

test("a wallet switch during confirmation cannot silently submit as a different Governor", async ({
  page,
}) => {
  const fixture = {
    viewer: other,
    pool: { ...poolPage, viewerAddress: other },
  };
  await installProposalFixtures(page, fixture);
  await page.goto(`/app/proposals/${proposalId}/pp`);
  const rules = await prepareUpvote(page);
  let expectedActor: string | undefined;
  await page.route("**/api/command", async (route) => {
    expectedActor = route.request().postDataJSON().payload.expectedActorAddress;
    fixture.viewer = owner;
    fixture.pool.viewerAddress = owner;
    await route.fulfill({
      status: 409,
      json: { error: { code: "session_wallet_changed" } },
    });
  });
  await rules.getByRole("button", { name: "Confirm upvote" }).click();
  await expect(
    page.getByText("You cannot vote on your own proposal."),
  ).toBeVisible();
  await expect(page.getByRole("alert")).toContainText(
    "Your vote was not recorded.",
  );
  expect(expectedActor).toBe(other);
  await expect(rules).toHaveCount(0);
});

test("a slow Pool query leaves the last seconds of grace available", async ({
  page,
}) => {
  const start = Date.parse("2026-08-27T09:00:00Z");
  await page.clock.install({ time: new Date(start - 60_000) });
  await page.clock.pauseAt(new Date(start));
  const pool: PoolProposalPageDto = {
    ...poolPage,
    serverNow: new Date(start).toISOString(),
    poolGraceEndsAt: new Date(start + 60_000).toISOString(),
  };
  await installProposalFixtures(page, { viewer: other, pool });
  await page.goto(`/app/proposals/${proposalId}/pp`);
  const timer = page.getByRole("timer");
  await expect(timer).toHaveText("00:01:00", { timeout: 15_000 });
  const held = holdResponse();
  const path = `**/api/proposals/${proposalId}/pool`;
  await page.route(path, async (route) => {
    await held.pending;
    await route.fallback();
  });
  const request = page.waitForRequest(path);
  await page.clock.fastForward(30_000);
  await request;
  await page.clock.fastForward(20_000);
  pool.serverNow = new Date(start + 50_000).toISOString();
  pool.viewerVote = "down";
  held.release();
  await expect(page.getByText("Your vote · Downvote")).toBeVisible();
  await expect(timer).toHaveText("00:00:10");
  await page.clock.fastForward(1000);
  pool.serverNow = new Date(start + 51_000).toISOString();
  pool.viewerVote = null;
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.getByText("Your vote · Downvote")).toHaveCount(0);
  await expect(timer).toHaveText("00:00:09");
  await expect(page.getByRole("button", { name: /Upvote/ })).toBeEnabled();
  await page.clock.fastForward(9000);
  await expect(page.getByText(/voting paused/)).toBeVisible();
});

test("a delayed Pool response cannot restore voting controls past the deadline", async ({
  page,
}) => {
  const start = Date.parse("2026-08-27T09:00:00Z");
  await page.clock.install({ time: new Date(start) });
  const pool: PoolProposalPageDto = {
    ...poolPage,
    serverNow: new Date(start).toISOString(),
    poolGraceEndsAt: new Date(start + 60_000).toISOString(),
  };
  await installProposalFixtures(page, { viewer: other, pool });
  await page.goto(`/app/proposals/${proposalId}/pp`);
  await expect(page.getByRole("timer")).toBeVisible();
  const held = holdResponse();
  const path = `**/api/proposals/${proposalId}/pool`;
  await page.route(path, async (route) => {
    await held.pending;
    await route.fulfill({
      json: {
        ...pool,
        serverNow: new Date(start + 50_000).toISOString(),
        viewerVote: "down",
      },
    });
  });
  const request = page.waitForRequest(path);
  await page.clock.fastForward(50_000);
  await request;
  await page.clock.fastForward(11_000);
  await expect(page.getByText(/voting paused/)).toBeVisible();
  held.release();
  await expect(page.getByText("Your vote · Downvote")).toBeVisible();
  await expect(page.getByRole("timer")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Upvote/ })).toHaveCount(0);
});

test("a pending ballot cannot be cancelled and a late rejection survives expiry", async ({
  page,
}) => {
  const start = Date.parse("2026-08-27T09:00:00Z");
  await page.clock.install({ time: new Date(start) });
  const pool: PoolProposalPageDto = {
    ...poolPage,
    poolGraceEndsAt: new Date(start + 60_000).toISOString(),
  };
  await installProposalFixtures(page, { viewer: other, pool });
  await page.goto(`/app/proposals/${proposalId}/pp`);
  const rules = await prepareUpvote(page);
  const held = holdResponse();
  const message = "Not eligible to vote in the proposal pool";
  await page.route("**/api/command", async (route) => {
    await held.pending;
    await route.fulfill({
      status: 403,
      json: { error: { code: "pool_vote_ineligible", message } },
    });
  });
  await rules.getByRole("button", { name: "Confirm upvote" }).click();
  await expect(rules.getByRole("button", { name: "Cancel" })).toBeDisabled();
  await expect(rules.getByRole("button", { name: "Close" })).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(rules).toBeVisible();
  await page.clock.fastForward(61_000);
  await expect(page.getByText(/voting paused/)).toBeVisible();
  await expect(rules).toHaveCount(0);
  held.release();
  await expect(page.getByRole("alert")).toHaveText(message);
});

test("a matching vote from another tab dismisses the pending confirmation", async ({
  page,
}) => {
  const pool: PoolProposalPageDto = { ...poolPage };
  const commands: unknown[] = [];
  await installProposalFixtures(page, {
    viewer: other,
    pool,
    onCommand: (body) => commands.push(body),
  });
  await page.goto(`/app/proposals/${proposalId}/pp`);
  const rules = await prepareUpvote(page);
  pool.viewerVote = "up";
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.getByText("Your vote · Upvote")).toBeVisible();
  await expect(rules).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Upvote/ })).toBeDisabled();
  expect(commands).toHaveLength(0);
});

test("refocusing during a Pool read checks for a recast before the next poll", async ({
  page,
}) => {
  await page.clock.install();
  const pool: PoolProposalPageDto = {
    ...poolPage,
    viewerVote: "down",
    downvotes: 1,
  };
  await installProposalFixtures(page, { viewer: other, pool });
  await page.goto(`/app/proposals/${proposalId}/pp`);
  const rules = await prepareUpvote(page);
  const oldRead = holdResponse();
  let reads = 0;
  await page.route(`**/api/proposals/${proposalId}/pool`, async (route) => {
    const snapshot = { ...pool };
    if (++reads === 1) await oldRead.pending;
    await route.fulfill({ json: snapshot });
  });
  await page.clock.fastForward(31_000);
  await expect.poll(() => reads).toBe(1);
  pool.viewerVote = "up";
  pool.upvotes++;
  pool.downvotes--;
  await page.evaluate(() => {
    document.dispatchEvent(new Event("visibilitychange"));
    window.dispatchEvent(new Event("focus"));
  });
  oldRead.release();
  await expect(page.getByText("Your vote · Upvote")).toBeVisible();
  await expect(rules).toHaveCount(0);
  expect(reads).toBe(2);
});

test("the triggering Governor can change the vote until the deadline and Pool reopens if support falls", async ({
  page,
}) => {
  const start = new Date("2026-08-27T09:00:00Z");
  await page.clock.install({ time: start });
  const day = 24 * 60 * 60 * 1000;
  const pool: PoolProposalPageDto = { ...poolPage, upvotes: 0, downvotes: 1 };
  await installProposalFixtures(page, {
    viewer: other,
    pool,
    onCommand(body) {
      const { direction } = body.payload as { direction: "up" | "down" };
      pool.viewerVote = direction;
      pool.upvotes = direction === "up" ? 1 : 0;
      pool.downvotes = direction === "up" ? 1 : 2;
      pool.poolGraceStartedAt = start.toISOString();
      pool.poolGraceEndsAt = new Date(start.getTime() + day).toISOString();
    },
  });
  await page.goto(`/app/proposals/${proposalId}/pp`);
  const up = page.getByRole("button", { name: /Upvote/ });
  const down = page.getByRole("button", { name: /Downvote/ });
  const rules = page.getByRole("dialog", { name: "Pool rules" });
  const confirm = async (label: string) => {
    await rules.getByRole("checkbox").check();
    await rules.getByRole("button", { name: label }).click();
    await expect(rules).toHaveCount(0);
  };
  await expect(page.getByText(/Meeting both thresholds/)).toBeVisible();
  await up.click();
  await confirm("Confirm upvote");
  await expect(page.getByRole("timer")).toBeVisible();
  await expect(up).toBeDisabled();
  await expect(page.getByText("Your vote · Upvote")).toBeVisible();
  await expect(page.getByText("2 / 2 engaged")).toBeVisible();
  await expect(page.getByText("1 / 1 upvotes")).toBeVisible();
  await down.click();
  await confirm("Confirm downvote");
  await expect(page.getByText("Your vote · Downvote")).toBeVisible();
  await expect(page.getByText("0 / 1 upvotes")).toBeVisible();
  await expect(down).toBeDisabled();
  await expect(page.getByRole("timer")).toBeVisible();
  await up.click();
  await expect(rules).toBeVisible();
  await page.clock.fastForward(day);
  await expect(page.getByText(/voting paused/)).toBeVisible();
  await expect(rules).toHaveCount(0);
  await expect(up).toHaveCount(0);
  pool.poolGraceStartedAt = null;
  pool.poolGraceEndsAt = null;
  await page.clock.fastForward(8000);
  await expect(page.getByText(/Meeting both thresholds/)).toBeVisible();
  await expect(up).toBeEnabled();
  await expect(down).toBeDisabled();
});

test("a late ballot reports the server rejection and the page follows a successful final tally", async ({
  page,
}) => {
  const start = new Date("2026-08-27T09:00:00Z");
  await page.clock.install({ time: start });
  const pool = {
    ...poolPage,
    poolGraceEndsAt: new Date(start.getTime() + 60_000).toISOString(),
    timeLeft: "1m",
  };
  await installProposalFixtures(page, { viewer: other, pool });
  await page.route("**/api/command", async (route) => {
    pool.timeLeft = "Finalizing";
    await route.fulfill({
      status: 409,
      json: {
        error: { code: "pool_grace_ended", message: "Pool voting ended." },
      },
    });
  });
  await page.goto(`/app/proposals/${proposalId}/pp`);
  await page.getByRole("button", { name: /Upvote/ }).click();
  const rules = page.getByRole("dialog", { name: "Pool rules" });
  await rules.getByRole("checkbox").check();
  await rules.getByRole("button", { name: "Confirm upvote" }).click();
  await expect(page.getByText(/before your vote was recorded/)).toBeVisible();
  await expect(page.getByText(/voting paused/)).toBeVisible();
  await expect(page.getByRole("button", { name: /Downvote/ })).toHaveCount(0);
  const chamber = `/app/proposals/${proposalId}/chamber`;
  await page.route(`**/api/proposals/${proposalId}/status`, (route) =>
    route.fulfill({
      json: {
        ...statusFor("pool"),
        canonicalStage: "vote",
        canonicalRoute: chamber,
      },
    }),
  );
  await page.route(`**/api/proposals/${proposalId}/chamber`, (route) =>
    route.fulfill({
      json: chamberPage,
    }),
  );
  await page.clock.fastForward(8000);
  await expect(page).toHaveURL(chamber);
  await expect(
    page.getByRole("heading", { name: poolPage.title }),
  ).toBeVisible();
});

function graceListItem(
  pool: PoolProposalPageDto,
  start: Date,
): ProposalListItemDto {
  return {
    ...poolPage,
    id: proposalId,
    stage: "pool",
    meta: "General Chamber",
    poolGraceEndsAt: pool.poolGraceEndsAt,
    summaryPill: "Pool grace · 1m",
    stageData: [],
    stats: [],
    tier: "Consul",
    proofFocus: "pog",
    tags: [],
    keywords: [],
    date: start.toISOString(),
    votes: 2,
    activityScore: 2,
    ctaPrimary: "Open",
    ctaSecondary: "",
  };
}

test("an expanded Pool card shows grace and refreshes the tally at expiry", async ({
  page,
}) => {
  const start = new Date("2026-08-27T09:00:00Z");
  await page.clock.install({ time: start });
  const pool: PoolProposalPageDto = {
    ...poolPage,
    poolGraceEndsAt: new Date(start.getTime() + 60_000).toISOString(),
    timeLeft: "1m",
  };
  await installProposalFixtures(page, { viewer: other, pool });
  const item = graceListItem(pool, start);
  await page.route("**/api/proposals", (route) =>
    route.fulfill({ json: { items: [item] } }),
  );
  await page.goto("/app/proposals");
  await expect(page.getByText("Pool grace", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /Revision-safe policy/ }).click();
  await expect(page.getByRole("timer")).toBeVisible();
  pool.poolGraceEndsAt = null;
  pool.upvotes = 0;
  pool.downvotes = 2;
  pool.timeLeft = "Not timed";
  item.summaryPill = "Proposal pool";
  item.poolGraceEndsAt = null;
  await page.clock.fastForward(61_000);
  await expect(page.getByText(/Meeting both thresholds/)).toBeVisible();
  await expect(page.getByRole("timer")).toHaveCount(0);
  await expect(page.getByText("0 upvotes", { exact: true })).toBeVisible();
});

async function installChamberPage(page: Page, fixture: { viewer: string }) {
  await installProposalFixtures(page, fixture);
  const chamber = `/app/proposals/${proposalId}/chamber`;
  await page.route(`**/api/proposals/${proposalId}/status`, (route) =>
    route.fulfill({
      json: {
        ...statusFor("pool"),
        canonicalStage: "vote",
        canonicalRoute: chamber,
      },
    }),
  );
  return chamber;
}

async function installBallot(page: Page, ballot: ChamberProposalPageDto) {
  const fixture = { viewer: other };
  await installProposalFixtures(page, fixture);
  const routeName = ballot.voteKind === "referendum" ? "referendum" : "chamber";
  const path = `/app/proposals/${proposalId}/${routeName}`;
  await page.route(
    `**/api/formation/applications/team/${proposalId}`,
    (route) => route.fulfill({ json: { isProposer: false, members: [] } }),
  );
  await page.route(`**/api/proposals/${proposalId}/status`, (route) =>
    route.fulfill({
      json: {
        ...statusFor("pool"),
        canonicalStage: "vote",
        canonicalRoute: path,
        pendingMilestoneIndex: ballot.milestoneIndex,
        ordinaryVoteClosed: ballot.ordinaryVoteClosed,
        vetoWindowClosed: ballot.vetoWindowClosed,
        votePassedAt: ballot.votePassedAt,
        updatedAt: ballot.occurrenceStartedAt,
      },
    }),
  );
  await page.route(`**/api/proposals/${proposalId}/${routeName}`, (route) =>
    route.fulfill({ json: { ...ballot, viewerAddress: fixture.viewer } }),
  );
  await page.goto(path);
  return fixture;
}

for (const trigger of ["focus", "poll"] as const) {
  test(`Chamber retries a failed opening read on ${trigger}`, async ({
    page,
  }) => {
    await page.clock.install();
    const path = await installChamberPage(page, { viewer: other });
    let restored = false;
    await page.route(`**/api/proposals/${proposalId}/chamber`, (route) => {
      if (!restored)
        return route.fulfill({
          status: 503,
          json: { error: { message: "Temporary failure" } },
        });
      return route.fulfill({ json: { ...chamberPage, viewerAddress: other } });
    });
    await page.goto(path);
    await expect(page.getByText(/Proposal unavailable/)).toBeVisible();
    restored = true;
    if (trigger === "focus")
      await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    else await page.clock.fastForward(8_000);
    await expect(page.getByRole("button", { name: "Vote yes" })).toBeEnabled();
  });
}

test("a delayed milestone timeline cannot replace the next ballot's history", async ({
  page,
}) => {
  const ballot: ChamberProposalPageDto = {
    ...chamberPage,
    voteKind: "milestone",
    milestoneIndex: 1,
  };
  const timeline = `**/api/proposals/${proposalId}/timeline`;
  const firstRead = page.waitForResponse(timeline);
  await installBallot(page, ballot);
  await firstRead;
  const oldRead = holdResponse();
  let reads = 0;
  await page.route(timeline, async (route) => {
    const { milestoneIndex, occurrenceStartedAt } = ballot;
    if (++reads === 1) await oldRead.pending;
    await route.fulfill({
      json: {
        items: [
          {
            id: `submit-${milestoneIndex}`,
            type: "formation.milestone.submit",
            title: `Milestone submitted (M${milestoneIndex})`,
            timestamp: occurrenceStartedAt,
          },
        ],
      },
    });
  });
  ballot.occurrenceStartedAt = "2026-08-29T11:00:00.000Z";
  ballot.milestoneIndex = 2;
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect.poll(() => reads).toBe(1);
  await expect(
    page.getByText("Milestone vote: M2", { exact: true }),
  ).toBeVisible();
  ballot.occurrenceStartedAt = "2026-09-01T11:00:00.000Z";
  ballot.milestoneIndex = 3;
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  const latest = page.getByText("Milestone submitted (M3)");
  await expect(latest).toBeVisible();
  const stale = page.waitForResponse(timeline);
  oldRead.release();
  await (await stale).finished();
  await expect(page.getByText("Milestone submitted (M2)")).toHaveCount(0);
  await expect(latest).toBeVisible();
});

test("the same Chamber route refreshes a new milestone and its veto window", async ({
  page,
}) => {
  await page.clock.install();
  const ballot: ChamberProposalPageDto = {
    ...chamberPage,
    voteKind: "milestone",
    scoreLabel: "MM",
    scoreEnabled: true,
    milestoneIndex: 1,
  };
  await installBallot(page, ballot);
  const vote = page.getByRole("button", { name: "Vote yes" });
  const score = page.getByRole("spinbutton");
  await expect(
    page.getByText("Milestone vote: M1", { exact: true }),
  ).toBeVisible();
  await score.fill("9");
  ballot.occurrenceStartedAt = "2026-08-29T11:00:00.000Z";
  ballot.milestoneIndex = 2;
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(
    page.getByText("Milestone vote: M2", { exact: true }),
  ).toBeVisible();
  await expect(score).toHaveValue("5");
  await expect(vote).toBeEnabled();
  ballot.votePassedAt = "2026-08-30T12:00:00.000Z";
  ballot.ordinaryVoteClosed = true;
  await page.clock.fastForward(8000);
  await expect(page.getByText(/The ordinary vote passed/)).toBeVisible();
  await expect(vote).toBeDisabled();
});

test("a same-ballot refresh preserves the local Chamber score", async ({
  page,
}) => {
  await page.clock.install();
  const ballot: ChamberProposalPageDto = {
    ...chamberPage,
    scoreEnabled: true,
    scoreLabel: "CM",
  };
  await installBallot(page, ballot);
  const score = page.getByRole("spinbutton");
  await score.fill("9");
  ballot.votes = { yes: 2, no: 1, abstain: 0 };
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.getByText("2 / 1 / 0", { exact: true })).toBeVisible();
  await expect(score).toHaveValue("9");
});

test("referendum detail uses the integer passing threshold", async ({
  page,
}) => {
  await installBallot(page, {
    ...chamberPage,
    voteKind: "referendum",
    voterLabel: "Human nodes",
    eligibleVoters: 600,
    activeGovernors: 600,
    engagedVoters: 500,
    engagedGovernors: 500,
    quorumNeeded: 199,
    attentionQuorum: 0.33,
    votes: { yes: 333, no: 167, abstain: 0 },
  });
  await expect(
    page.getByText("334 yes votes needed at current participation"),
  ).toBeVisible();
  await expect(page.getByText("500 / 199 human nodes")).toBeVisible();
});

test("a stale Chamber command identifies the viewed ballot and reloads after a conflict", async ({
  page,
}) => {
  await page.clock.install();
  const ballot: ChamberProposalPageDto = {
    ...chamberPage,
    voteKind: "milestone",
    milestoneIndex: 1,
  };
  await installBallot(page, ballot);
  await page.route("**/api/command", (route) => {
    ballot.milestoneIndex = 2;
    ballot.occurrenceStartedAt = "2026-08-29T11:00:00.000Z";
    return route.fulfill({
      status: 409,
      json: { error: { code: "stage_invalid", message: "Voting changed." } },
    });
  });
  const request = page.waitForRequest("**/api/command");
  await page.getByRole("button", { name: "Vote yes" }).click();
  expect((await request).postDataJSON().payload).toMatchObject({
    expectedActorAddress: other,
    expectedOccurrenceStartedAt: chamberPage.occurrenceStartedAt,
  });
  await expect(
    page.getByText("Milestone vote: M2", { exact: true }),
  ).toBeVisible();
});

test("referendum binds the ballot to the displayed wallet and honors a rejected session", async ({
  page,
}) => {
  const fixture = await installBallot(page, {
    ...chamberPage,
    voteKind: "referendum",
  });
  await page.route("**/api/command", (route) => {
    fixture.viewer = owner;
    return route.fulfill({
      status: 409,
      json: { error: { code: "session_wallet_changed" } },
    });
  });
  const request = page.waitForRequest("**/api/command");
  const vote = page.getByRole("button", { name: "Vote yes" });
  await vote.click();
  expect((await request).postDataJSON()).toMatchObject({
    type: "referendum.vote",
    payload: {
      expectedActorAddress: other,
      expectedOccurrenceStartedAt: chamberPage.occurrenceStartedAt,
    },
  });
  await expect(page.getByRole("alert")).toContainText(
    "Your vote was not recorded.",
  );
  await expect(vote).toBeDisabled();
});

test("referendum refreshes after expiry and keeps ordinary voting closed during veto", async ({
  page,
}) => {
  const ballot: ChamberProposalPageDto = {
    ...chamberPage,
    voteKind: "referendum",
  };
  await installBallot(page, ballot);
  await page.route("**/api/command", (route) => {
    ballot.ordinaryVoteClosed = true;
    ballot.timeLeft = "Ended";
    return route.fulfill({
      status: 409,
      json: { error: { code: "stage_closed", message: "Voting ended." } },
    });
  });
  const vote = page.getByRole("button", { name: "Vote yes" });
  await vote.click();
  await expect(page.getByText("Ended", { exact: true }).first()).toBeVisible();
  await expect(vote).toBeDisabled();
  ballot.timeLeft = "1d 00h";
  ballot.votePassedAt = "2026-08-28T11:00:00.000Z";
  await page.reload();
  await expect(vote).toBeDisabled();
});

for (const code of ["stage_closed", "vote_finalizing"] as const) {
  test(`Chamber controls and result text refresh after ${code}`, async ({
    page,
  }) => {
    const chamber = await installChamberPage(page, { viewer: other });
    const ballot: ChamberProposalPageDto = {
      ...chamberPage,
      viewerAddress: other,
      citizenVeto: {
        ...chamberPage.citizenVeto,
        available: true,
        viewer: { eligible: true, currentVote: null },
      },
    };
    await page.route(`**/api/proposals/${proposalId}/chamber`, (route) =>
      route.fulfill({ json: ballot }),
    );
    await page.route("**/api/command", async (route) => {
      ballot.ordinaryVoteClosed = true;
      ballot.timeLeft = "Ended";
      if (code === "vote_finalizing") {
        ballot.votePassedAt = "2026-08-26T09:00:00Z";
        ballot.voteFinalizesAt = "2026-08-27T09:00:00Z";
      }
      await route.fulfill({ status: 409, json: { error: { code } } });
    });
    await page.goto(chamber);
    const vote = page.getByRole("button", { name: "Vote no" });
    const veto = page.getByRole("button", {
      name: "Citizen veto",
      exact: true,
    });
    await expect(veto).toBeEnabled({ timeout: 15_000 });
    await vote.click();
    const message =
      code === "stage_closed"
        ? "Chamber voting has ended."
        : "The post-vote veto period has ended.";
    await expect(page.getByText(message, { exact: false })).toBeVisible();
    await expect(page.getByText(/The ordinary vote passed/)).toHaveCount(0);
    await expect(vote).toBeDisabled();
    await expect(veto).toBeDisabled();
  });
}

test("Chamber votes and scores follow the connected wallet", async ({
  page,
}) => {
  const fixture = { viewer: other };
  const chamber = await installChamberPage(page, fixture);
  const second = "hmrSecondWallet2222222222222222222222222222222222222222";
  const held = holdResponse();
  const path = `**/api/proposals/${proposalId}/chamber`;
  await page.route(path, async (route) => {
    const viewerAddress = fixture.viewer;
    if (viewerAddress === second) await held.pending;
    await route.fulfill({
      json: {
        ...chamberPage,
        viewerAddress,
        scoreEnabled: true,
        scoreLabel: "CM",
        viewerVote:
          viewerAddress === other
            ? { choice: "yes", score: 9, updatedAt: "2026-08-27T09:00:00Z" }
            : null,
      },
    });
  });
  await page.goto(chamber);
  const currentVote = page.getByText(/Your current vote/);
  await expect(currentVote).toContainText("Yes");
  await expect(page.getByRole("spinbutton")).toHaveValue("9");
  fixture.viewer = second;
  const request = page.waitForRequest(path);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await request;
  await expect(currentVote).toHaveCount(0);
  held.release();
  await expect(page.getByRole("spinbutton")).toHaveValue("5");
  await expect(currentVote).toHaveCount(0);

  let actor: string | undefined;
  await page.route("**/api/command", async (route) => {
    actor = route.request().postDataJSON().payload.expectedActorAddress;
    fixture.viewer = other;
    await route.fulfill({
      status: 409,
      json: { error: { code: "session_wallet_changed" } },
    });
  });
  await page.getByRole("button", { name: "Vote no" }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Your vote was not recorded.",
  );
  expect(actor).toBe(second);
  await expect(currentVote).toContainText("Yes");
});

test("a fast device clock cannot close grace or prevent a valid ballot", async ({
  page,
}) => {
  const start = Date.parse("2026-08-27T09:00:00Z");
  await page.clock.install({ time: new Date(start + 6 * 60_000) });
  const pool: PoolProposalPageDto = {
    ...poolPage,
    serverNow: new Date(start).toISOString(),
    currentStage: "pool",
    poolGraceEndsAt: new Date(start + 5 * 60_000).toISOString(),
    timeLeft: "5m",
  };
  await installProposalFixtures(page, {
    viewer: other,
    pool,
    onCommand() {
      pool.viewerVote = "up";
      pool.upvotes++;
    },
  });
  await page.goto(`/app/proposals/${proposalId}/pp`);
  await expect(page.getByRole("timer")).toHaveText(/^00:0[45]:/);
  await page.getByRole("button", { name: /Upvote/ }).click();
  const rules = page.getByRole("dialog", { name: "Pool rules" });
  await rules.getByRole("checkbox").check();
  await rules.getByRole("button", { name: "Confirm upvote" }).click();
  await expect(page.getByText("Your vote · Upvote")).toBeVisible();
  pool.serverNow = pool.poolGraceEndsAt!;
  pool.timeLeft = "Finalizing";
  await page.clock.fastForward(5 * 60_000);
  await expect(page.getByText(/voting paused/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Upvote|Downvote/ }),
  ).toHaveCount(0);
});

for (const stage of ["vote", "failed"] as const) {
  test(`an expanded Pool detects the current ${stage} stage after grace is cleared`, async ({
    page,
  }) => {
    const start = new Date("2026-08-27T09:00:00Z");
    await page.clock.install({ time: start });
    const pool: PoolProposalPageDto = {
      ...poolPage,
      currentStage: "pool",
      poolGraceEndsAt: new Date(start.getTime() + 60_000).toISOString(),
      timeLeft: "1m",
    };
    await installProposalFixtures(page, { viewer: other, pool });
    const item = graceListItem(pool, start);
    await page.route("**/api/proposals", (route) =>
      route.fulfill({ json: { items: [item] } }),
    );
    await page.route(`**/api/proposals/${proposalId}/chamber`, (route) =>
      route.fulfill({
        json: {
          ...poolPage,
          votes: { yes: 0, no: 0, abstain: 0 },
          quorumNeeded: 2,
          passingRule: "Two thirds",
        },
      }),
    );
    await page.goto("/app/proposals");
    const row = page.getByRole("button", { name: /Revision-safe policy/ });
    await expect(row).toBeVisible();
    if (stage === "failed") {
      await row.click();
      await expect(page.getByRole("timer")).toBeVisible();
    } else {
      await page.clock.fastForward(61_000);
    }
    pool.currentStage = stage;
    pool.poolGraceEndsAt = null;
    pool.timeLeft = "Not timed";
    item.stage = stage;
    item.summaryPill = stage === "failed" ? "Finished" : "Chamber vote";
    item.poolGraceEndsAt = null;
    item.href = `/app/proposals/${proposalId}/${stage === "failed" ? "finished" : "chamber"}`;
    if (stage === "vote") await row.click();
    else await page.clock.fastForward(31_000);
    if (stage === "vote")
      await expect(page.getByText("Vote snapshot")).toBeVisible();
    else await expect(row).toHaveCount(0);
    await expect(page.getByText(/Meeting both thresholds/)).toHaveCount(0);
  });
}

test("a Pool promotion refreshes expanded milestone details in the proposal list", async ({
  page,
}) => {
  const start = new Date("2026-08-27T09:00:00Z");
  await page.clock.install({ time: start });
  const pool: PoolProposalPageDto = {
    ...poolPage,
    currentStage: "pool",
    poolGraceEndsAt: new Date(start.getTime() + 60_000).toISOString(),
    timeLeft: "1m",
  };
  await installProposalFixtures(page, { viewer: other, pool });
  let milestone = 1;
  const item = graceListItem(pool, start);
  const reads: number[] = [];
  await page.route("**/api/proposals", (route) =>
    route.fulfill({
      json: {
        items: [
          item,
          {
            ...item,
            id: "another-policy",
            title: "Decision M" + milestone,
            stage: "vote",
            summaryPill: "Chamber vote",
            href: "/app/proposals/another-policy/chamber",
          },
        ],
      },
    }),
  );
  await page.route(`**/api/proposals/${proposalId}/chamber`, (route) =>
    route.fulfill({ json: chamberPage }),
  );
  await page.route("**/api/proposals/another-policy/chamber", (route) => {
    reads.push(milestone);
    return route.fulfill({
      json: {
        ...chamberPage,
        voteKind: "milestone",
        milestoneIndex: milestone,
        occurrenceStartedAt: new Date(
          start.getTime() + milestone * 60_000,
        ).toISOString(),
        votes:
          milestone === 1
            ? { yes: 2, no: 0, abstain: 0 }
            : { yes: 0, no: 2, abstain: 0 },
        timeLeft: milestone === 1 ? "1h 30m" : "4d 00h",
      },
    });
  });
  await page.goto("/app/proposals");
  await page.getByRole("button", { name: /Decision M1/ }).click();
  await expect(page.getByText("Yes 2", { exact: true })).toBeVisible();
  await page.clock.fastForward(61_000);
  milestone = 2;
  pool.currentStage = "vote";
  pool.poolGraceEndsAt = null;
  item.stage = "vote";
  item.poolGraceEndsAt = null;
  await page.getByRole("button", { name: /Revision-safe policy/ }).click();
  await page.getByRole("button", { name: /Decision M2/ }).click();
  await expect(page.getByText("No 2", { exact: true })).toBeVisible();
  await expect(page.getByText(/Total 2 · Time left 4d 00h/)).toBeVisible();
  expect(reads).toEqual([1, 2]);
});

test("a delayed final tally cannot redirect a viewer who has left the proposal", async ({
  page,
}) => {
  const start = new Date("2026-08-27T09:00:00Z");
  await page.clock.install({ time: start });
  const pool = {
    ...poolPage,
    poolGraceEndsAt: new Date(start.getTime() + 60_000).toISOString(),
    timeLeft: "1m",
  };
  await installProposalFixtures(page, { viewer: other, pool });
  await page.goto(`/app/proposals/${proposalId}/pp`);
  await expect(page.getByRole("timer")).toBeVisible();
  const status = `**/api/proposals/${proposalId}/status`;
  let release!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(status, async (route) => {
    await held;
    await route.fulfill({
      json: {
        ...statusFor("pool"),
        canonicalStage: "vote",
        canonicalRoute: `/app/proposals/${proposalId}/chamber`,
      },
    });
  });
  const pending = page.waitForRequest(status);
  await page.clock.fastForward(61_000);
  await pending;
  await page.locator('.sidebar__nav a[href="/app/proposals"]').first().click();
  await expect(
    page.getByText("Create proposal", { exact: true }),
  ).toBeVisible();
  const response = page.waitForResponse(status);
  release();
  await (await response).finished();
  await page.clock.runFor(250);
  await expect(page).toHaveURL("/app/proposals");
});

test("Urgent drops the expanded Pool when voting closes, then shows a reopened Pool on focus", async ({
  page,
}) => {
  const start = Date.parse("2026-08-27T09:00:00Z");
  await page.clock.install({ time: new Date(start) });
  const pool: PoolProposalPageDto = {
    ...poolPage,
    currentStage: "pool",
    poolGraceEndsAt: new Date(start + 30_000).toISOString(),
    timeLeft: "1m",
  };
  await installProposalFixtures(page, { viewer: other, pool });
  const opportunity = {
    occurrenceId: "pool:revision-safe-policy",
    proposalId,
    proposalTitle: pool.title,
    chamberId: "general",
    chamberTitle: "General",
    proposalStage: "pool",
    stage: "pool",
    state: "available",
    accountable: true,
    canBecomeAccountable: true,
    participated: false,
    openedAt: new Date(start - 2 * 86_400_000).toISOString(),
    accountableAt: new Date(start - 86_400_000).toISOString(),
    closedAt: null,
    exclusionReason: null,
    votingClosed: false,
  };
  await page.route("**/api/my-governance*", (route) =>
    route.fulfill({
      json: {
        myChamberIds: ["general"],
        opportunityAccounting: {
          onEraRoster: true,
          exposureSeconds: 86400,
          activeGovernorReason: "qualified_previous_era",
          pool: { raw: 1, accountable: 1, completed: 0, required: 1 },
          chamber: { raw: 0, accountable: 0, completed: 0, required: 0 },
          items: [opportunity],
          page: {
            offset: 0,
            limit: 50,
            total: 1,
            stage: null,
            state: "available",
          },
        },
      },
    }),
  );
  await page.goto("/app/feed");
  const row = page.getByRole("button", { name: /Revision-safe policy/ });
  await row.click();
  await expect(page.getByRole("timer")).toBeVisible();
  opportunity.votingClosed = true;
  pool.timeLeft = "Finalizing";
  await page.clock.fastForward(31_000);
  await expect(row).toHaveCount(0);
  opportunity.votingClosed = false;
  pool.poolGraceEndsAt = null;
  pool.timeLeft = "Not timed";
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await row.click();
  await expect(page.getByText(/Meeting both thresholds/)).toBeVisible();
  await expect(page.getByText(/The grace period has ended/)).toHaveCount(0);
});

test("a historical Pool view has no live voting or return controls", async ({
  page,
}) => {
  await installProposalFixtures(page, { viewer: owner, stage: "failed" });
  await page.goto(`/app/proposals/${proposalId}/pp?snapshotStage=pool`);
  await expect(page.getByText("Pool voting has ended.")).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Upvote|Downvote|Return to drafts/ }),
  ).toHaveCount(0);
});

test("the proposer returns a Proposal Pool entry through an explicit confirmation", async ({
  page,
}) => {
  let command: Record<string, unknown> | null = null;
  await installProposalFixtures(page, {
    viewer: owner,
    pool: {
      ...poolPage,
      poolGraceStartedAt: new Date().toISOString(),
      poolGraceEndsAt: new Date(Date.now() + 86400000).toISOString(),
    },
    onCommand: (body) => {
      command = body;
    },
  });

  await page.goto(`/app/proposals/${proposalId}/pp`);
  const trigger = page.getByRole("button", { name: "Return to drafts" });
  await expect(trigger).toBeVisible();
  await trigger.click();

  const dialog = page.getByRole("dialog", {
    name: "Return proposal to drafts",
  });
  await expect(
    dialog.getByRole("heading", { name: "Return to drafts?" }),
  ).toBeVisible();
  await expect(
    dialog.getByText("Existing votes and proposal history remain visible."),
  ).toBeVisible();
  await expect(
    dialog.getByText("The returned draft stays private until you publish it."),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Return to drafts" }).click();

  await expect(page).toHaveURL(
    (url) =>
      url.pathname === "/app/proposals/new" &&
      url.searchParams.get("draftId") === returnedDraftId,
  );
  expect(command).toMatchObject({
    type: "proposal.returnToDraft",
    payload: { proposalId },
  });
  expect(
    (command as { idempotencyKey?: string } | null)?.idempotencyKey,
  ).toBeTruthy();
});

async function submitWithdrawal(page: Page) {
  await page.goto(`/app/proposals/${proposalId}/pp`);
  await page.getByRole("button", { name: "Return to drafts" }).click();
  const command = page.waitForRequest("**/api/command");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Return to drafts" })
    .click();
  await command;
}

test("a pending withdrawal reports failure even after grace expires", async ({
  page,
}) => {
  const start = Date.parse("2026-08-27T09:00:00Z");
  await page.clock.install({ time: new Date(start) });
  await installProposalFixtures(page, {
    viewer: owner,
    pool: {
      ...poolPage,
      poolGraceEndsAt: new Date(start + 60_000).toISOString(),
    },
  });
  const held = holdResponse();
  await page.route("**/api/command", async (route) => {
    await held.pending;
    await route.fulfill({
      status: 409,
      json: { error: { code: "pool_grace_ended" } },
    });
  });
  await submitWithdrawal(page);
  await page.clock.fastForward(61_000);
  await expect(page.getByText(/voting paused/)).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  held.release();
  await expect(page.getByRole("alert")).toContainText(
    "before your proposal could be returned to drafts",
  );
  await expect(
    page.getByRole("button", { name: "Return to drafts" }),
  ).toHaveCount(0);
});

test("a status poll cannot intercept a successful return to the draft editor", async ({
  page,
}) => {
  await page.clock.install();
  await installProposalFixtures(page, { viewer: owner });
  const held = holdResponse();
  const poll = holdResponse();
  const statusPath = `**/api/proposals/${proposalId}/status`;
  // Hold a poll that started before the withdrawal as well as running a
  // timer during the request. Neither may redirect to Finished.
  await page.route(statusPath, async (route) => {
    await poll.pending;
    await route.fulfill({ json: statusFor("failed") });
  });
  await page.route("**/api/command", async (route) => {
    await held.pending;
    await route.fallback();
  });
  await submitWithdrawal(page);
  const response = page.waitForResponse(statusPath);
  poll.release();
  await (await response).finished();
  await page.clock.fastForward(8_000);
  await expect(page).toHaveURL(`/app/proposals/${proposalId}/pp`);
  held.release();
  await expect(page).toHaveURL(
    (url) => url.searchParams.get("draftId") === returnedDraftId,
  );
});

test("a delayed withdrawal success respects navigation away from the Pool", async ({
  page,
}) => {
  await page.clock.install();
  await installProposalFixtures(page, { viewer: owner });
  const held = holdResponse();
  await page.route("**/api/command", async (route) => {
    await held.pending;
    await route.fallback();
  });
  await submitWithdrawal(page);
  await page.evaluate(() => {
    history.pushState(null, "", "/app/proposals");
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  await expect(
    page.getByText("Create proposal", { exact: true }),
  ).toBeVisible();
  const response = page.waitForResponse("**/api/command");
  held.release();
  await (await response).finished();
  await page.clock.runFor(250);
  await expect(page).toHaveURL("/app/proposals");
});

test("a different viewer cannot see the Proposal Pool return action", async ({
  page,
}) => {
  await installProposalFixtures(page, { viewer: other });
  await page.goto(`/app/proposals/${proposalId}/pp`);
  await expect(
    page.getByRole("button", { name: "Return to drafts" }),
  ).toHaveCount(0);
});

test("only the proposer receives the returned-draft continuation on the public outcome", async ({
  page,
}) => {
  await installProposalFixtures(page, { viewer: owner, stage: "failed" });
  await page.goto(`/app/proposals/${proposalId}/finished`);
  await expect(
    page.getByText("Returned after chamber vote", { exact: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Continue editing" }),
  ).toHaveAttribute("href", `/app/proposals/new?draftId=${returnedDraftId}`);
});

test("a system referendum reopens directly with the unchanged decision after a retry", async ({
  page,
}) => {
  await installProposalFixtures(page, { viewer: owner, stage: "failed" });
  const outcome = `/app/proposals/${proposalId}/finished`;
  const referendum = `/app/proposals/${proposalId}/referendum`;
  const title = "Vortex legitimacy referendum";
  const draft = {
    id: returnedDraftId,
    systemReferendumId: proposalId,
    title,
    chamber: "General",
    summary: "Review legitimacy",
    updated: chamberPage.occurrenceStartedAt,
    publication: { status: "private" },
  };
  await page.route("**/api/proposals/drafts", (route) =>
    route.fulfill({ json: { items: [draft] } }),
  );
  await page.route(`**/api/proposals/drafts/${returnedDraftId}`, (route) =>
    route.fulfill({ json: draft }),
  );
  await page.route(`**/api/proposals/${proposalId}/finished`, (route) =>
    route.fulfill({
      json: {
        ...finishedPage,
        title,
        systemReferendum: true,
        resolutionKind: "citizen_veto_remand",
        terminalLabel: "Remanded for reconsideration",
        draftReturn: null,
      },
    }),
  );
  let reopened = false;
  await page.route(`**/api/proposals/${proposalId}/status`, (route) =>
    route.fulfill({
      json: {
        ...statusFor("pool"),
        canonicalStage: reopened ? "vote" : "failed",
        canonicalRoute: reopened ? referendum : outcome,
      },
    }),
  );
  await page.route(`**/api/proposals/${proposalId}/referendum`, (route) =>
    route.fulfill({
      json: {
        ...chamberPage,
        title,
        voteKind: "referendum",
        systemReferendum: true,
        voterLabel: "Human nodes",
      },
    }),
  );
  const held = holdResponse();
  const commands: unknown[] = [];
  await page.route("**/api/command", async (route) => {
    commands.push(route.request().postDataJSON());
    if (commands.length === 1)
      return route.fulfill({
        status: 503,
        json: { error: { message: "Temporary outage" } },
      });
    await held.pending;
    reopened = true;
    await route.fulfill({
      json: { ok: true, draftId: returnedDraftId, proposalId },
    });
  });
  await page.goto("/app/proposals/drafts");
  await expect(
    page.getByRole("link", { name: "Review referendum" }),
  ).toHaveAttribute("href", outcome);
  await expect(
    page.getByRole("link", { name: "Continue editing" }),
  ).toHaveCount(0);
  const reopen = page.getByRole("button", { name: "Reopen referendum" });
  for (const path of [
    `/app/proposals/drafts/${returnedDraftId}`,
    `/app/proposals/new?draftId=${returnedDraftId}`,
  ]) {
    await page.goto(path);
    await expect(page).toHaveURL(outcome);
    await expect(reopen).toBeVisible();
    await expect(
      page.getByRole("link", { name: /editing|resubmit/i }),
    ).toHaveCount(0);
  }
  expect(commands).toHaveLength(0);
  await reopen.click();
  await expect(page.getByText("Temporary outage")).toBeVisible();
  await reopen.click();
  await expect(page.getByRole("button", { name: "Reopening…" })).toBeDisabled();
  held.release();
  await expect(page).toHaveURL(referendum);
  await expect(page.getByRole("button", { name: "Vote yes" })).toBeEnabled();
  expect(commands).toHaveLength(2);
  expect(commands[0]).toEqual({
    type: "proposal.submitToPool",
    payload: { draftId: returnedDraftId },
    idempotencyKey: expect.any(String),
  });
  expect(commands[1]).toEqual(commands[0]);
});

for (const theme of ["sky", "light", "night", "fire"] as const) {
  for (const width of [390, 768, 1024, 1440]) {
    test(`return controls stay contained in ${theme} at ${width}px`, async ({
      page,
    }, testInfo) => {
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript((selectedTheme) => {
        localStorage.setItem("vortex.theme", selectedTheme);
      }, theme);
      await installProposalFixtures(page, { viewer: owner });
      await page.goto(`/app/proposals/${proposalId}/pp`);

      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      const trigger = page.getByRole("button", { name: "Return to drafts" });
      await expect(trigger).toBeVisible();
      const triggerBox = await trigger.boundingBox();
      expect(triggerBox).not.toBeNull();
      expect(triggerBox!.x).toBeGreaterThanOrEqual(0);
      expect(triggerBox!.x + triggerBox!.width).toBeLessThanOrEqual(width);

      await trigger.click();
      const dialog = page.getByRole("dialog", {
        name: "Return proposal to drafts",
      });
      await expect(dialog).toBeVisible();
      const dialogBox = await dialog.boundingBox();
      expect(dialogBox).not.toBeNull();
      expect(dialogBox!.x).toBeGreaterThanOrEqual(0);
      expect(dialogBox!.x + dialogBox!.width).toBeLessThanOrEqual(width);

      await page.screenshot({
        path: testInfo.outputPath(
          `proposal-draft-return-${theme}-${width}.png`,
        ),
        fullPage: true,
      });
    });
  }
}

test("the triggering node can vote in a system referendum but cannot cast the author’s veto", async ({
  page,
}) => {
  await installBallot(page, {
    ...chamberPage,
    voteKind: "referendum",
    systemReferendum: true,
    proposerId: other,
    citizenVeto: {
      ...chamberPage.citizenVeto,
      available: true,
      viewer: { eligible: true, currentVote: null },
    },
  });
  const vote = page.getByRole("button", { name: "Vote yes" });
  await expect(vote).toBeEnabled();
  await expect(
    page.getByRole("button", { name: "Citizen veto", exact: true }),
  ).toBeDisabled();
  const request = page.waitForRequest("**/api/command");
  await vote.click();
  expect((await request).postDataJSON()).toMatchObject({
    type: "referendum.vote",
    payload: { choice: "yes", expectedActorAddress: other },
  });
});

for (const voteKind of ["chamber", "referendum"] as const) {
  test(`${voteKind} recovers from a saved vote followed by a failed detail read`, async ({
    page,
  }) => {
    await page.clock.install();
    const ballot: ChamberProposalPageDto = {
      ...chamberPage,
      voteKind,
      votes: { yes: 1, no: 0, abstain: 0 },
      viewerVote: {
        choice: "yes",
        score: null,
        updatedAt: chamberPage.occurrenceStartedAt,
      },
    };
    await installBallot(page, ballot);
    const vote = page.getByRole("button", { name: "Vote no" });
    await expect(vote).toBeEnabled();
    await expect(page.getByText("1 / 0 / 0", { exact: true })).toBeVisible();
    let writes = 0;
    await page.route("**/api/command", (route) => {
      writes++;
      ballot.votes = { yes: 0, no: 1, abstain: 0 };
      ballot.viewerVote = {
        choice: "no",
        score: null,
        updatedAt: chamberPage.occurrenceStartedAt,
      };
      return route.fulfill({
        json: {
          ok: true,
          type: voteKind + ".vote",
          proposalId,
          choice: "no",
          counts: ballot.votes,
        },
      });
    });
    await page.route(
      `**/api/proposals/${proposalId}/${voteKind}`,
      (route) =>
        route.fulfill({
          status: 503,
          json: { error: { message: "Refresh unavailable" } },
        }),
      { times: 1 },
    );
    await vote.click();
    await expect(
      page.getByText(/Your vote was recorded. Retrying/),
    ).toBeVisible();
    await expect(page.getByText(/Your current vote: Yes/)).toHaveCount(0);
    await expect(vote).toHaveCount(0);
    await page.clock.fastForward(8000);
    await expect(page.getByText("0 / 1 / 0", { exact: true })).toBeVisible();
    await expect(vote).toBeEnabled();
    expect(writes).toBe(1);
  });

  test(`${voteKind} refreshes expired embedded veto controls and binds veto commands`, async ({
    page,
  }) => {
    await page.clock.install();
    const ballot: ChamberProposalPageDto = {
      ...chamberPage,
      voteKind,
      votePassedAt: "2026-08-28T11:00:00.000Z",
      voteFinalizesAt: "2026-08-29T11:00:00.000Z",
      ordinaryVoteClosed: true,
      vetoWindowClosed: false,
      timeLeft: "1m",
      citizenVeto: {
        ...chamberPage.citizenVeto,
        available: true,
        viewer: { eligible: true, currentVote: null },
      },
    };
    await installBallot(page, ballot);
    await expect(
      page.getByText(/Earlier veto votes still count/),
    ).toBeVisible();
    const veto = page.getByRole("button", {
      name: "Citizen veto",
      exact: true,
    });
    await expect(veto).toBeEnabled();
    ballot.vetoWindowClosed = true;
    ballot.timeLeft = "Ended";
    await page.clock.fastForward(8000);
    await expect(
      page.getByText("Ended", { exact: true }).first(),
    ).toBeVisible();
    await expect(veto).toBeDisabled();
    ballot.vetoWindowClosed = false;
    ballot.timeLeft = "1m";
    await page.reload();
    await expect(veto).toBeEnabled();
    await page.route("**/api/command", (route) => {
      ballot.vetoWindowClosed = true;
      ballot.timeLeft = "Ended";
      return route.fulfill({
        status: 409,
        json: {
          error: { code: "stage_closed", message: "Veto window ended." },
        },
      });
    });
    const request = page.waitForRequest("**/api/command");
    await veto.click();
    expect((await request).postDataJSON()).toMatchObject({
      type: "veto.citizen.vote",
      payload: {
        proposalId,
        choice: "veto",
        expectedActorAddress: other,
        expectedOccurrenceStartedAt: ballot.occurrenceStartedAt,
      },
    });
    await expect(
      page.getByText("Ended", { exact: true }).first(),
    ).toBeVisible();
    await expect(veto).toBeDisabled();
  });
}

for (const kind of ["citizen", "chamber"] as const) {
  test(`${kind} veto tracks the displayed wallet and milestone through conflicts`, async ({
    page,
  }) => {
    await page.clock.install();
    const second = "hmrSecondWallet2222222222222222222222222222222222222222";
    const fixture = { viewer: other };
    await installProposalFixtures(page, fixture);
    const voteRoute = `/app/proposals/${proposalId}/chamber`;
    let milestone = 1;
    let closed = false;
    let choice = "keep";
    let timeLeft = "1h 00m";
    let holdDetail = false;
    const reading = holdResponse();
    const detail = holdResponse();
    const opened = () =>
      milestone === 1
        ? chamberPage.occurrenceStartedAt
        : "2026-09-01T10:00:00.000Z";
    await page.route(`**/api/proposals/${proposalId}/status`, (route) =>
      route.fulfill({
        json: {
          ...statusFor("pool"),
          canonicalStage: "vote",
          canonicalRoute: voteRoute,
          updatedAt: opened(),
          pendingMilestoneIndex: milestone,
          vetoWindowClosed: closed,
          votePassedAt: null,
        },
      }),
    );
    await page.route(
      `**/api/proposals/${proposalId}/${kind}-veto`,
      async (route) => {
        const viewer = {
          eligible: true,
          currentVote: fixture.viewer === other ? choice : null,
        };
        const currentTime = timeLeft;
        if (holdDetail) {
          holdDetail = false;
          reading.release();
          await detail.pending;
        }
        return route.fulfill({
          json: {
            ...poolPage,
            voteRoute,
            title: `Milestone M${milestone}`,
            votePassedAt: null,
            vetoWindowClosed: closed,
            timeLeft: closed ? "Ended" : currentTime,
            viewerAddress: fixture.viewer,
            occurrenceStartedAt: opened(),
            milestoneIndex: milestone,
            viewer,
            eligibleCitizens: 4,
            vetoNeeded: 2,
            quorumNeeded: 1,
            votes: { veto: 0, keep: 1 },
            attemptsUsed: 0,
            attemptsRemaining: 2,
            activeChambers: 1,
            chamberThreshold: 1,
            vetoingChambers: 0,
            chambers: [
              {
                chamberId: "general",
                chamberTitle: "General",
                eligibleVoters: 4,
                quorumNeeded: 1,
                vetoNeeded: 1,
                votes: { veto: 0, keep: 1, abstain: 0 },
                delegation: {
                  source: "snapshot",
                  snapshotCapturedAt: opened(),
                },
                viewer,
              },
            ],
          },
        });
      },
    );
    await page.goto(`/app/proposals/${proposalId}/${kind}-veto`);
    const veto = page.getByRole("button", { name: "Veto", exact: true });
    await expect(page.getByRole("button", { name: "Keep cast" })).toBeVisible();
    if (kind === "chamber") {
      await expect(page.getByText("Two-thirds", { exact: true })).toBeVisible();
      await expect(
        page.getByText(/Only chambers with at least one eligible voter count/),
      ).toBeVisible();
    }
    // A recast in another tab changes neither stage nor occurrence.
    choice = "veto";
    timeLeft = "5m";
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await expect(page.getByRole("button", { name: "Veto cast" })).toBeVisible();
    await expect(page.getByText("5m", { exact: true }).first()).toBeVisible();
    choice = "keep";
    timeLeft = "4m";
    await page.clock.fastForward(36_000);
    await expect(page.getByRole("button", { name: "Keep cast" })).toBeVisible();
    await expect(page.getByText("4m", { exact: true }).first()).toBeVisible();
    // A detail read that started before focus still contains Keep. Once
    // that request finishes the page must fetch the newer recast immediately.
    holdDetail = true;
    await page.clock.fastForward(36_000);
    await reading.pending;
    choice = "veto";
    timeLeft = "3m";
    const status = page.waitForResponse(
      `**/api/proposals/${proposalId}/status`,
    );
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await (await status).finished();
    await page.clock.fastForward(8000);
    detail.release();
    await expect(page.getByRole("button", { name: "Veto cast" })).toBeVisible();
    await expect(page.getByText("3m", { exact: true }).first()).toBeVisible();
    choice = "keep";
    fixture.viewer = second;
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await expect(
      page.getByRole("button", { name: "Keep", exact: true }),
    ).toBeEnabled();
    milestone = 2;
    await page.clock.fastForward(8000);
    await expect(page.getByText(/Milestone M2 —/)).toBeVisible();
    await page.route(
      "**/api/command",
      (route) => {
        fixture.viewer = other;
        return route.fulfill({
          status: 409,
          json: { error: { code: "session_wallet_changed" } },
        });
      },
      { times: 1 },
    );
    const request = page.waitForRequest("**/api/command");
    await veto.click();
    expect((await request).postDataJSON()).toMatchObject({
      type: `veto.${kind}.vote`,
      payload: {
        proposalId,
        choice: "veto",
        expectedActorAddress: second,
        expectedOccurrenceStartedAt: opened(),
      },
    });
    await expect(page.getByRole("alert")).toContainText(
      "Your vote was not recorded.",
    );
    await expect(page.getByRole("button", { name: "Keep cast" })).toBeVisible();
    await page.route("**/api/command", (route) => {
      closed = true;
      return route.fulfill({
        status: 409,
        json: { error: { code: "stage_closed" } },
      });
    });
    await veto.click();
    await expect(
      page.getByText("Ended", { exact: true }).first(),
    ).toBeVisible();
    await expect(veto).toBeDisabled();
  });
}

test("a timeline vote snapshot displays the recorded milestone without a live ballot", async ({
  page,
}) => {
  await installBallot(page, {
    ...chamberPage,
    voteKind: "milestone",
    milestoneIndex: 2,
  });
  const items = [0, 1].map((milestoneIndex) => ({
    id: `history ${milestoneIndex}`,
    title: `Recorded decision M${milestoneIndex}`,
    timestamp: "2026-08-01T00:00:00.000Z",
    snapshot: {
      fromStage: "vote",
      toStage: "build",
      milestoneIndex,
      metrics: [{ label: "Yes votes", value: String(milestoneIndex + 2) }],
    },
  }));
  await page.route(`**/api/proposals/${proposalId}/timeline`, (route) =>
    route.fulfill({ json: { items } }),
  );
  await page.reload();
  await expect(page.getByRole("button", { name: "Vote no" })).toBeEnabled();
  await page.getByRole("link", { name: "Open vote snapshot" }).last().click();
  await expect(page.getByText("Recorded decision M1")).toBeVisible();
  await expect(page.getByText("Recorded decision M0")).toHaveCount(0);
  await expect(page.getByText("Yes votes: 3")).toBeVisible();
  await expect(page.getByRole("button", { name: "Vote no" })).toHaveCount(0);
  await page.goto(`/app/proposals/${proposalId}/chamber?snapshotStage=vote`);
  await expect(page.getByText("Recorded decision M0")).toBeVisible();
  await expect(page.getByRole("button", { name: "Vote no" })).toHaveCount(0);
});
