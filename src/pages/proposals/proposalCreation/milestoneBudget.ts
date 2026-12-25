import type { ProposalDraftForm } from "./types";

// Formation stores its project total as a PostgreSQL integer.
export const MAX_FORMATION_BUDGET = 2_147_483_647;

export function milestoneBudget(draft: ProposalDraftForm) {
  // Some approved projects predate milestone funding. A missing amount
  // on a new plan or on a partially funded schedule is still invalid.
  if (
    draft.fundedMilestone &&
    draft.budgetItems.length === 0 &&
    draft.timeline.every((row) => Number(row.budgetHmnd ?? 0) === 0)
  ) {
    return { invalidIndex: -1, total: 0, amounts: draft.timeline.map(() => 0) };
  }
  const amounts: number[] = [];
  let total = 0;
  for (const [index, item] of draft.timeline.entries()) {
    const raw = item.budgetHmnd?.trim() ?? "";
    // Older, already funded projects release whole HMND against a fixed
    // schedule. Their timeline and original budget lines must stay intact.
    const format = draft.fundedMilestone
      ? /^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i
      : /^\d+(?:\.0+)?$/;
    const amount = format.test(raw) ? Math.round(Number(raw)) : NaN;
    if (
      !Number.isSafeInteger(amount) ||
      amount <= 0 ||
      total + amount > MAX_FORMATION_BUDGET
    ) {
      return { invalidIndex: index, total: 0, amounts: [] };
    }
    amounts.push(amount);
    total += amount;
  }
  return { invalidIndex: amounts.length ? -1 : 0, total, amounts };
}
