import { expect, test } from "@rstest/core";

import { draftToApiForm } from "../../src/pages/proposals/proposalCreation/toApiForm";
import { normalizeSessionDraft } from "../../src/pages/proposals/proposalCreation/sessionStorage";
import {
  proposalBudgetTotal,
  validateWizardStep,
} from "../../src/pages/proposals/proposalCreation/wizardModel";
import {
  SYSTEM_ACTIONS,
  type SystemActionId,
} from "../../src/pages/proposals/proposalCreation/templates/systemActions";
import {
  DEFAULT_DRAFT,
  type ProposalDraftForm,
} from "../../src/pages/proposals/proposalCreation/types";

test("policy payload preserves Initiative and reconsideration provenance", () => {
  const payload = draftToApiForm(
    {
      ...structuredClone(DEFAULT_DRAFT),
      title: "Policy",
      chamberId: "general",
      summary: "Policy summary",
      what: "Policy change",
      why: "Policy reason",
      how: "Policy publication",
      formationEligible: false,
      presetId: "project.policy",
      initiativeId: "initiative-1",
      resubmitsProposalId: "proposal-root",
      agreeRules: true,
      confirmBudget: true,
    },
    { templateId: "project" },
  );
  expect(payload).toMatchObject({
    templateId: "project",
    presetId: "project.policy",
    initiativeId: "initiative-1",
    resubmitsProposalId: "proposal-root",
    formationEligible: false,
    title: "Policy",
    chamberId: "general",
  });
  expect(payload.timeline).toEqual([]);
  expect(payload.openSlotNeeds).toEqual([]);
  expect(payload.budgetItems).toEqual([]);
});

test("Formation payload aligns positive milestone budgets", () => {
  const payload = draftToApiForm(
    {
      ...structuredClone(DEFAULT_DRAFT),
      title: "Formation",
      formationEligible: true,
      timeline: [
        {
          id: "m1",
          title: "Research",
          timeframe: "2 weeks",
          budgetHmnd: "150",
        },
        {
          id: "m2",
          title: "",
          timeframe: "1 month",
          budgetHmnd: "250",
        },
      ],
    },
    { templateId: "project" },
  );
  expect(payload.budgetItems).toEqual([
    { id: "m1", description: "Research", amount: "150" },
    { id: "m2", description: "Milestone 2", amount: "250" },
  ]);
});

test("funding validation, review and submission agree on whole HMND", () => {
  const draft = structuredClone(DEFAULT_DRAFT);
  const context = { draft, presetId: "project.blank", tierBlocked: false };
  draft.timeline[1].budgetHmnd = "10";
  for (const raw of [
    "0.4",
    "10.5",
    "10.00000000000000001",
    "0",
    "-1",
    "1e2",
    "2147483640",
  ]) {
    draft.timeline[0].budgetHmnd = raw;
    expect(validateWizardStep("funding", context).valid).toBe(false);
    expect(proposalBudgetTotal(draft)).toBe(0);
    const payload = draftToApiForm(draft);
    expect(payload.timeline[0].budgetHmnd).toBe(raw);
    expect(payload.budgetItems).toEqual([]);
  }
  draft.timeline[0].budgetHmnd = "02147483637.00";
  expect(validateWizardStep("funding", context).valid).toBe(true);
  expect(proposalBudgetTotal(draft)).toBe(2147483647);
  expect(draftToApiForm(draft).budgetItems.map((item) => item.amount)).toEqual([
    "2147483637",
    "10",
  ]);
});

test("only previously funded revisions preserve legacy allocations", () => {
  const draft = structuredClone(DEFAULT_DRAFT);
  draft.timeline[0].budgetHmnd = "99.99";
  draft.timeline[1].budgetHmnd = "100";
  draft.budgetItems[0].amount = "200";
  draft.resubmitsProposalId = "origin";
  expect(proposalBudgetTotal(draft)).toBe(0);
  const restored = normalizeSessionDraft({ ...draft, fundedMilestone: true });
  expect(proposalBudgetTotal(restored)).toBe(200);
  const payload = draftToApiForm(restored);
  expect(payload.timeline).toEqual(draft.timeline);
  expect(payload.budgetItems).toEqual(draft.budgetItems);
  expect(payload).not.toHaveProperty("fundedMilestone");
});

