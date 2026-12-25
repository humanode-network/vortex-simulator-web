import type {
  GetMyGovernanceResponse,
  GovernorOpportunitySummaryDto,
} from "@/types/api";

export function formatNetworkSharePercent(percent: number): string {
  return new Intl.NumberFormat(undefined, {
    style: "percent",
    maximumSignificantDigits: 6,
  }).format(percent / 100);
}

export type GoverningStatus =
  | "Ahead"
  | "Stable"
  | "Falling behind"
  | "At risk"
  | "Losing status";

export type TierProgress = NonNullable<GetMyGovernanceResponse["tier"]>;

export type TierKey =
  | "Nominee"
  | "Ecclesiast"
  | "Legate"
  | "Consul"
  | "Citizen";

export const proposalRightsByTier: Record<TierKey, string[]> = {
  Nominee: ["Basic proposals"],
  Ecclesiast: ["Basic proposals", "Fee distribution", "Monetary system"],
  Legate: [
    "Basic proposals",
    "Fee distribution",
    "Monetary system",
    "Core infrastructure",
  ],
  Consul: [
    "Basic proposals",
    "Fee distribution",
    "Monetary system",
    "Core infrastructure",
    "Administrative",
  ],
  Citizen: [
    "Basic proposals",
    "Fee distribution",
    "Monetary system",
    "Core infrastructure",
    "Administrative",
    "DAO core",
  ],
};

export const labelForTier = (tier: TierKey): string => {
  return tier;
};

export const requirementLabel: Record<
  | "governorEras"
  | "activeEras"
  | "acceptedProposals"
  | "formationParticipation",
  string
> = {
  governorEras: "Run a node as a governor (eras)",
  activeEras: "Active-governor eras",
  acceptedProposals: "Accepted proposals",
  formationParticipation: "Formation participation",
};

export const getRequirementProgress = (
  key: keyof typeof requirementLabel,
  metrics: TierProgress["metrics"],
  requirements: TierProgress["requirements"],
): { done: number; required: number; percent: number } => {
  const required = Number(requirements?.[key] ?? 0);
  const done = Number(metrics[key] ?? 0);
  if (required <= 0) return { done, required, percent: 100 };
  return {
    done,
    required,
    percent: Math.min(100, Math.round((done / required) * 100)),
  };
};

const GOVERNING_STATUS_TERMS: Record<GoverningStatus, string> = {
  Ahead: "governing_status_ahead",
  Stable: "governing_status_stable",
  "Falling behind": "governing_status_falling_behind",
  "At risk": "governing_status_at_risk",
  "Losing status": "governing_status_losing_status",
};

export const governingStatusTermId = (label: GoverningStatus) =>
  GOVERNING_STATUS_TERMS[label];

function governingStatus(completed: number, required: number): GoverningStatus {
  if (required <= 0) return "Stable";
  if (completed >= required + 1) return "Ahead";
  if (completed >= required) return "Stable";
  const ratio = completed / required;
  if (ratio >= 0.75) return "Falling behind";
  if (ratio >= 0.55) return "At risk";
  return "Losing status";
}

export function governingStatusForProgress(
  completed: number,
  required: number,
) {
  const label = governingStatus(completed, required);
  return { label, termId: governingStatusTermId(label) };
}

// Each target must be met before surplus votes can contribute to "Ahead".
export function governingStatusForCategories(
  categories: readonly Pick<
    GovernorOpportunitySummaryDto,
    "completed" | "required"
  >[],
  active: boolean | undefined,
  activeEras = 0,
) {
  if (!categories.length) return null;
  let required = 0;
  let completed = 0;
  let fulfilled = 0;
  for (const category of categories) {
    required += category.required;
    completed += category.completed;
    fulfilled += Math.min(category.completed, category.required);
  }
  if (!required)
    return { label: "No requirements yet", termId: "governing_threshold" };
  const status = governingStatusForProgress(
    fulfilled === required ? completed : fulfilled,
    required,
  );
  // The stored bands describe participation. Only a current Active Governor
  // can lose that status. A failed assessment alone cannot establish
  // that someone has previously held Active status.
  switch (status.label) {
    case "Stable":
      return {
        ...status,
        label: active
          ? "On track to retain"
          : active === false && activeEras > 0
            ? "On track to regain"
            : "On track to qualify",
      };
    case "At risk":
      return active ? status : { ...status, label: "Unlikely to qualify" };
    case "Losing status":
      return active ? status : { ...status, label: "Missing qualification" };
    default:
      return status;
  }
}

export const formatDayHourMinute = (
  targetMs: number,
  nowMs: number,
): string => {
  const deltaMs = Math.max(0, targetMs - nowMs);
  const totalMinutes = Math.floor(deltaMs / 60_000);
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const minutes = totalMinutes % 60;
  return `${days}d:${String(hours).padStart(2, "0")}h:${String(minutes).padStart(2, "0")}m`;
};
