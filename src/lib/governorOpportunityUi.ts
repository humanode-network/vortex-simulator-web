import type {
  ActiveGovernorReasonDto,
  GovernorOpportunityAccountingDto,
  GovernorOpportunityExclusionReasonDto,
  GovernorOpportunityItemDto,
  GovernorOpportunityStageDto,
  GovernorOpportunityStateDto,
  GovernorOpportunitySummaryDto,
} from "@/types/api";
import type { GlassyStatusTone } from "@/components/GlassySection";
import { formatChamberLabel } from "@/lib/chamberUi";
import { formatDateTime } from "@/lib/dateTime";
import type { FeedEntry } from "@/lib/feedUi";
import { getProposalHrefForStage } from "@/lib/proposalListUi";

export const GOVERNOR_OPPORTUNITY_STAGES: ReadonlyArray<{
  value: GovernorOpportunityStageDto;
  label: string;
  summaryKey: "pool" | "chamber";
}> = [
  {
    value: "pool",
    label: "Proposal Pool",
    summaryKey: "pool",
  },
  {
    value: "vote",
    label: "Chamber Vote",
    summaryKey: "chamber",
  },
];

const ACTIVE_REASON_COPY: Record<
  ActiveGovernorReasonDto,
  { label: string; detail: string; tone: GlassyStatusTone }
> = {
  qualified_previous_era: {
    label: "Qualified",
    detail: "You met both the Pool and Chamber targets in the previous era.",
    tone: "ok",
  },
  bootstrap_exemption: {
    label: "Bootstrap exemption",
    detail:
      "Governors on the era 0 opening roster retained Active status even if they missed a voting target.",
    tone: "primary",
  },
  missed_pool_requirement: {
    label: "Pool requirement missed",
    detail: "You fell short of the Pool target in the previous era.",
    tone: "danger",
  },
  missed_chamber_requirement: {
    label: "Chamber requirement missed",
    detail: "You fell short of the Chamber target in the previous era.",
    tone: "danger",
  },
  missed_pool_and_chamber_requirements: {
    label: "Both requirements missed",
    detail: "You fell short of both targets in the previous era.",
    tone: "danger",
  },
  not_evaluated_yet: {
    label: "Not evaluated yet",
    detail: "No completed prior-era assessment is available for this Governor.",
    tone: "neutral",
  },
  no_accountable_opportunities: {
    label: "No accountable opportunities",
    detail:
      "No eligible stage reached its exposure period in the previous era.",
    tone: "primary",
  },
};

const OPPORTUNITY_STATE_COPY: Record<
  GovernorOpportunityStateDto,
  { label: string; tone: GlassyStatusTone }
> = {
  available: { label: "Available", tone: "primary" },
  completed: { label: "Completed", tone: "ok" },
  closed_unaccountable: { label: "Closed before exposure", tone: "neutral" },
  excluded: { label: "Excluded", tone: "neutral" },
  missed: { label: "Missed", tone: "danger" },
};

const EXCLUSION_LABELS: Record<GovernorOpportunityExclusionReasonDto, string> =
  {
    proposal_author: "Proposal author cannot vote on this proposal",
    formation_team_member:
      "Formation team members cannot vote on their own milestone",
    censure_target_chamber_member:
      "Members of the censured chamber cannot vote",
    explicit_voting_restriction: "A stage-specific voting restriction applied",
    court_voting_restriction: "A Court remedy limited the actionable period",
  };

export const GOVERNOR_OPPORTUNITY_STATE_OPTIONS = (
  Object.keys(OPPORTUNITY_STATE_COPY) as GovernorOpportunityStateDto[]
).map((value) => ({ value, label: OPPORTUNITY_STATE_COPY[value].label }));

export function getActiveGovernorReasonCopy(reason: ActiveGovernorReasonDto) {
  return ACTIVE_REASON_COPY[reason];
}

type OpportunityTargets = Pick<
  GovernorOpportunityAccountingDto,
  "pool" | "chamber" | "onEraRoster" | "bootstrapExempt"
>;

// A wallet can have an opportunity ledger before the opening roster exists.
export function governorAssessment(targets?: OpportunityTargets) {
  if (targets?.onEraRoster === false) return "outside";
  if (targets?.onEraRoster !== true) return "unknown";
  return targets.bootstrapExempt ? "bootstrap" : "assessed";
}

// The server computes pending totals across the whole category. Visible rows
// can be filtered or paginated, so counting them here would understate risk.
export function forecastGovernorTarget(
  category: GovernorOpportunitySummaryDto,
  fallbackPending = 0,
) {
  const pending = category.pending ?? fallbackPending;
  const recorded =
    (category.pendingCompleted ?? 0) + (category.pendingEarlier ?? 0);
  const required = pending
    ? Math.ceil((category.accountable + pending) / 3)
    : category.required;
  return {
    pending,
    recorded,
    required,
    currentRemaining: Math.max(0, category.required - category.completed),
    remaining: Math.max(0, required - category.completed - recorded),
    lastPendingShortfallAt: category.lastPendingShortfallAt,
  };
}

