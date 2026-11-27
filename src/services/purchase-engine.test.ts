import { describe, expect, it } from "vitest";
import {
  allocateLandedCost,
  calculatePurchaseDocument,
  overReceiptFlag,
  purchaseReturnQuantityAllowed,
  receiptBreakdown,
  threeWayMatch,
  weightVariance,
} from "@/services/purchase-engine";
import type { GoodsReceiptLine, PurchaseLine } from "@/types/purchasing";
import type { TaxRate } from "@/types/product-master";

// Amounts are paise: 10000 is ₹100.
const gst18: TaxRate = {
  id: "gst-18",
  name: "GST 18%",
  gstPercent: 18,
  cessPercent: 0,
  isActive: true,
};

function poLine(overrides: Partial<PurchaseLine> = {}): PurchaseLine {
  return {
    variantId: "v1",
    description: "TMT bar 12 mm",
    hsnCode: "7214",
    purchaseUnit: "kg",
    orderedQty: 10,
    receivedQty: 0,
    rejectedQty: 0,
    billedQty: 0,
    rate: 10000,
    discount: 0,
    taxId: gst18.id,
    ...overrides,
  };
}

function receiptLine(
  overrides: Partial<GoodsReceiptLine> = {},
): GoodsReceiptLine {
  return {
    ...poLine(),
    acceptedQty: 10,
    damagedQty: 0,
    shortQty: 0,
    excessQty: 0,
    serialNumbers: [],
    ...overrides,
  };
}

describe("calculatePurchaseDocument", () => {
  it("adds GST per line and rounds the grand total", () => {
    const totals = calculatePurchaseDocument(
      [poLine()],
      [gst18],
      "intra-state",
    );
    expect(totals).toMatchObject({
      subtotal: 100000,
      tax: 18000,
      grandTotal: 118000,
    });
  });

  it("charges no tax on the document under reverse charge", () => {
    const totals = calculatePurchaseDocument(
      [poLine()],
      [gst18],
      "intra-state",
      true,
    );
    expect(totals.tax).toBe(0);
    expect(totals.grandTotal).toBe(100000);
  });
});

describe("allocateLandedCost", () => {
  const charges = { freight: 300, unloading: 50, insurance: 30, other: 20 };

  it("allocates every rupee of charges by value", () => {
    const lines = allocateLandedCost(
      [
        { quantity: 10, value: 100 },
        { quantity: 30, value: 300 },
      ],
      charges,
      "value",
    );
    expect(lines.reduce((sum, item) => sum + item.landedCost, 0)).toBe(400);
    expect(lines[1]?.landedCostPerUnit).toBe(10);
  });

  it("splits charges into whole paise that still add up to the total", () => {
    const lines = allocateLandedCost(
      [
        { quantity: 1, value: 100 },
        { quantity: 1, value: 100 },
        { quantity: 1, value: 100 },
      ],
      { freight: 100, unloading: 0, insurance: 0, other: 0 },
      "value",
    );
    expect(lines.map((item) => item.landedCost)).toEqual([34, 33, 33]);
  });

  it("returns zero, not NaN, when the allocation basis totals zero", () => {
    const [result] = allocateLandedCost(
      [{ quantity: 5, value: 100 }],
      charges,
      "weight",
    );
    expect(result?.landedCost).toBe(0);
    expect(result?.landedCostPerUnit).toBe(0);
  });
});

describe("receipts and matching", () => {
  it("reports steel weight variance as a percentage", () => {
    expect(weightVariance(800, 790)).toBe(-1.25);
    expect(weightVariance(0, 10)).toBe(0);
  });

  it("requires accepted + rejected + damaged to equal received", () => {
    expect(
      receiptBreakdown({
        receivedQty: 80,
        acceptedQty: 75,
        rejectedQty: 0,
        damagedQty: 5,
      }).valid,
    ).toBe(true);
    expect(
      receiptBreakdown({
        receivedQty: 80,
        acceptedQty: 70,
        rejectedQty: 0,
        damagedQty: 5,
      }),
    ).toMatchObject({ valid: false, shortQty: 5 });
  });

  it("flags over-receipt beyond tolerance", () => {
    expect(overReceiptFlag(100, 102, 2)).toBe(false);
    expect(overReceiptFlag(100, 103, 2)).toBe(true);
  });

  it("flags a bill price outside tolerance", () => {
    const result = threeWayMatch(
      poLine(),
      receiptLine(),
      poLine({ rate: 10600 }),
      3,
    );
    expect(result.status).toBe("price-variance");
    expect(
      threeWayMatch(poLine(), receiptLine(), poLine({ rate: 10200 }), 3).status,
    ).toBe("matched");
  });

  it("blocks returning more than was received", () => {
    expect(purchaseReturnQuantityAllowed(10, 4, 6)).toBe(true);
    expect(purchaseReturnQuantityAllowed(10, 4, 7)).toBe(false);
  });
});
