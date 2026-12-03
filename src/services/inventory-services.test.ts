import { describe, expect, it } from "vitest";
import {
  convertInventoryQuantity,
  inventorySeed,
  stockAlertSummary,
  StockPostingService,
  stockService,
} from "@/services/inventory-services";
import type { StockPostingRequest } from "@/types/inventory";

const service = new StockPostingService();
let sequence = 0;

/** Each test uses its own variant ID so seeded stock never interferes. */
function freshVariant() {
  sequence += 1;
  return `test-variant-${sequence}`;
}

function movement(
  variantId: string,
  overrides: Partial<StockPostingRequest["movement"]> = {},
): StockPostingRequest {
  return {
    movement: {
      movementType: "RECEIPT",
      variantId,
      toLocationId: "L1",
      quantityBase: 10,
      enteredQuantity: 10,
      enteredUnit: "box",
      unitCost: 50,
      createdBy: "u1",
      companyId: inventorySeed.settings[0]!.companyId,
      branchId: "b1",
      ...overrides,
    },
  };
}

describe("convertInventoryQuantity", () => {
  const conversions = [
    { baseUnit: "sqft", alternateUnits: [{ unit: "box", factorToBase: 15.5 }] },
  ];

  it("converts alternate units to the base unit", () => {
    expect(convertInventoryQuantity(4, "box", "sqft", conversions)).toBe(62);
    expect(convertInventoryQuantity(4, "sqft", "sqft", conversions)).toBe(4);
  });

  it("rejects units without a valid conversion", () => {
    expect(() =>
      convertInventoryQuantity(1, "pallet", "sqft", conversions),
    ).toThrow();
  });
});

describe("stock balances", () => {
  it("adds receipts and subtracts sales at a location and across locations", async () => {
    const variant = freshVariant();
    await service.post(movement(variant));
    await service.post(
      movement(variant, {
        movementType: "SALE",
        toLocationId: undefined,
        fromLocationId: "L1",
        quantityBase: 4,
        enteredQuantity: 4,
      }),
    );
    expect(stockService.balanceFor(variant, "L1").onHand).toBe(6);
    expect(stockService.balanceFor(variant).onHand).toBe(6);
    expect(stockService.balanceFor(variant).valueAtCost).toBe(300);
  });

  it("counts a transfer once per location and zero overall", async () => {
    const variant = freshVariant();
    await service.post(movement(variant));
    await service.post(
      movement(variant, {
        movementType: "TRANSFER_OUT",
        fromLocationId: "L1",
        toLocationId: "L2",
        quantityBase: 3,
        enteredQuantity: 3,
      }),
    );
    expect(stockService.balanceFor(variant, "L1").onHand).toBe(7);
    expect(stockService.balanceFor(variant, "L2").onHand).toBe(3);
    expect(stockService.balanceFor(variant).onHand).toBe(10);
  });

  it("blocks outbound movements that would make stock negative", async () => {
    const variant = freshVariant();
    await service.post(
      movement(variant, { quantityBase: 2, enteredQuantity: 2 }),
    );
    await expect(
      service.post(
        movement(variant, {
          movementType: "SALE",
          toLocationId: undefined,
          fromLocationId: "L1",
          quantityBase: 5,
          enteredQuantity: 5,
        }),
      ),
    ).rejects.toThrow("Negative stock is blocked");
  });

  it("lets a location opt in to negative stock (PDF 1 §3)", async () => {
    const variant = freshVariant();
    inventorySeed.locations.push({
      id: "L-NEG",
      companyId: inventorySeed.settings[0]!.companyId,
      branchId: "b1",
      name: "Negative-allowed location",
      code: "NEG",
      type: "warehouse",
      isSellable: true,
      allowNegativeStock: true,
      status: "active",
    });
    await service.post(
      movement(variant, {
        toLocationId: "L-NEG",
        quantityBase: 2,
        enteredQuantity: 2,
      }),
    );
    const posted = await service.post(
      movement(variant, {
        movementType: "SALE",
        toLocationId: undefined,
        fromLocationId: "L-NEG",
        quantityBase: 5,
        enteredQuantity: 5,
      }),
    );
    expect(posted.fromLocationId).toBe("L-NEG");
    expect(stockService.balanceFor(variant, "L-NEG").onHand).toBe(-3);
  });
});

describe("reversals", () => {
  it("appends a reversal that cancels the original movement", async () => {
    const variant = freshVariant();
    const receipt = await service.post(movement(variant));
    const reversal = await service.reverse(receipt.id, "Wrong supplier", "u1");

    expect(reversal).toMatchObject({
      movementType: "REVERSAL",
      fromLocationId: "L1",
    });
    expect(stockService.balanceFor(variant, "L1").onHand).toBe(0);
    expect(stockService.balanceFor(variant).valueAtCost).toBe(0);
    expect(
      inventorySeed.movements.find((item) => item.id === receipt.id)?.status,
    ).toBe("reversed");
    await expect(service.reverse(receipt.id, "Again", "u1")).rejects.toThrow();
  });

  it("leaves the original untouched when the reversal is blocked", async () => {
    const variant = freshVariant();
    const receipt = await service.post(movement(variant));
    await service.post(
      movement(variant, {
        movementType: "SALE",
        toLocationId: undefined,
        fromLocationId: "L1",
        quantityBase: 8,
        enteredQuantity: 8,
      }),
    );
    await expect(
      service.reverse(receipt.id, "Late correction", "u1"),
    ).rejects.toThrow("Negative stock is blocked");
    expect(
      inventorySeed.movements.find((item) => item.id === receipt.id)?.status,
    ).toBe("posted");
  });
});

describe("stock balances list", () => {
  it("matches balanceFor for every variant and location", async () => {
    const companyId = inventorySeed.settings[0]!.companyId;
    const result = await stockService.balances({
      companyId,
      page: 1,
      pageSize: 100_000,
      filters: { includeZero: true },
    });
    expect(result.rows.length).toBeGreaterThan(0);
    for (const row of result.rows) {
      const { sku, productName, ...balance } = row;
      void sku;
      void productName;
      expect(balance).toEqual(
        stockService.balanceFor(row.variantId, row.locationId),
      );
    }
  });
});

describe("simplified stock view (PDF 2 §4)", () => {
  it("derives current stock as In − Out on every balance row", async () => {
    const companyId = inventorySeed.settings[0]!.companyId;
    const result = await stockService.balances({
      companyId,
      page: 1,
      pageSize: 100_000,
      filters: { includeZero: true },
    });
    expect(result.rows.length).toBeGreaterThan(0);
    for (const row of result.rows)
      expect(row.onHand).toBe(row.inQty - row.outQty);
  });

  it("attaches the purchase threshold to sellable balances", async () => {
    const companyId = inventorySeed.settings[0]!.companyId;
    const result = await stockService.balances({
      companyId,
      page: 1,
      pageSize: 100_000,
    });
    const mainRows = result.rows.filter((row) =>
      row.locationId.endsWith("-main"),
    );
    expect(mainRows.length).toBeGreaterThan(0);
    for (const row of mainRows)
      expect(row.purchaseThreshold).toBeGreaterThanOrEqual(30);
  });

  it("counts low and out-of-stock items for the dashboard alert", () => {
    const summary = stockAlertSummary("company-tp", "branch-klp");
    expect(summary.low).toBeGreaterThan(0);
    expect(summary.out).toBeGreaterThanOrEqual(0);
  });
});