// Name today's gap first. Pending votes can lower it even if no new stage
// opens this era, while pending openings can raise it.
export function governorVoteNeed(
  {
    currentRemaining,
    remaining,
  }: Pick<
    ReturnType<typeof forecastGovernorTarget>,
    "currentRemaining" | "remaining"
  >,
  category = "more",
) {
  const count = currentRemaining || remaining;
  const needed = `${count} ${category} ${count === 1 ? "vote" : "votes"} needed`;
  if (currentRemaining === remaining) return { needed };
  if (!currentRemaining)
    return { needed, condition: "if pending stages count" };
  return {
    needed: `${needed} now`,
    condition: `${remaining} if pending ${remaining < currentRemaining ? "votes" : "stages"} count`,
  };
}

export function isLiveGovernorOpportunity(item: GovernorOpportunityItemDto) {
  return (
    item.stage === item.proposalStage &&
    !item.closedAt &&
    !item.votingClosed &&
    !item.awaitingTally
  );
}

// Any ballot can cover an outstanding target, including an already counted
// stage when pending stages would raise the requirement.
function assessOpportunity(
  item: GovernorOpportunityItemDto,
  targets?: OpportunityTargets,
) {
  const assessment = targets && governorAssessment(targets);
  const category = item.stage === "pool" ? targets?.pool : targets?.chamber;
  const forecast = category
    ? forecastGovernorTarget(
        category,
        item.accountable || item.creditOnly || item.carriedCredit !== undefined
          ? 0
          : 1,
      )
    : null;
  const met = Boolean(category && category.completed >= category.required);
  const actionable =
    item.state === "available" &&
    assessment === "assessed" &&
    forecast !== null &&
    forecast.remaining > 0 &&
    isLiveGovernorOpportunity(item) &&
    !item.votingRestricted &&
    !item.participated &&
    (item.accountable || item.canBecomeAccountable);
  return { actionable, met, forecast, assessment };
}

export function getGovernorOpportunityStateCopy(
  item: GovernorOpportunityItemDto,
  targets?: OpportunityTargets,
) {
  return describeOpportunity(item, assessOpportunity(item, targets));
}

function describeOpportunity(
  item: GovernorOpportunityItemDto,
  { assessment, met, forecast }: ReturnType<typeof assessOpportunity>,
): {
  label: string;
  detail: string;
  tone: GlassyStatusTone;
} {
  const state = OPPORTUNITY_STATE_COPY[item.state];
  const unassessed = assessment && assessment !== "assessed";
  if (!unassessed && item.carriedCredit) {
    return {
      label: "Credited this era",
      detail: `Voting opened in era ${item.openingEra}. Your first vote earns credit this era without raising the target.`,
      tone: "ok",
    };
  }
  if (item.awaitingTally && item.state !== "excluded") {
    return {
      label: "Awaiting tally",
      detail: item.participated
        ? "Your vote was recorded. Pool voting is paused for the final count."
        : "Pool voting is paused for the final count. Voting may reopen if support has fallen.",
      tone: "neutral",
    };
  }
  if (item.state === "available" && item.votingClosed) {
    if (item.participated) {
      return {
        label: "Vote recorded",
        detail:
          "Your ballot was recorded before voting closed. The decision is awaiting finalization.",
        tone: "neutral",
      };
    }
    return {
      label: "Voting closed",
      detail: "Voting has ended. The decision is awaiting finalization.",
      tone: "neutral",
    };
  }
  if (item.state === "available" && item.votingRestricted) {
    return {
      label: "Voting restricted",
      detail: item.participated
        ? "Your ballot was recorded. A Court restriction currently prevents changes."
        : "A Court restriction currently prevents you from voting on this proposal.",
      tone: "neutral",
    };
  }
  if (unassessed && item.state !== "excluded") {
    return {
      label: item.participated
        ? "Vote recorded"
        : item.state === "available"
          ? assessment === "unknown"
            ? "Available"
            : "Optional vote"
          : "Voting closed",
      detail:
        assessment === "unknown"
          ? "The opening roster is unavailable. Your activity requirements are unconfirmed."
          : assessment === "bootstrap"
            ? "Votes affect proposal outcomes. Your Active status is protected during era 0."
            : "You were outside this era’s opening roster. Your votes affect proposals without creating an activity requirement this era.",
      tone: "neutral",
    };
  }
  if (item.state === "available") {
    if (item.participated) {
      return {
        label: "Action recorded",
        detail: item.canBecomeAccountable
          ? "Your vote will count if this stage remains open through the exposure period."
          : "Your vote was recorded. The voting deadline or era cutoff leaves too little time for it to count.",
        tone: "ok",
      };
    }
    if (!item.accountable && !item.canBecomeAccountable) {
      return {
        label: "Available, not counted",
        detail:
          "You can still vote. There is not enough actionable time before the voting deadline or era cutoff to earn participation credit.",
        tone: "neutral",
      };
    }
    if (forecast?.remaining === 0) {
      const backup =
        (item.accountable && !met) ||
        (forecast.lastPendingShortfallAt &&
          item.accountableAt <= forecast.lastPendingShortfallAt);
      if (backup) {
        return {
          label: "Optional backup",
          detail:
            "Your recorded votes cover the projected target. You can also vote here in case a pending vote never earns credit.",
          tone: "neutral",
        };
      }
      return {
        label: "Optional vote",
        detail: item.accountable
          ? "You have met this category’s current target. You can still vote on the proposal."
          : "If all pending stages count, your recorded votes cover the target. You can still vote.",
        tone: "ok",
      };
    }
    if (item.creditOnly) {
      return {
        label: "First vote eligible",
        detail: `Voting opened in era ${item.openingEra}. Your first vote can earn credit this era without raising the target.`,
        tone: "primary",
      };
    }
    return {
      label: item.accountable ? "Counts toward target" : "Exposure building",
      detail: item.accountable
        ? met
          ? "A vote here earns credit now and can cover a higher target if pending stages count."
          : "A vote here counts toward your target. You can choose any counted stage in this category."
        : "You can vote now. The stage and your vote will count if it reaches its exposure period.",
      tone: item.accountable ? "warn" : state.tone,
    };
  }
  if (item.state === "completed") {
    return {
      ...state,
      detail: "Your vote counted toward this category’s target.",
    };
  }
  if (item.state === "closed_unaccountable") {
    if (item.participated) {
      return {
        ...state,
        detail:
          "Your ballot was recorded. The stage closed before the exposure period ended, so it added neither a requirement nor credit.",
      };
    }
    return {
      ...state,
      detail:
        item.exclusionReason === "court_voting_restriction"
          ? "The stage closed before you received enough unrestricted exposure to create an obligation."
          : "The stage closed before enough fair exposure elapsed to create an obligation.",
    };
  }
  if (item.state === "excluded") {
    return {
      ...state,
      detail: item.exclusionReason
        ? EXCLUSION_LABELS[item.exclusionReason]
        : "You were legally unable to act on this occurrence.",
    };
  }
  if (met) {
    return {
      label: "Closed without a vote",
      detail: "You met this category’s current target through other votes.",
      tone: "neutral",
    };
  }
  return {
    ...state,
    detail:
      "This stage counted toward your target and ended without your vote.",
  };
}

