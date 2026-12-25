import { useEffect, useReducer } from "react";

import { Surface } from "@/components/Surface";
import { formatDateTime, toTimestampMs } from "@/lib/dateTime";
import type { PoolProposalPageDto } from "@/types/api";

export function poolGraceSecondsLeft(
  endsAt: string | null | undefined,
  now: number,
) {
  const end = endsAt ? toTimestampMs(endsAt, NaN) : NaN;
  return Number.isFinite(end)
    ? Math.max(0, Math.ceil((end - now) / 1000))
    : null;
}

// The server samples near the end of request processing. Anchor that time
// at receipt so a slow query isn't deducted from the countdown twice.
export type TimedPoolPage = PoolProposalPageDto & { sampledAt?: number };

export function samplePoolPage(
  page: PoolProposalPageDto,
  previous?: TimedPoolPage | null,
  receivedAt = performance.now(),
): TimedPoolPage {
  let sampledAt = receivedAt;
  if (
    previous?.poolGraceEndsAt &&
    previous.poolGraceEndsAt === page.poolGraceEndsAt
  ) {
    if (poolSecondsRemaining(previous, receivedAt) === 0)
      return { ...page, sampledAt, timeLeft: "Finalizing" };
    // Keep ageing the previous sample while the response is in transit.
    // A stale response must never extend the same deadline.
    if (
      previous.sampledAt !== undefined &&
      previous.serverNow &&
      page.serverNow
    ) {
      const elapsed =
        toTimestampMs(page.serverNow, NaN) -
        toTimestampMs(previous.serverNow, NaN);
      if (Number.isFinite(elapsed))
        sampledAt = Math.min(receivedAt, previous.sampledAt + elapsed);
    }
  }
  return { ...page, sampledAt };
}

export function poolSecondsRemaining(
  page: Pick<
    TimedPoolPage,
    "serverNow" | "sampledAt" | "poolGraceEndsAt" | "timeLeft"
  >,
  elapsedNow = performance.now(),
) {
  if (page.timeLeft === "Finalizing") return 0;
  const server = page.serverNow ? toTimestampMs(page.serverNow, NaN) : NaN;
  const now =
    Number.isFinite(server) && page.sampledAt !== undefined
      ? server + (elapsedNow - page.sampledAt)
      : Date.now();
  return poolGraceSecondsLeft(page.poolGraceEndsAt, now);
}

export function hasLeftPool(page: PoolProposalPageDto) {
  return Boolean(page.currentStage && page.currentStage !== "pool");
}

export function usePoolGraceSecondsLeft(page?: TimedPoolPage | null) {
  const [, update] = useReducer((tick: number) => tick + 1, 0);
  const left = page ? poolSecondsRemaining(page) : null;
  const ticking = left !== null && left > 0;
  useEffect(() => {
    if (!ticking) return;
    const timer = window.setInterval(update, 1000);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [ticking]);
  return left;
}

function countdown(seconds: number) {
  return [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}

type Props = {
  endsAt?: string | null;
  secondsLeft: number | null;
  thresholdContext?: PoolProposalPageDto["thresholdContext"];
};

export function PoolVotingWindow({
  endsAt,
  secondsLeft,
  thresholdContext,
}: Props) {
  const opened = thresholdContext?.quorumThreshold.snapshotEra;
  const current = thresholdContext?.activityThreshold.activationEra;
  return (
    <div className="space-y-2 text-center text-sm text-muted">
      {endsAt && secondsLeft !== null ? (
        <Surface
          variant="panelAlt"
          radius="2xl"
          className="space-y-2 px-4 py-4"
        >
          {secondsLeft === 0 ? (
            <p role="status" className="font-semibold text-text">
              Pool voting paused while the final tally is checked.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1">
                <span className="font-semibold text-text">
                  24-hour Pool grace period
                </span>
                <span
                  role="timer"
                  aria-live="off"
                  aria-label="Time left to vote"
                  className="text-xl font-semibold text-accent tabular-nums"
                >
                  {countdown(secondsLeft)}
                </span>
              </div>
              <p>
                Eligible Governors can vote or change their vote until{" "}
                <time dateTime={endsAt}>{formatDateTime(endsAt)}</time> local
                time.
              </p>
              <p>
                Both thresholds must still be met at the deadline for chamber
                voting to open. Otherwise the proposal stays in Pool.
              </p>
            </>
          )}
        </Surface>
      ) : (
        <p>
          Meeting both thresholds starts a 24-hour grace period for Pool voting.
        </p>
      )}
      {secondsLeft !== 0 &&
      opened != null &&
      current != null &&
      opened < current ? (
        <p className="font-medium text-text">
          This Pool opened in era {opened}. A vote now affects the tally but
          earns no credit toward era {current} participation.
        </p>
      ) : null}
    </div>
  );
}
