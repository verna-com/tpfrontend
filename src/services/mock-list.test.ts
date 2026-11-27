import { describe, expect, it } from "vitest";
import { pageOf, scopedPage } from "@/services/mock-list";

const rows = [
  { id: "a", companyId: "c1", no: "INV-2", totals: { grandTotal: 500 } },
  { id: "b", companyId: "c1", no: "INV-10", totals: { grandTotal: 90 } },
  { id: "c", companyId: "c2", no: "INV-1", totals: { grandTotal: 300 } },
];

describe("pageOf", () => {
  it("sorts by nested fields, also as table column ids spell them", () => {
    const ids = (sortId: string, desc = false) =>
      pageOf(rows, { sort: { id: sortId, desc } }).rows.map((row) => row.id);
    expect(ids("totals.grandTotal")).toEqual(["b", "c", "a"]);
    expect(ids("totals_grandTotal", true)).toEqual(["a", "c", "b"]);
  });

  it("sorts document numbers naturally", () => {
    expect(
      pageOf(rows, { sort: { id: "no", desc: false } }).rows.map((r) => r.no),
    ).toEqual(["INV-1", "INV-2", "INV-10"]);
  });

  it("searches, then pages, and reports the filtered total", () => {
    const result = pageOf(rows, { search: "inv-1", page: 1, pageSize: 1 });
    expect(result.total).toBe(2);
    expect(result.rows).toHaveLength(1);
  });
});

describe("scopedPage", () => {
  it("keeps rows outside the company out of results and totals", () => {
    const result = scopedPage(rows, { companyId: "c1" });
    expect(result.total).toBe(2);
    expect(result.rows.map((row) => row.id)).toEqual(["a", "b"]);
  });
});
