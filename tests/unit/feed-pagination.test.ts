import { expect, test } from "@rstest/core";
import { loadFeedViewer, loadUrgentFeed } from "../../src/lib/feedUrgent";
import { groupFeedItems } from "../../src/lib/feedUi";
import type {
  FeedItemDto,
  GovernorOpportunityAccountingDto,
} from "../../src/types/api";

const viewer = "feed-pagination-viewer";
const input = {
  address: viewer,
  chambers: ["general"],
  limit: 6,
  governorOpportunities: null,
};

function event(index: number): FeedItemDto {
  return {
    id: `review-${index}`,
    title: `Project ${index}`,
    summary: "Review this project.",
    summaryPill: "Formation",
    meta: "Formation",
    stage: "build",
    actionable: true,
    proposerId: viewer,
    href: `/app/proposals/project-${index}/formation`,
    timestamp: new Date(Date.UTC(2026, 9, 2, 0, index)).toISOString(),
  };
}

async function withApi(
  respond: (url: URL) => unknown,
  run: (requests: URL[]) => Promise<void>,
) {
  const original = globalThis.fetch;
  const requests: URL[] = [];
  globalThis.fetch = async (request) => {
    const url = new URL(String(request), "https://pagination.test");
    requests.push(url);
    return new Response(JSON.stringify(respond(url)), {
      headers: { "content-type": "application/json" },
    });
  };
  try {
    await run(requests);
  } finally {
    globalThis.fetch = original;
  }
}

test("urgent pagination reveals buffered records without duplicate network requests", async () => {
  const items = Array.from({ length: 20 }, (_, index) => event(index));
  await withApi(
    (url) => ({
      items: url.searchParams.get("stage") === "build" ? items : [],
    }),
    async (requests) => {
      let page = await loadUrgentFeed(input);
      expect(page.items).toHaveLength(6);
      expect(page.hasMore).toBe(true);
      for (const limit of [12, 18, 24]) {
        page = await loadUrgentFeed({
          ...input,
          limit,
          continuation: page.continuation!,
        });
        expect(page.items).toHaveLength(Math.min(limit, 20));
      }
      expect(requests).toHaveLength(5);
      expect(page.hasMore).toBe(false);
      expect(page.continuation).toBe(null);
      expect(new Set(page.items.map((item) => item.id)).size).toBe(20);
    },
  );
});

test("urgent continuation retains each stream's original scope and cursor", async () => {
  await withApi(
    (url) => {
      if (!url.searchParams.has("stage"))
        return {
          items: url.searchParams.has("cursor")
            ? [event(1), event(2)]
            : [{ ...event(0), actionable: false }],
          nextCursor: url.searchParams.has("cursor")
            ? null
            : "next-general-page",
        };
      return { items: [] };
    },
    async (requests) => {
      const initial = await loadUrgentFeed(input);
      expect(initial.items).toHaveLength(0);
      expect(initial.hasMore).toBe(true);
      const next = await loadUrgentFeed({
        ...input,
        limit: 12,
        continuation: initial.continuation!,
      });
      expect(next.items).toHaveLength(2);
      expect(next.hasMore).toBe(false);
      const request = requests.find((url) => url.searchParams.has("cursor"))!;
      expect(request.searchParams.get("cursor")).toBe("next-general-page");
      expect(request.searchParams.get("chambers")).toBe("general");
      expect(request.searchParams.get("excludeStages")).toBe("system");
    },
  );
});

function accounting(offset: number): GovernorOpportunityAccountingDto {
  return {
    onEraRoster: true,
    exposureSeconds: 86400,
    activeGovernorReason: "missed_pool_requirement",
    pool: { raw: 4, accountable: 4, completed: 0, required: 4 },
    chamber: { raw: 0, accountable: 0, completed: 0, required: 0 },
    items: [offset, offset + 1].map((index) => ({
      occurrenceId: `policy-${index}:pool`,
      proposalId: `policy-${index}`,
      proposalTitle: `Policy ${index}`,
      chamberId: "general",
      chamberTitle: "General",
      proposalStage: "pool",
      stage: "pool",
      state: "available",
      accountable: true,
      canBecomeAccountable: true,
      participated: false,
      openedAt: new Date(Date.UTC(2026, 9, 2, 0, index)).toISOString(),
      accountableAt: "2026-10-03T00:00:00.000Z",
      closedAt: null,
      exclusionReason: null,
    })),
    page: { offset, limit: 2, total: 4, stage: null, state: "available" },
  };
}

