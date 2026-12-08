// @vitest-environment node
import { beforeAll, describe, expect, it } from "vitest";
import { setMockLatency } from "@/services/mock-latency";
import { auditLogService } from "@/services/administration-services";
import { auditEntries } from "@/mocks/administration-seed";

const scope = { companyId: "company-tp", branchId: null, divisionId: null };

beforeAll(() => setMockLatency(false));

describe("Administration audit log service", () => {
  it("lists every seeded entry for the company scope, newest first", async () => {
    const result = await auditLogService.list({
      ...scope,
      page: 1,
      pageSize: 100,
    });
    expect(result.total).toBe(auditEntries.length);
    const timestamps = result.rows.map((row) => row.timestamp);
    expect([...timestamps].sort().reverse()).toEqual(timestamps);
  });

  it("filters entries to the selected branch", async () => {
    const result = await auditLogService.list({
      ...scope,
      branchId: "branch-klp",
      page: 1,
      pageSize: 100,
    });
    expect(result.total).toBeGreaterThan(0);
    expect(
      result.rows.every(
        (row) => row.branchId === undefined || row.branchId === "branch-klp",
      ),
    ).toBe(true);
  });

  it("hides entries from companies outside the allowed set", async () => {
    const result = await auditLogService.list({
      page: 1,
      pageSize: 100,
      allowedCompanyIds: ["company-other"],
    });
    expect(result.total).toBe(0);
  });

  it("supports search and pagination", async () => {
    const firstPage = await auditLogService.list({
      ...scope,
      page: 1,
      pageSize: 3,
    });
    expect(firstPage.rows).toHaveLength(3);
    const secondPage = await auditLogService.list({
      ...scope,
      page: 2,
      pageSize: 3,
    });
    expect(secondPage.rows).toHaveLength(3);
    expect(secondPage.rows[0]!.id).not.toBe(firstPage.rows[0]!.id);

    const searched = await auditLogService.list({
      ...scope,
      page: 1,
      pageSize: 100,
      search: "employee",
    });
    expect(searched.total).toBeGreaterThan(0);
    expect(searched.total).toBeLessThan(auditEntries.length);
  });
});
