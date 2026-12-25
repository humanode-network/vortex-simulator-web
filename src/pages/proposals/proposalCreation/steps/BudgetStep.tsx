import type React from "react";
import { Input } from "@/components/primitives/input";
import { Label } from "@/components/primitives/label";
import { MAX_FORMATION_BUDGET } from "../milestoneBudget";
import type { ProposalDraftForm } from "../types";

export function BudgetStep(props: {
  attemptedNext: boolean;
  budgetTotal: number;
  budgetValid: boolean;
  draft: ProposalDraftForm;
  formationEligible?: boolean;
  setDraft: React.Dispatch<React.SetStateAction<ProposalDraftForm>>;
}) {
  const {
    attemptedNext,
    budgetTotal,
    budgetValid,
    draft,
    formationEligible,
    setDraft,
  } = props;
  const alignedToMilestones = formationEligible !== false;

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <div>
          <p className="text-sm font-semibold text-text">How much</p>
          <p className="text-xs text-muted">
            {draft.fundedMilestone
              ? "The approved amounts stay fixed during reconsideration. The total reflects whole HMND released per milestone."
              : alignedToMilestones
                ? "Enter a positive whole number of HMND for each milestone."
                : "Detailed budget items (required to submit)."}
          </p>
        </div>
        {alignedToMilestones ? (
          <div className="space-y-2">
            {draft.fundedMilestone && budgetValid && budgetTotal === 0 ? (
              <p className="text-sm text-text">
                This project was approved without milestone funding.
              </p>
            ) : draft.timeline.length === 0 ? (
              <p className="text-xs text-muted">
                Add milestones first in Plan step to define milestone budgets.
              </p>
            ) : (
              draft.timeline.map((item, idx) => (
                <div
                  key={item.id}
                  className="proposal-wizard__collection-row grid gap-2 sm:grid-cols-[1fr_220px_160px]"
                >
                  <div className="space-y-1">
                    <Label className="text-xs text-muted">Milestone</Label>
                    <p className="text-sm text-text">
                      {item.title.trim().length > 0
                        ? item.title
                        : `Milestone ${idx + 1}`}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted">Timeframe</Label>
                    <p className="text-sm text-text">
                      {item.timeframe.trim().length > 0
                        ? item.timeframe
                        : "Timeline not specified"}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <Label
                      htmlFor={`timeline-budget-${idx}`}
                      className="text-xs text-muted"
                    >
                      Budget (HMND)
                    </Label>
                    <Input
                      id={`timeline-budget-${idx}`}
                      type={draft.fundedMilestone ? "text" : "number"}
                      min={1}
                      max={MAX_FORMATION_BUDGET}
                      readOnly={draft.fundedMilestone}
                      step={1}
                      value={item.budgetHmnd ?? ""}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          timeline: prev.timeline.map((row) =>
                            row.id === item.id
                              ? { ...row, budgetHmnd: e.target.value }
                              : row,
                          ),
                        }))
                      }
                      placeholder="0"
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {draft.budgetItems.map((item) => (
              <div
                key={item.id}
                className="proposal-wizard__collection-row grid gap-2 sm:grid-cols-[1fr_160px]"
              >
                <div className="space-y-1">
                  <Label className="text-xs text-muted">Description</Label>
                  <Input
                    value={item.description}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        budgetItems: prev.budgetItems.map((row) =>
                          row.id === item.id
                            ? { ...row, description: e.target.value }
                            : row,
                        ),
                      }))
                    }
                    placeholder="Work package, audit, design…"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted">HMND</Label>
                  <Input
                    value={item.amount}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        budgetItems: prev.budgetItems.map((row) =>
                          row.id === item.id
                            ? { ...row, amount: e.target.value }
                            : row,
                        ),
                      }))
                    }
                    placeholder="0"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="proposal-wizard__total">
        <p className="text-sm font-semibold text-text">Total</p>
        <p className="text-lg font-semibold text-text">
          {budgetValid ? `${budgetTotal.toLocaleString()} HMND` : "Incomplete"}
        </p>
      </div>

      {attemptedNext && !budgetValid ? (
        <p className="text-xs text-destructive">
          {alignedToMilestones
            ? `Enter positive whole HMND amounts totalling at most ${MAX_FORMATION_BUDGET.toLocaleString()} HMND.`
            : "Add at least one budget line item with a positive amount."}
        </p>
      ) : null}
    </div>
  );
}
