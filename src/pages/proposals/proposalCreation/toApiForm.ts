import type { ProposalDraftFormPayload } from "@/lib/apiClient";
import type { ProposalDraftForm } from "./types";
import { milestoneBudget } from "./milestoneBudget";

export function draftToApiForm(
  draft: ProposalDraftForm,
  input?: { templateId?: "project" | "system" },
): ProposalDraftFormPayload {
  const formationEligible = draft.formationEligible !== false;
  // Incomplete drafts keep the raw inputs in the timeline for later editing.
  const alignedBudgetItems = !formationEligible
    ? []
    : draft.fundedMilestone
      ? draft.budgetItems
      : milestoneBudget(draft).amounts.map((amount, index) => {
          const item = draft.timeline[index];
          return {
            id: item.id,
            description: item.title.trim()
              ? item.title
              : `Milestone ${index + 1}`,
            amount: String(amount),
          };
        });

  return {
    ...(input?.templateId ? { templateId: input.templateId } : {}),
    ...(draft.presetId ? { presetId: draft.presetId } : {}),
    ...(draft.resubmitsProposalId
      ? { resubmitsProposalId: draft.resubmitsProposalId }
      : {}),
    ...(draft.initiativeId ? { initiativeId: draft.initiativeId } : {}),
    ...(typeof draft.formationEligible === "boolean"
      ? { formationEligible: draft.formationEligible }
      : {}),
    title: draft.title,
    chamberId: draft.chamberId,
    summary: draft.summary,
    what: draft.what,
    why: draft.why,
    how: draft.how,
    proposalType: draft.proposalType,
    ...(draft.metaGovernance ? { metaGovernance: draft.metaGovernance } : {}),
    timeline: formationEligible ? draft.timeline : [],
    outputs: draft.outputs,
    openSlotNeeds: formationEligible ? draft.openSlotNeeds : [],
    budgetItems: alignedBudgetItems,
    aboutMe: draft.aboutMe,
    attachments: draft.attachments,
    agreeRules: draft.agreeRules,
    confirmBudget: draft.confirmBudget,
  };
}
