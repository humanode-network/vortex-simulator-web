import { expect, test } from "@rstest/core";
import { renderToStaticMarkup } from "react-dom/server";

import {
  PoolVotingWindow,
  poolGraceSecondsLeft,
  poolSecondsRemaining,
  samplePoolPage,
} from "../../src/pages/proposals/pool/PoolVotingWindow";
import type { PoolProposalPageDto } from "../../src/types/api";

const endsAt = "2026-12-22T12:00:00.000Z";
const deadline = Date.parse(endsAt);

test("the Pool countdown includes the last fractional second and stops at the deadline", () => {
  expect(poolGraceSecondsLeft(undefined, deadline)).toBeNull();
  expect(poolGraceSecondsLeft(null, deadline)).toBeNull();
  expect(poolGraceSecondsLeft("invalid", deadline)).toBeNull();
  expect(poolGraceSecondsLeft(endsAt, deadline - 86400000)).toBe(86400);
  expect(poolGraceSecondsLeft(endsAt, deadline - 1)).toBe(1);
  expect(poolGraceSecondsLeft(endsAt, deadline)).toBe(0);
  expect(poolGraceSecondsLeft(endsAt, deadline + 1)).toBe(0);
});

test("the server sample ages with elapsed time and survives a local ballot update", () => {
  const page = {
    serverNow: new Date(deadline - 300_000).toISOString(),
    sampledAt: 123,
    poolGraceEndsAt: endsAt,
    timeLeft: "5m",
  };
  expect(poolSecondsRemaining(page, 123)).toBe(300);
  const voted = { ...page, viewerVote: "up" };
  expect(poolSecondsRemaining(voted, 299_124)).toBe(1);
  expect(poolSecondsRemaining(voted, 300_123)).toBe(0);
  expect(poolSecondsRemaining({ ...page, timeLeft: "Finalizing" }, 124)).toBe(
    0,
  );
});

test("sampling a Pool at receipt preserves elapsed time without charging query latency twice", () => {
  const response = (remaining: number) =>
    ({
      serverNow: new Date(deadline - remaining * 1000).toISOString(),
      poolGraceEndsAt: endsAt,
      timeLeft: `${remaining}s`,
    }) as PoolProposalPageDto;
  const first = samplePoolPage(response(60), null, 0);
  const slowQuery = samplePoolPage(response(10), first, 50_000);
  expect(poolSecondsRemaining(slowQuery, 50_000)).toBe(10);
  const delayed = samplePoolPage(response(9), slowQuery, 57_000);
  expect(poolSecondsRemaining(delayed, 57_000)).toBe(3);
  const stale = samplePoolPage(response(9), delayed, 61_000);
  expect(poolSecondsRemaining(stale, 61_000)).toBe(0);
  const reopened = samplePoolPage(
    { ...response(10), poolGraceEndsAt: null },
    stale,
    62_000,
  );
  expect(poolSecondsRemaining(reopened, 62_000)).toBeNull();
});

test("Pool distinguishes ordinary voting, open grace, and the final check", () => {
  const ordinary = renderToStaticMarkup(
    <PoolVotingWindow secondsLeft={null} />,
  );
  expect(ordinary).toContain("24-hour grace period");
  expect(ordinary).not.toContain('role="timer"');
  const open = renderToStaticMarkup(
    <PoolVotingWindow endsAt={endsAt} secondsLeft={3665} />,
  );
  expect(open).toContain('role="timer"');
  expect(open).toContain("01:01:05");
  expect(open).toContain(endsAt);
  expect(open).toContain("vote or change their vote");
  const closed = renderToStaticMarkup(
    <PoolVotingWindow endsAt={endsAt} secondsLeft={0} />,
  );
  expect(closed).toContain("voting paused");
  expect(closed).not.toContain('role="timer"');
});

test("only a Pool opened in an older era warns about missing current-era credit", () => {
  const thresholdContext: PoolProposalPageDto["thresholdContext"] = {
    activityThreshold: {
      categories: ["poolVotes", "chamberVotes"],
      activationEra: 9,
      qualificationEra: 8,
    },
    quorumThreshold: {
      stage: "pool",
      denominator: 5,
      source: "snapshot",
      snapshotEra: 8,
      snapshotCapturedAt: null,
      attentionQuorumFraction: 0.22,
      upvoteFloorFraction: 0.1,
    },
  };
  const render = () =>
    renderToStaticMarkup(
      <PoolVotingWindow
        endsAt={endsAt}
        secondsLeft={5}
        thresholdContext={thresholdContext}
      />,
    );
  expect(render()).toContain("no credit toward era 9");
  thresholdContext.quorumThreshold.snapshotEra = 9;
  expect(render()).not.toContain("no credit");
  thresholdContext.quorumThreshold.snapshotEra = null;
  expect(render()).not.toContain("no credit");
});
