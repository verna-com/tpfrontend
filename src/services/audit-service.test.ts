import { beforeEach, describe, expect, it } from "vitest";
import { auditDiff, auditService } from "@/services/audit-service";
import type { AuditEntry } from "@/types/audit";

const input: Omit<AuditEntry, "id" | "previousHash" | "hash"> = {
  entityType: "invoice",
  entityId: "inv-1",
  action: "post",
  actorId: "u1",
  actorRole: "accountant",
  changedFields: ["status"],
  source: "ui",
  correlationId: "corr-1",
  at: "2026-10-23T10:00:00+05:30",
  result: "success",
};

describe("auditService", () => {
  beforeEach(() => auditService.clearDemo());

  it("chains each entry to the previous hash", () => {
    const first = auditService.record(input);
    const second = auditService.record({ ...input, entityId: "inv-2" });
    expect(first.previousHash).toBe("GENESIS");
    expect(second.previousHash).toBe(first.hash);
    expect(auditService.verify()).toEqual({ valid: true });
  });

  it("detects an edited entry", async () => {
    auditService.record(input);
    const target = auditService.record({ ...input, entityId: "inv-2" });
    auditService.record({ ...input, entityId: "inv-3" });
    const { rows } = await auditService.list();
    const stored = rows.find((row) => row.id === target.id);
    if (stored) stored.result = "blocked";
    expect(auditService.verify()).toEqual({
      valid: false,
      brokenEntryId: target.id,
    });
  });
});

describe("auditDiff", () => {
  it("lists exactly the changed fields", () => {
    expect(
      auditDiff(
        { rate: 100, unit: "box", tags: ["a"] },
        { rate: 110, unit: "box", tags: ["a"], hsn: "6907" },
      ),
    ).toEqual(["rate", "hsn"]);
  });
});
