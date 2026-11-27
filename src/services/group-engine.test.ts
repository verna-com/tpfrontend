import { describe, expect, it } from "vitest";
import {
  calculateTax,
  netPair,
  priceTransfer,
  resolveScope,
} from "@/services/group-engine";
import type { InterCompanyTransaction, UserScope } from "@/types/group";

const scope: UserScope = {
  userId: "u1",
  companyAccess: [
    {
      companyId: "co1",
      role: "manager",
      branchIds: ["b1"],
      divisionIds: ["d1"],
      canViewGroup: false,
    },
    {
      companyId: "co2",
      role: "viewer",
      branchIds: ["b2"],
      divisionIds: [],
      canViewGroup: true,
    },
  ],
  defaultCompanyId: "co1",
  defaultBranchId: "b1",
};

function transaction(
  overrides: Partial<InterCompanyTransaction>,
): InterCompanyTransaction {
  return {
    id: "ic-1",
    icNo: "IC-1",
    type: "STOCK_TRANSFER",
    fromCompanyId: "co1",
    toCompanyId: "co2",
    originDocumentRef: "TR-1",
    amountExcludingTax: 0,
    taxAmount: 0,
    totalAmount: 0,
    pricingBasis: "at-cost",
    status: "posted",
    settledAmount: 0,
    ...overrides,
  } as InterCompanyTransaction;
}

describe("resolveScope", () => {
  it("never returns companies the user was not granted", () => {
    const result = resolveScope(scope, "u1", ["co2", "co9"]);
    expect(result.companyIds).toEqual(["co2"]);
    expect(result.branchIds).toEqual(["b2"]);
  });

  it("returns nothing for a scope that belongs to another user", () => {
    expect(resolveScope(scope, "u2").companyIds).toEqual([]);
  });
});

describe("inter-company pricing and tax", () => {
  it("applies cost-plus markup and at-cost pricing", () => {
    expect(
      priceTransfer(1000, { basis: "cost-plus-percent", markupPercent: 10 }),
    ).toBe(1100);
    expect(priceTransfer(1000, { basis: "at-cost" })).toBe(1000);
  });

  it("splits same-state tax without losing a rupee and skips non-supply", () => {
    const tax = calculateTax(1005, "taxable-supply", true, 18);
    expect(tax.cgst + tax.sgst).toBe(tax.total);
    expect(calculateTax(1000, "non-supply", true).total).toBe(0);
    expect(calculateTax(1000, "taxable-supply", false)).toMatchObject({
      igst: 180,
      cgst: 0,
    });
  });

  it("nets reciprocal balances and ignores cancelled transactions", () => {
    const transactions = [
      transaction({ id: "a", totalAmount: 1000, settledAmount: 200 }),
      transaction({
        id: "b",
        fromCompanyId: "co2",
        toCompanyId: "co1",
        totalAmount: 300,
      }),
      transaction({ id: "c", totalAmount: 5000, status: "cancelled" }),
    ];
    expect(netPair(transactions, "co1", "co2")).toBe(500);
  });
});
