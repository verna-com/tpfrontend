import { describe, expect, it } from "vitest";
import {
  automationRunAllowed,
  canDecide,
  checkApproval,
  conditionMatches,
  createSnapshot,
  isSnapshotValid,
  matchesConditions,
} from "@/services/workflow-engine";
import type { ApprovalPolicy, ApprovalRequest } from "@/types/workflow";

function policy(overrides: Partial<ApprovalPolicy> = {}): ApprovalPolicy {
  return {
    id: "p1",
    companyId: "co1",
    name: "Invoice control",
    documentType: "INVOICE_DISCOUNT",
    action: "post",
    conditions: [{ field: "amount", operator: ">=", value: 100000 }],
    steps: [],
    isActive: true,
    priority: 1,
    version: 1,
    effectiveFrom: "2026-01-01",
    createdBy: "u1",
    ...overrides,
  } as ApprovalPolicy;
}

describe("conditions", () => {
  it("evaluates comparison, list, range and text operators", () => {
    const doc = { amount: 150, branch: "kochi", note: "Urgent delivery" };
    expect(
      conditionMatches({ field: "amount", operator: ">", value: 100 }, doc),
    ).toBe(true);
    expect(
      conditionMatches({ field: "amount", operator: "<", value: 100 }, doc),
    ).toBe(false);
    expect(
      conditionMatches(
        { field: "branch", operator: "in", value: ["kochi", "thrissur"] },
        doc,
      ),
    ).toBe(true);
    expect(
      conditionMatches(
        { field: "amount", operator: "between", value: [100, 200] },
        doc,
      ),
    ).toBe(true);
    expect(
      conditionMatches(
        { field: "note", operator: "contains", value: "urgent" },
        doc,
      ),
    ).toBe(true);
  });

  it("requires every AND condition to match", () => {
    const conditions = [
      {
        field: "amount",
        operator: ">=" as const,
        value: 100000,
        group: "AND" as const,
      },
      {
        field: "discount",
        operator: ">" as const,
        value: 10,
        group: "AND" as const,
      },
    ];
    expect(matchesConditions(conditions, { amount: 200000, discount: 5 })).toBe(
      false,
    );
    expect(
      matchesConditions(conditions, { amount: 200000, discount: 15 }),
    ).toBe(true);
  });

  it("requires at least one OR condition alongside all AND conditions", () => {
    const conditions = [
      { field: "amount", operator: ">=" as const, value: 1000 },
      {
        field: "discount",
        operator: ">" as const,
        value: 10,
        group: "OR" as const,
      },
      {
        field: "creditHold",
        operator: "=" as const,
        value: true,
        group: "OR" as const,
      },
    ];
    expect(
      matchesConditions(conditions, {
        amount: 5000,
        discount: 0,
        creditHold: false,
      }),
    ).toBe(false);
    expect(
      matchesConditions(conditions, {
        amount: 5000,
        discount: 0,
        creditHold: true,
      }),
    ).toBe(true);
    expect(matchesConditions(conditions, { amount: 500, discount: 20 })).toBe(
      false,
    );
  });
});

describe("checkApproval", () => {
  const input = {
    documentType: "INVOICE_DISCOUNT",
    action: "post",
    document: { amount: 250000 },
  } as const;

  it("selects the highest-priority matching active policy", () => {
    const result = checkApproval(
      [policy({ id: "low", priority: 1 }), policy({ id: "high", priority: 5 })],
      input,
    );
    expect(result.required && result.policy.id).toBe("high");
  });

  it("does not require approval below the threshold or for inactive policies", () => {
    expect(
      checkApproval([policy()], { ...input, document: { amount: 50 } })
        .required,
    ).toBe(false);
    expect(checkApproval([policy({ isActive: false })], input).required).toBe(
      false,
    );
  });
});

describe("decisions and automation", () => {
  const request = { status: "pending", snapshotHash: "" } as ApprovalRequest;

  it("invalidates a request when the document changes after submission", () => {
    const document = { amount: 100 };
    const pending = { ...request, snapshotHash: createSnapshot(document).hash };
    expect(isSnapshotValid(pending, document)).toBe(true);
    expect(isSnapshotValid(pending, { amount: 101 })).toBe(false);
  });

  it("blocks self-approval and decisions on closed requests", () => {
    expect(canDecide(request, "u1", "u1").allowed).toBe(false);
    expect(canDecide(request, "u2", "u1").allowed).toBe(true);
    expect(
      canDecide({ ...request, status: "approved" }, "u2", "u1").allowed,
    ).toBe(false);
  });

  it("enforces cooldown per record and a daily run limit", () => {
    const runs = [
      { ruleId: "r1", recordRef: "doc-1", startedAt: "2026-10-23T09:00:00Z" },
    ];
    expect(
      automationRunAllowed(runs, "r1", "doc-1", "2026-10-23T10:00:00Z", 2, 5),
    ).toMatchObject({
      allowed: false,
      duplicate: true,
    });
    expect(
      automationRunAllowed(runs, "r1", "doc-2", "2026-10-23T10:00:00Z", 2, 5)
        .allowed,
    ).toBe(true);
    expect(
      automationRunAllowed(runs, "r1", "doc-2", "2026-10-23T10:00:00Z", 2, 1),
    ).toMatchObject({
      allowed: false,
      limitReached: true,
    });
  });
});
