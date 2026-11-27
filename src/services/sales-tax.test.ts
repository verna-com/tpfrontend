import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  amountInWords,
  calculateDocument,
  calculateLine,
  determineSupplyType,
  tileQuantityWithBreakage,
  type SalesLineInput,
} from "@/services/sales-tax";
import type { TaxRate } from "@/types/product-master";

// All amounts are paise: 10000 is ₹100.
const gst18: TaxRate = {
  id: "gst-18",
  name: "GST 18%",
  gstPercent: 18,
  cessPercent: 0,
  isActive: true,
};

function line(overrides: Partial<SalesLineInput> = {}): SalesLineInput {
  return {
    variantId: "v1",
    description: "Vitrified tile 600x600",
    hsnCode: "6907",
    quantity: 10,
    unit: "box",
    rate: 10000,
    priceListSource: "retail",
    taxRate: gst18,
    taxInclusive: false,
    taxId: gst18.id,
    ...overrides,
  };
}

describe("calculateLine", () => {
  it("splits intra-state GST equally into CGST and SGST", () => {
    const result = calculateLine(line(), "intra-state");
    expect(result.taxableValue).toBe(100000);
    expect(result.cgst).toBe(9000);
    expect(result.sgst).toBe(9000);
    expect(result.igst).toBe(0);
    expect(result.lineTotal).toBe(118000);
  });

  it("charges IGST only for inter-state supply", () => {
    const result = calculateLine(line(), "inter-state");
    expect(result).toMatchObject({ cgst: 0, sgst: 0, igst: 18000 });
  });

  it("back-calculates taxable value for tax-inclusive rates", () => {
    const result = calculateLine(
      line({ quantity: 1, rate: 118000, taxInclusive: true }),
      "intra-state",
    );
    expect(result.taxableValue).toBe(100000);
    expect(result.lineTotal).toBe(118000);
  });

  it("applies percent and amount discounts before tax", () => {
    const percent = calculateLine(
      line({
        quantity: 2,
        rate: 50000,
        discountType: "percent",
        discountValue: 10,
      }),
      "intra-state",
    );
    expect(percent.taxableValue).toBe(90000);
    const amount = calculateLine(
      line({
        quantity: 2,
        rate: 50000,
        discountType: "amount",
        discountValue: 5000,
      }),
      "intra-state",
    );
    expect(amount.taxableValue).toBe(95000);
  });

  it("keeps CGST + SGST equal to total GST when the tax has odd paise", () => {
    // ₹1.05 × 18% = 18.9 paise → 19 paise, which cannot split evenly.
    const result = calculateLine(
      line({ quantity: 1, rate: 105 }),
      "intra-state",
    );
    expect(result.cgst + result.sgst).toBe(19);
  });

  it("separates compensation cess from GST", () => {
    const result = calculateLine(
      line({ taxRate: { ...gst18, gstPercent: 28, cessPercent: 12 } }),
      "intra-state",
    );
    expect(result).toMatchObject({ cgst: 14000, sgst: 14000, cess: 12000 });
    expect(result.lineTotal).toBe(140000);
  });

  it("reports margin against the cost at sale", () => {
    const result = calculateLine(
      line({ quantity: 3, rate: 10000, costAtSale: 7000 }),
      "intra-state",
    );
    expect(result.marginValue).toBe(9000);
  });
});

describe("calculateDocument", () => {
  it("rounds the grand total to the nearest rupee and reports the round-off", () => {
    const lines = [
      calculateLine(line({ quantity: 1, rate: 1010 }), "intra-state"),
      calculateLine(line({ quantity: 3, rate: 3333 }), "intra-state"),
    ];
    const totals = calculateDocument(lines);
    expect(totals.grandTotal % 100).toBe(0);
    const beforeRound =
      totals.taxableValue +
      totals.cgst +
      totals.sgst +
      totals.igst +
      totals.cess;
    expect(totals.grandTotal - beforeRound).toBe(totals.roundOff);
    expect(Math.abs(totals.roundOff)).toBeLessThanOrEqual(50);
    // ₹11.92 + ₹117.99 = ₹129.91, rounded to ₹130.
    expect(totals.grandTotal).toBe(13000);
    expect(totals.amountInWords).toBe("one hundred thirty rupees only");
  });
});

describe("properties over random lines", () => {
  const taxRate = fc
    .constantFrom(0, 5, 12, 18, 28)
    .map((gstPercent): TaxRate => ({ ...gst18, gstPercent }));
  const input = fc.record({
    quantity: fc.integer({ min: 1, max: 500 }),
    rate: fc.integer({ min: 1, max: 5_000_000 }),
    discountType: fc.constantFrom("percent" as const, "amount" as const),
    discountValue: fc.integer({ min: 0, max: 100 }),
    taxInclusive: fc.boolean(),
    taxRate,
    supplyType: fc.constantFrom("intra-state" as const, "inter-state" as const),
  });

  it("produces whole paise that add up exactly", () => {
    fc.assert(
      fc.property(input, ({ supplyType, ...overrides }) => {
        const result = calculateLine(line(overrides), supplyType);
        const amounts = [
          result.taxableValue,
          result.cgst,
          result.sgst,
          result.igst,
          result.cess,
          result.lineTotal,
        ];
        expect(amounts.every(Number.isInteger)).toBe(true);
        expect(amounts.every((amount) => amount >= 0)).toBe(true);
        expect(result.lineTotal).toBe(
          result.taxableValue +
            result.cgst +
            result.sgst +
            result.igst +
            result.cess,
        );
        if (supplyType === "intra-state")
          expect(Math.abs(result.cgst - result.sgst)).toBeLessThanOrEqual(1);
        else expect(result.cgst + result.sgst).toBe(0);
      }),
    );
  });

  it("keeps a tax-inclusive line total equal to the discounted gross", () => {
    fc.assert(
      fc.property(input, ({ supplyType, ...overrides }) => {
        const result = calculateLine(
          line({ ...overrides, discountType: "percent", taxInclusive: true }),
          supplyType,
        );
        const gross = Math.round(overrides.rate * overrides.quantity);
        const discounted =
          gross - Math.round((gross * overrides.discountValue) / 100);
        expect(result.lineTotal).toBe(discounted);
      }),
    );
  });

  it("never lets a document total drift from the sum of its lines", () => {
    fc.assert(
      fc.property(fc.array(input, { minLength: 1, maxLength: 8 }), (inputs) => {
        const lines = inputs.map(({ supplyType, ...overrides }) =>
          calculateLine(line(overrides), supplyType),
        );
        const totals = calculateDocument(lines);
        const lineSum = lines.reduce((sum, item) => sum + item.lineTotal, 0);
        expect(totals.grandTotal - totals.roundOff).toBe(lineSum);
        expect(totals.grandTotal % 100).toBe(0);
      }),
    );
  });
});

describe("helpers", () => {
  it("treats the same state code as intra-state", () => {
    expect(determineSupplyType("32", "32")).toBe("intra-state");
    expect(determineSupplyType("32", "33")).toBe("inter-state");
  });

  it("adds the breakage allowance to tile quantities", () => {
    expect(tileQuantityWithBreakage(100, 2)).toBe(102);
  });

  it("writes paise amounts in Indian lakh/crore words", () => {
    expect(amountInWords(0)).toBe("Zero rupees only");
    expect(amountInWords(123456700)).toBe(
      "twelve lakh thirty four thousand five hundred sixty seven rupees only",
    );
    expect(amountInWords(10000000000)).toBe("ten crore rupees only");
  });
});
