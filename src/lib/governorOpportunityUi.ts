import type {
  ActiveGovernorReasonDto,
  FeedItemDto,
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
import { getProposalHrefForStage } from "@/lib/proposalListUi";

export const GOVERNOR_OPPORTUNITY_STAGES: ReadonlyArray<{
  value: GovernorOpportunityStageDto;
  label: string;
  requirementLabel: string;
  summaryKey: "pool" | "chamber";
}> = [
  {
    value: "pool",
    label: "Proposal Pool",
    requirementLabel: "Pool votes this era",
    summaryKey: "pool",
  },
  {
    value: "vote",
    label: "Chamber Vote",
    requirementLabel: "Chamber votes this era",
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

const GOVERNOR_OPPORTUNITY_STATE_ORDER: readonly GovernorOpportunityStateDto[] =
  ["available", "completed", "closed_unaccountable", "excluded", "missed"];

export const GOVERNOR_OPPORTUNITY_STATE_OPTIONS =
  GOVERNOR_OPPORTUNITY_STATE_ORDER.map((value) => ({
    value,
    label: OPPORTUNITY_STATE_COPY[value].label,
  }));

export function getActiveGovernorReasonCopy(reason: ActiveGovernorReasonDto) {
  return ACTIVE_REASON_COPY[reason];
}

type OpportunityTargets = Pick<
  GovernorOpportunityAccountingDto,
  "pool" | "chamber" | "onEraRoster" | "bootstrapExempt"
>;

// The server computes pending totals across the whole category. Visible rows
// can be filtered or paginated, so counting them here would understate risk.
export function forecastGovernorTarget(
  category: GovernorOpportunitySummaryDto,
  fallbackPending = 0,
) {
  const pending = category.pending ?? fallbackPending;
  const recorded = category.pendingCompleted ?? 0;
  const required = pending
    ? Math.ceil((category.accountable + pending) / 3)
    : category.required;
  return {
    pending,
    recorded,
    required,
    remaining: Math.max(0, required - category.completed - recorded),
    lastPendingShortfallAt: category.lastPendingShortfallAt,
  };
}

function targetMet(
  item: GovernorOpportunityItemDto,
  targets?: OpportunityTargets,
) {
  const category = item.stage === "pool" ? targets?.pool : targets?.chamber;
  if (!category) return false;
  if (item.accountable) return category.completed >= category.required;
  const forecast = forecastGovernorTarget(category, 1);
  return (
    forecast.remaining === 0 &&
    (!forecast.lastPendingShortfallAt ||
      item.accountableAt > forecast.lastPendingShortfallAt)
  );
}

export function getGovernorOpportunityStateCopy(
  item: GovernorOpportunityItemDto,
  targets?: OpportunityTargets,
): {
  label: string;
  detail: string;
  tone: GlassyStatusTone;
} {
  const state = OPPORTUNITY_STATE_COPY[item.state];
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
  if (
    (targets?.onEraRoster === false || targets?.bootstrapExempt) &&
    item.state !== "excluded"
  ) {
    return {
      label: item.participated
        ? "Vote recorded"
        : item.state === "available"
          ? "Optional vote"
          : "Voting closed",
      detail: targets.bootstrapExempt
        ? "Votes affect proposal outcomes. Your Active status is protected during era 0."
        : "You were outside this era’s opening roster. Your votes affect proposals without creating an activity requirement this era.",
      tone: "neutral",
    };
  }
  if (item.state === "available") {
    if (item.participated) {
      return {
        ...state,
        label: "Action recorded",
        detail: item.canBecomeAccountable
          ? "Your vote will count if this stage remains open through the exposure period."
          : "Your vote was recorded. The voting deadline or era cutoff leaves too little time for it to count.",
        tone: "ok",
      };
    }
    if (!item.accountable && !item.canBecomeAccountable) {
      return {
        ...state,
        label: "Available, not counted",
        detail:
          "You can still vote. There is not enough actionable time before the voting deadline or era cutoff to earn participation credit.",
        tone: "neutral",
      };
    }
    if (targetMet(item, targets)) {
      return {
        label: "Optional vote",
        detail: item.accountable
          ? "You have met this category’s current target. You can still vote on the proposal."
          : "If all pending stages count, your recorded votes cover the target. You can still vote.",
        tone: "ok",
      };
    }
    const category = item.stage === "pool" ? targets?.pool : targets?.chamber;
    if (
      !item.accountable &&
      category &&
      forecastGovernorTarget(category, 1).remaining === 0
    ) {
      return {
        label: "Vote before close",
        detail:
          "A later vote may never earn credit if its stage closes early. Voting here before this ballot closes can protect your Active status.",
        tone: "warn",
      };
    }
    return {
      ...state,
      label: item.accountable ? "Counts toward target" : "Exposure building",
      detail: item.accountable
        ? "A vote here counts toward your target. You can choose any counted stage in this category."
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
  if (targetMet(item, targets)) {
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
  return GOVERNOR_OPPORTUNITY_STATE_ORDER.includes(
    value as GovernorOpportunityStateDto,
  );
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
  if (duration < 60) return `${duration}s`;
  if (duration < 3600) {
    const minutes = duration / 60;
    return Number.isInteger(minutes) ? `${minutes}m` : `${minutes.toFixed(1)}m`;
  }
  if (duration < 86_400) {
    const hours = duration / 3600;
    return Number.isInteger(hours) ? `${hours}h` : `${hours.toFixed(1)}h`;
  }
  const days = duration / 86_400;
  return Number.isInteger(days) ? `${days}d` : `${days.toFixed(1)}d`;
}

export function isOutstandingGovernorOpportunity(
  item: GovernorOpportunityItemDto,
  targets?: OpportunityTargets,
): boolean {
  return (
    item.state === "available" &&
    targets?.onEraRoster !== false &&
    !targets?.bootstrapExempt &&
    !item.votingClosed &&
    !item.votingRestricted &&
    !item.awaitingTally &&
    !item.participated &&
    (item.accountable || item.canBecomeAccountable) &&
    !targetMet(item, targets)
  );
}

// A change at the head of an offset-based ledger can duplicate the tail
// indefinitely. Callers must also compare the response eras before appending.
export function canAppendGovernorOpportunities(
  current: GovernorOpportunityAccountingDto,
  fresh: GovernorOpportunityAccountingDto,
) {
  const seen = new Set(current.items.map((row) => row.occurrenceId));
  return (
    fresh.snapshotId === current.snapshotId &&
    fresh.page.offset === current.items.length &&
    fresh.page.total === current.page.total &&
    fresh.page.stage === current.page.stage &&
    fresh.page.state === current.page.state &&
    fresh.items.length > 0 &&
    fresh.items.every((row) => !seen.has(row.occurrenceId))
  );
}

export function mergeGovernorOpportunityPages(
  current: GovernorOpportunityAccountingDto,
  fresh: GovernorOpportunityAccountingDto,
): GovernorOpportunityAccountingDto {
  return {
    ...fresh,
    items: [
      ...new Map(
        [...current.items, ...fresh.items].map((item) => [
          item.occurrenceId,
          item,
        ]),
      ).values(),
    ],
  };
}

export function governorOpportunityToFeedItem(
  item: GovernorOpportunityItemDto,
  targets?: OpportunityTargets,
): FeedItemDto {
  const state = getGovernorOpportunityStateCopy(item, targets);
  const actionable = isOutstandingGovernorOpportunity(item, targets);
  const category = item.stage === "pool" ? targets?.pool : targets?.chamber;
  const forecast =
    category && !item.accountable && actionable
      ? forecastGovernorTarget(category)
      : null;
  const voteType = item.stage === "pool" ? "Pool" : "Chamber";
  const detail =
    forecast && forecast.pending > 1 && forecast.remaining > 0
      ? `If all ${forecast.pending} pending stages count, you’ll need ${forecast.remaining} more ${voteType} ${forecast.remaining === 1 ? "vote" : "votes"}. You can vote now.`
      : state.detail;
  const timing =
    actionable && !item.accountable
      ? ` Exposure is due at ${formatDateTime(item.accountableAt)}.`
      : "";

  return {
    id: `governor-opportunity:${item.occurrenceId}`,
    title: item.proposalTitle,
    meta: formatChamberLabel(item.chamberId, [
      { id: item.chamberId, title: item.chamberTitle },
    ]),
    stage: item.stage,
    summaryPill: state.label,
    summary: `${detail}${timing}`,
    actionable,
    ctaPrimary: "Open proposal",
    href: getProposalHrefForStage(item.proposalId, item.proposalStage),
    timestamp: item.openedAt,
  };
}