test("urgent pagination caps the filtered, deduplicated result", async () => {
  const items = [
    event(3),
    event(3),
    { ...event(2), actionable: false },
    event(1),
    event(0),
  ];
  await withApi(
    () => ({ items }),
    async () => {
      const page = await loadUrgentFeed({ ...input, limit: 2 });
      expect(page.items).toEqual([event(3), event(1)]);
      expect(page.hasMore).toBe(true);
      expect((await loadUrgentFeed({ ...input, limit: 0 })).items).toEqual([]);
    },
  );
});

for (const active of [true, false]) {
  test(`urgent ballots use the personal ledger and referendum events with Active status ${active}`, async () => {
    const referendum = {
      ...event(3),
      stage: "vote",
      href: "/app/proposals/question/referendum",
    };
    const ordinary = {
      ...event(4),
      stage: "vote",
      href: "/app/proposals/ordinary/chamber",
    };
    await withApi(
      (url) => {
        if (url.pathname === "/api/my-governance")
          return {
            viewerAddress: viewer,
            rollup: { isActiveNextEra: active },
            opportunityAccounting: accounting(0),
          };
        return { items: [ordinary, referendum] };
      },
      async (requests) => {
        const info = await loadFeedViewer(viewer, true);
        const page = await loadUrgentFeed({ ...input, ...info });
        expect(page.items.map((row) => row.title)).toEqual([
          "Project 3",
          "Policy 1",
          "Policy 0",
        ]);
        expect(
          requests.some((url) => url.pathname.startsWith("/api/humans/")),
        ).toBe(false);
      },
    );
  });
}

test("an unconfirmed opening roster creates no urgent targets or pagination requests", async () => {
  const data = { ...accounting(0), onEraRoster: undefined };
  await withApi(
    () => ({ items: [] }),
    async (requests) => {
      for (const forBadge of [true, false]) {
        const page = await loadUrgentFeed({
          ...input,
          governorOpportunities: data,
          forBadge,
        });
        expect(page.items).toHaveLength(0);
        expect(page.hasMore).toBe(false);
      }
      expect(
        requests.some((url) => url.pathname === "/api/my-governance"),
      ).toBe(false);
    },
  );
});

test("urgent continuation includes later verified opportunities", async () => {
  await withApi(
    (url) =>
      url.pathname === "/api/my-governance"
        ? {
            opportunityAccounting: accounting(
              Number(url.searchParams.get("opportunityOffset")),
            ),
          }
        : { items: [] },
    async (requests) => {
      const initial = await loadUrgentFeed({
        ...input,
        governorOpportunities: accounting(0),
      });
      expect(initial.items).toHaveLength(2);
      const next = await loadUrgentFeed({
        ...input,
        limit: 12,
        governorOpportunities: accounting(0),
        continuation: initial.continuation!,
      });
      expect(next.items).toHaveLength(4);
      expect(groupFeedItems(next.items)).toHaveLength(1);
      expect(groupFeedItems(next.items)[0]?.items).toHaveLength(4);
      expect(next.hasMore).toBe(false);
      const request = requests.find(
        (url) => url.pathname === "/api/my-governance",
      )!;
      expect(request.searchParams.get("opportunityOffset")).toBe("2");
      expect(request.searchParams.get("opportunityState")).toBe("available");
    },
  );
});

