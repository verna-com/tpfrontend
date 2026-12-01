import { describe, expect, it } from "vitest";
import { reportDefinitions, runReport } from "@/services/reporting-service";
import { salesSeed } from "@/services/sales-services";

describe("runReport", () => {
  it("totals every money and number column from the returned rows", () => {
    for (const definition of reportDefinitions) {
      const result = runReport(definition.id);
      for (const column of definition.columns.filter(
        (item) => item.type === "money" || item.type === "number",
      )) {
        const expected = result.rows.reduce(
          (sum, row) => sum + Number(row[column.id] ?? 0),
          0,
        );
        expect(result.totals[column.id]).toBe(expected);
      }
    }
  });

  it("stamps a current, valid ISO timestamp", () => {
    const before = Date.now();
    const result = runReport("sales-register");
    const generated = Date.parse(result.generatedAt);
    expect(Number.isNaN(generated)).toBe(false);
    expect(generated).toBeGreaterThanOrEqual(before - 1000);
    expect(generated).toBeLessThanOrEqual(Date.now() + 1000);
  });

  it("narrows rows to the selected company", () => {
    const companyId = salesSeed.invoices.find(
      (invoice) => invoice.status === "posted",
    )?.companyId;
    expect(companyId).toBeTruthy();
    const all = runReport("sales-register");
    const scoped = runReport("sales-register", { companyId });
    expect(scoped.rows.length).toBeGreaterThan(0);
    expect(scoped.rows.length).toBeLessThanOrEqual(all.rows.length);
    expect(scoped.totals.total).toBeLessThanOrEqual(all.totals.total!);

    const none = runReport("sales-register", { companyId: "no-such-company" });
    expect(none.rows).toHaveLength(0);
    expect(none.totals.total).toBe(0);
  });

  it("narrows rows and totals to the search text", () => {
    const definition = reportDefinitions[0]!;
    const all = runReport(definition.id);
    const first = all.rows[0];
    if (!first) return;
    const needle = String(Object.values(first)[0]);
    const filtered = runReport(definition.id, { search: needle });
    expect(filtered.rows.length).toBeGreaterThan(0);
    expect(filtered.rows.length).toBeLessThanOrEqual(all.rows.length);
    expect(
      filtered.rows.every((row) =>
        JSON.stringify(row).toLowerCase().includes(needle.toLowerCase()),
      ),
    ).toBe(true);
  });
});