test("legacy editor fields round-trip with the approved budget and amount text", () => {
  const draft = normalizeSessionDraft({
    ...DEFAULT_DRAFT,
    resubmitsProposalId: "approved",
    fundedMilestone: true,
    timeline: [
      { title: "M1", budgetHmnd: 9.99 },
      { id: " second ", title: "M2", budgetHmnd: "1e1" },
    ],
    budgetItems: [{ description: "Approved", amount: 20 }],
  });
  expect(proposalBudgetTotal(draft)).toBe(20);
  expect(draftToApiForm(draft)).toMatchObject({
    timeline: [
      { id: "milestone-1", title: "M1", budgetHmnd: "9.99" },
      { id: "second", title: "M2", budgetHmnd: "1e1" },
    ],
    budgetItems: [{ id: "budget-1", description: "Approved", amount: "20" }],
  });
});

test("only legacy reconsideration can proceed without funded milestones", () => {
  const draft = normalizeSessionDraft({
    ...DEFAULT_DRAFT,
    resubmitsProposalId: "approved",
    fundedMilestone: true,
    timeline: [{ title: "M1" }, { title: "M2" }],
    budgetItems: [],
  });
  const validate = () =>
    validateWizardStep("funding", {
      draft,
      presetId: "project.blank",
      tierBlocked: false,
    }).valid;
  expect(validate()).toBe(true);
  expect(draftToApiForm(draft).budgetItems).toEqual([]);
  draft.timeline[0].budgetHmnd = "10";
  expect(validate()).toBe(false);
  draft.timeline = [];
  expect(validate()).toBe(true);
  delete draft.fundedMilestone;
  expect(validate()).toBe(false);
});

test("system payload preserves executable action metadata", () => {
  const payload = draftToApiForm(
    {
      ...structuredClone(DEFAULT_DRAFT),
      title: "Create research chamber",
      chamberId: "general",
      how: "Adopt the chamber definition",
      proposalType: "administrative",
      presetId: "system.chamber.create",
      formationEligible: false,
      metaGovernance: {
        action: "chamber.create",
        chamberId: "research",
        title: "Research Chamber",
        multiplier: 1.4,
        genesisMembers: ["hm123"],
      },
    },
    { templateId: "system" },
  );
  expect(payload).toMatchObject({
    templateId: "system",
    presetId: "system.chamber.create",
    chamberId: "general",
    metaGovernance: {
      action: "chamber.create",
      chamberId: "research",
      title: "Research Chamber",
      multiplier: 1.4,
      genesisMembers: ["hm123"],
    },
  });
});

test("every registered system action keeps its declared target shape", () => {
  for (const action of Object.keys(SYSTEM_ACTIONS) as SystemActionId[]) {
    const meta = SYSTEM_ACTIONS[action];
    const payload = draftToApiForm(
      {
        ...structuredClone(DEFAULT_DRAFT),
        title: `${meta.label} proposal`,
        chamberId: "general",
        how: "Apply and verify the approved system change.",
        proposalType: "administrative",
        presetId: `system.${action}` as ProposalDraftForm["presetId"],
        formationEligible: false,
        metaGovernance: {
          action,
          ...(meta.requiresChamberId ? { chamberId: "research" } : {}),
          ...(meta.requiresTargetAddress ? { targetAddress: "hm123" } : {}),
          ...(meta.requiresTitle ? { title: "Research Chamber" } : {}),
          ...(meta.showMultiplier ? { multiplier: 1.4 } : {}),
          ...(meta.showGenesisMembers ? { genesisMembers: ["hm123"] } : {}),
        },
      },
      { templateId: "system" },
    );

    expect(payload.metaGovernance).toEqual({
      action,
      ...(meta.requiresChamberId ? { chamberId: "research" } : {}),
      ...(meta.requiresTargetAddress ? { targetAddress: "hm123" } : {}),
      ...(meta.requiresTitle ? { title: "Research Chamber" } : {}),
      ...(meta.showMultiplier ? { multiplier: 1.4 } : {}),
      ...(meta.showGenesisMembers ? { genesisMembers: ["hm123"] } : {}),
    });
  }
});