test("the badge counts categories, preserving referendum and Formation events as separate actions", async () => {
  const data = accounting(0);
  data.pool = {
    raw: 2,
    accountable: 0,
    required: 0,
    completed: 0,
    pending: 2,
    pendingCompleted: 0,
  };
  data.chamber = {
    raw: 1,
    accountable: 1,
    required: 1,
    completed: 0,
    pending: 0,
  };
  data.items = [
    ...data.items.map((row) => ({ ...row, accountable: false })),
    { ...accounting(2).items[0], stage: "vote", proposalStage: "vote" },
  ];
  data.page = { ...data.page, total: 3, limit: 50 };
  const referendum = {
    ...event(4),
    stage: "vote",
    href: "/app/proposals/r/referendum",
  };
  await withApi(
    () => ({ items: [referendum, event(3)] }),
    async () => {
      const request = { ...input, governorOpportunities: data };
      const page = await loadUrgentFeed(request);
      const groups = groupFeedItems(page.items);
      expect(groups.map((group) => group.need?.stage)).toEqual([
        undefined,
        undefined,
        "vote",
        "pool",
      ]);
      expect(groups[3]?.items.map((row) => row.href)).toEqual([
        "/app/proposals/policy-1/pp",
        "/app/proposals/policy-0/pp",
      ]);
      expect(groups[3]?.need).toMatchObject({
        remaining: 1,
        currentRemaining: 0,
      });
      const badge = await loadUrgentFeed({
        ...request,
        limit: 4,
        forBadge: true,
      });
      expect(badge.items).toHaveLength(4);
      expect(badge.hasMore).toBe(false);
    },
  );
});

test("a covered pending target requires no urgent prompt or extra page for optional backups", async () => {
  const due = "2026-10-03T00:00:00.000Z";
  function pendingPage(offset: number) {
    const data = accounting(offset);
    data.pool = {
      raw: 2,
      accountable: 0,
      completed: 0,
      required: 0,
      pending: 2,
      pendingCompleted: 1,
      lastPendingShortfallAt: due,
    };
    data.chamber.pending = 0;
    data.items = [
      {
        ...data.items[0]!,
        accountable: false,
        participated: offset === 0,
        accountableAt: offset === 0 ? "2026-10-03T06:00:00.000Z" : due,
      },
    ];
    data.page = { ...data.page, limit: 1, total: 2 };
    return data;
  }
  await withApi(
    (url) =>
      url.pathname === "/api/my-governance"
        ? {
            opportunityAccounting: pendingPage(
              Number(url.searchParams.get("opportunityOffset")),
            ),
          }
        : { items: [] },
    async (requests) => {
      const first = await loadUrgentFeed({
        ...input,
        governorOpportunities: pendingPage(0),
      });
      expect(first.items).toEqual([]);
      expect(first.hasMore).toBe(false);
      expect(
        requests.some((url) => url.pathname === "/api/my-governance"),
      ).toBe(false);
    },
  );
});

test("the urgent feed rejects another wallet's first page and continuation", async () => {
  await withApi(
    (url) =>
      url.pathname === "/api/my-governance"
        ? { viewerAddress: "new-wallet", opportunityAccounting: accounting(2) }
        : { items: [] },
    async () => {
      await expect(loadFeedViewer(viewer, true)).rejects.toThrow(
        "wallet changed",
      );
      const initial = await loadUrgentFeed({
        ...input,
        governorOpportunities: accounting(0),
      });
      await expect(
        loadUrgentFeed({ ...input, continuation: initial.continuation! }),
      ).rejects.toThrow("wallet changed");
    },
  );
});

test("an exact full urgent page does not advertise nonexistent records", async () => {
  await withApi(
    (url) => ({
      items:
        url.searchParams.get("stage") === "build"
          ? Array.from({ length: 6 }, (_, i) => event(i))
          : [],
    }),
    async () => {
      const page = await loadUrgentFeed(input);
      expect(page.items).toHaveLength(6);
      expect(page.hasMore).toBe(false);
    },
  );
});