export function isGovernorOpportunityStage(
  value: string,
): value is GovernorOpportunityStageDto {
  return GOVERNOR_OPPORTUNITY_STAGES.some((stage) => stage.value === value);
}

export function isGovernorOpportunityState(
  value: string,
): value is GovernorOpportunityStateDto {
  return Object.prototype.hasOwnProperty.call(OPPORTUNITY_STATE_COPY, value);
}

export function formatGovernorOpportunityStage(
  stage: GovernorOpportunityStageDto,
): string {
  return (
    GOVERNOR_OPPORTUNITY_STAGES.find((definition) => definition.value === stage)
      ?.label ?? stage
  );
}

export function formatExposurePeriod(seconds: number): string {
  const duration = Math.max(0, Math.floor(seconds));
  const [unit, scale] =
    duration >= 3600
      ? (["hour", 3600] as const)
      : duration >= 60
        ? (["minute", 60] as const)
        : (["second", 1] as const);
  return new Intl.NumberFormat("en", {
    style: "unit",
    unit,
    unitDisplay: "long",
    maximumFractionDigits: 1,
  }).format(duration / scale);
}

export function isOutstandingGovernorOpportunity(
  item: GovernorOpportunityItemDto,
  targets?: OpportunityTargets,
): boolean {
  return assessOpportunity(item, targets).actionable;
}

export function governorOpportunityToFeedItem(
  item: GovernorOpportunityItemDto,
  targets?: OpportunityTargets,
): FeedEntry {
  const assessment = assessOpportunity(item, targets);
  const { actionable, forecast } = assessment;
  const state = describeOpportunity(item, assessment);
  const timing =
    actionable && !item.accountable
      ? ` ${item.creditOnly ? "Exposure threshold" : "Exposure is due at"} ${formatDateTime(item.accountableAt)}.`
      : "";

  return {
    id: `governor-opportunity:${item.occurrenceId}`,
    title: item.proposalTitle,
    meta: formatChamberLabel(item.chamberId, [
      { id: item.chamberId, title: item.chamberTitle },
    ]),
    stage: item.stage,
    summaryPill: state.label,
    summary: `${state.detail}${timing}`,
    ...(actionable && forecast
      ? {
          governorNeed: {
            stage: item.stage,
            remaining: forecast.remaining,
            currentRemaining: forecast.currentRemaining,
          },
        }
      : {}),
    actionable,
    ctaPrimary: "Open proposal",
    href: getProposalHrefForStage(item.proposalId, item.proposalStage),
    timestamp: item.openedAt,
  };
}
