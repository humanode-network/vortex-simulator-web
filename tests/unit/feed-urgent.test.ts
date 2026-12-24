import { test, expect } from "@rstest/core";

import {
  factionIdFromHref,
  hasFinishedRoute,
  isUrgentItemInteractable,
  normalizeAppHref,
  proposalIdFromHref,
  toLimitedUrgentItems,
  toGovernorAwareUrgentItems,
  toUrgentItems,
  urgentEntityKey,
} from "../../src/lib/feedUi";
import type { FeedItemDto } from "../../src/types/api";

const genericAddress = "5C62Ck4UrFPiBtoCmeSrgF7x9yv9mn38446dhCpsi2mLHiFT";
const canonicalAddress = "hmnVXRhJsFLh5CbdxZNrn5Lu6FR2nDacxgSLrsVoyoW9ERXAP";

const buildItem: FeedItemDto = {
  id: "feed:build",
  title: "Build action",
  meta: "Formation",
  stage: "build",
  summary: "Build action",
  summaryPill: "Build",
  timestamp: "2026-01-01T00:00:00.000Z",
  href: "/app/proposals/build/formation",
  actionable: true,
  proposerId: canonicalAddress,
};

test("urgent build feed actionability resolves same-key proposer variants", () => {
  expect(isUrgentItemInteractable(buildItem, false, genericAddress)).toBe(true);
  expect(isUrgentItemInteractable(buildItem, false, "hmptest-other")).toBe(
    false,
  );
});

test("feed href helpers normalize app routes and extract entity ids", () => {
  expect(normalizeAppHref("/proposals/p1/pp")).toBe("/app/proposals/p1/pp");
  expect(normalizeAppHref("/app/factions/f1/threads/t1")).toBe(
    "/app/factions/f1?thread=t1",
  );
  expect(proposalIdFromHref("/app/proposals/p1/chamber?x=1")).toBe("p1");
  expect(
    hasFinishedRoute("/app/proposals/finished-products-bbcc/chamber"),
  ).toBe(false);
  expect(hasFinishedRoute("/proposals/p1/finished#result")).toBe(true);
  expect(factionIdFromHref("/app/factions/f1")).toBe("f1");
});

test("a title beginning with Referendum cannot create unverified Urgent prompts", () => {
  const ordinary: FeedItemDto[] = [
    {
      ...buildItem,
      stage: "pool",
      href: "/app/proposals/referendum-guide-001/pp",
    },
    {
      ...buildItem,
      stage: "vote",
      href: "/proposals/referendum-guide-002/chamber",
    },
    {
      ...buildItem,
      stage: "vote",
      href: "/proposals/p3/chamber?from=/referendum",
    },
  ];
  const referendum: FeedItemDto = {
    ...buildItem,
    stage: "vote",
    href: "/app/proposals/p4/referendum?from=feed",
  };
  expect(toUrgentItems(ordinary, false)).toEqual([]);
  for (const isGovernorActive of [true, false]) {
    expect(
      toGovernorAwareUrgentItems({
        eventItems: [...ordinary, referendum],
        verifiedOpportunityItems: [],
        isGovernorActive,
        limit: 10,
      }),
    ).toEqual([referendum]);
  }
});

test("urgent feed dedupes by entity and keeps newest item", () => {
  const older: FeedItemDto = {
    ...buildItem,
    id: "old",
    href: "/app/proposals/p1/pp",
    stage: "pool",
    timestamp: "2026-01-01T00:00:00.000Z",
  };
  const newer: FeedItemDto = {
    ...older,
    id: "new",
    timestamp: "2026-01-02T00:00:00.000Z",
  };

  expect(urgentEntityKey(older)).toBe("proposal:p1");
  expect(toUrgentItems([older, newer], true)).toEqual([newer]);
});

test("limited urgent feed caps the filtered deduped result", () => {
  const items: FeedItemDto[] = Array.from({ length: 4 }, (_, index) => ({
    ...buildItem,
    id: `item-${index}`,
    href: `/app/proposals/p${index}/pp`,
    stage: "pool",
    timestamp: `2026-01-0${index + 1}T00:00:00.000Z`,
  }));

  expect(toLimitedUrgentItems(items, true, undefined, 2)).toHaveLength(2);
  expect(toLimitedUrgentItems(items, true, undefined, 0)).toEqual([]);
});

test("urgent feed uses verified opportunities instead of generic governance cards", () => {
  const genericPool: FeedItemDto = {
    ...buildItem,
    id: "generic-pool",
    title: "Proposal the viewer authored",
    stage: "pool",
    href: "/app/proposals/authored/pp",
  };
  const referendum: FeedItemDto = {
    ...genericPool,
    id: "referendum",
    title: "Legitimacy referendum",
    href: "/app/proposals/referendum/referendum",
  };
  const verified: FeedItemDto = {
    ...genericPool,
    id: "governor-opportunity:eligible:pool:opened",
    title: "Eligible proposal",
    href: "/app/proposals/eligible/pp",
    timestamp: "2026-01-03T00:00:00.000Z",
  };

  const items = toGovernorAwareUrgentItems({
    eventItems: [genericPool, referendum],
    verifiedOpportunityItems: [verified],
    isGovernorActive: false,
    limit: 10,
  });

  expect(items.map((item) => item.id)).toEqual([
    "governor-opportunity:eligible:pool:opened",
    "referendum",
  ]);
});