test("urgent pagination rechecks buffered votes against the latest category totals", async () => {
  const nextPage = accounting(2);
  nextPage.pool = { raw: 6, accountable: 6, completed: 2, required: 2 };
  await withApi(
    (url) =>
      url.pathname === "/api/my-governance"
        ? { opportunityAccounting: nextPage }
        : { items: [] },
    async () => {
      const initial = await loadUrgentFeed({
        ...input,
        governorOpportunities: accounting(0),
      });
      expect(initial.items).toHaveLength(2);
      const next = await loadUrgentFeed({
        ...input,
        governorOpportunities: accounting(0),
        continuation: initial.continuation!,
      });
      expect(next.items).toHaveLength(0);
      expect(next.hasMore).toBe(false);
    },
  );
});

test("a stalled source cursor fails explicitly without mutating retry state", async () => {
  await withApi(
    (url) => ({
      items: [],
      nextCursor:
        url.searchParams.get("stage") === "faction" ? "stalled" : null,
    }),
    async () => {
      const page = await loadUrgentFeed(input);
      await expect(
        loadUrgentFeed({
          ...input,
          limit: 12,
          continuation: page.continuation!,
        }),
      ).rejects.toThrow("could not advance");
      const streams = page.continuation!.streams;
      expect(streams[streams.length - 1].cursor).toBe("stalled");
    },
  );
});

for (const [poolDone, chamberDone, expected] of [
  [25, 0, ["vote"]],
  [24, 0, ["vote", "pool"]],
  [24, 1, ["pool"]],
] as const) {
  test(`badge counts ${expected.join(" and ")} across 50 Pool options and a later Chamber ballot`, async () => {
    const first = accounting(0);
    first.pool = {
      raw: 75,
      accountable: 75,
      required: 25,
      completed: poolDone,
      pending: 0,
    };
    first.chamber = {
      raw: 1,
      accountable: 1,
      required: 1,
      completed: chamberDone,
      pending: 0,
    };
    first.page = { ...first.page, total: 51, limit: 50 };
    first.items = Array.from({ length: 50 }, (_, i) => accounting(i).items[0]);
    const second: GovernorOpportunityAccountingDto = {
      ...first,
      page: { ...first.page, offset: 50 },
      items: [
        { ...accounting(50).items[0], stage: "vote", proposalStage: "vote" },
      ],
    };
    await withApi(
      (url) =>
        url.pathname === "/api/my-governance"
          ? {
              opportunityAccounting:
                url.searchParams.get("opportunityOffset") === "50"
                  ? second
                  : first,
            }
          : { items: [] },
      async (requests) => {
        const badge = await loadUrgentFeed({
          ...input,
          limit: 30,
          forBadge: true,
          governorOpportunities: first,
        });
        expect(badge.items.map((row) => row.stage)).toEqual(expected);
        expect(badge.hasMore).toBe(false);
        expect(
          requests.filter((url) => url.pathname === "/api/feed"),
        ).toHaveLength(5);
        expect(
          requests.filter((url) => url.pathname === "/api/my-governance"),
        ).toHaveLength(chamberDone ? 0 : 1);
      },
    );
  });
}

test("urgent continuations replace old opportunities after rollover even with equal totals", async () => {
  let era = "8";
  await withApi(
    (url) => {
      if (url.pathname !== "/api/my-governance") return { items: [] };
      const offset = Number(url.searchParams.get("opportunityOffset"));
      const page = accounting(offset);
      page.items = page.items.map((row) => ({
        ...row,
        proposalTitle: `Era ${era}`,
      }));
      return { eraActivity: { era }, opportunityAccounting: page };
    },
    async (requests) => {
      const info = await loadFeedViewer(viewer, true);
      const result = await loadUrgentFeed({ ...input, ...info });
      era = "9";
      const fresh = await loadUrgentFeed({
        ...input,
        ...info,
        continuation: result.continuation!,
      });
      expect(fresh.items.map((row) => row.title)).toEqual(["Era 9", "Era 9"]);
      expect(
        requests
          .filter((url) => url.pathname === "/api/my-governance")
          .map((url) => url.searchParams.get("opportunityOffset")),
      ).toEqual([null, "2", "0"]);
    },
  );
});
