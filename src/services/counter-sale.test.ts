// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { mockServices } from "@/services/adapters/mock";
import { discountPercentForHsn } from "@/services/hsn-discount-engine";
import { inventorySeed } from "@/services/inventory-services";
import { salesSeed } from "@/services/sales-services";
import { setMockLatency } from "@/services/mock-latency";
import { useAppStore } from "@/store/use-app-store";
import type { CounterSaleRequest } from "@/types/sales";

/**
 * Counter sale rules from PDF 1 §3 and PDF 2 §5: one confirm posts the
 * invoice, stock OUT and payment receipt; discounts are hard-capped at the
 * signed-in user's maxDiscount%; walk-ins pay in full; tiles need a shade lot.
 */

const scope = { companyId: "company-tp", branchId: "branch-klp" };
const tileLine = {
  variantId: "var-tiles-001-01",
  batchId: "batch-var-tiles-001-01-a",
  quantity: 1,
  unit: "unit-box",
};

beforeEach(() => {
  setMockLatency(false);
  useAppStore.setState({ userId: "user-05" }); // billing-clerk, cap 5%, KLP
});

describe("counterSaleService.create", () => {
  it("posts invoice, stock OUT and credit balance in one step", async () => {
    const request: CounterSaleRequest = {
      customerId: "customer-2",
      lines: [
        {
          ...tileLine,
          discountType: "percent",
          discountValue: 2,
        },
      ],
      paymentMode: "credit",
      amountReceived: 0,
    };
    const movementsBefore = inventorySeed.movements.length;
    const series = salesSeed.numberSeries.find(
      (item) =>
        item.companyId === "company-tp" && item.documentType === "invoice",
    )!;
    const nextBefore = series.nextSequence;

    const invoice = await mockServices.sales.invoices.create(request, scope);

    expect(invoice.invoiceNo).toBe(
      `KLP/INV/26-27/${String(nextBefore).padStart(5, "0")}`,
    );
    expect(series.nextSequence).toBe(nextBefore + 1);
    expect(invoice.status).toBe("posted");
    expect(invoice.paymentStatus).toBe("unpaid");
    expect(invoice.balanceAmount).toBe(invoice.totals.grandTotal);
    expect(invoice.customerId).toBe("customer-2");
    expect(invoice.supplyType).toBe("intra-state");
    expect(invoice.lines[0]!.baseQuantity).toBe(4); // 1 BOX = 4 PCS (PDF 1 §7)
    expect(invoice.lines[0]!.discountValue).toBe(2);

    const movement =
      inventorySeed.movements[inventorySeed.movements.length - 1]!;
    expect(movement.movementType).toBe("SALE");
    expect(movement.referenceId).toBe(invoice.id);
    expect(movement.fromLocationId).toBe("branch-klp-main");
    expect(movement.quantityBase).toBe(4);
    expect(inventorySeed.movements.length).toBe(movementsBefore + 1);
  });

  it("applies the HSN discount when the counter screen omits a discount", async () => {
    const request: CounterSaleRequest = {
      customerId: "customer-2",
      lines: [{ ...tileLine }],
      paymentMode: "credit",
      amountReceived: 0,
    };
    const invoice = await mockServices.sales.invoices.create(request, scope);
    expect(invoice.lines[0]!.discountType).toBe("percent");
    expect(invoice.lines[0]!.discountValue).toBe(5);
  });

  it("applies HSN discounts only inside the from/to window", () => {
    expect(discountPercentForHsn("6907", new Date("2026-03-31"))).toBe(0);
    expect(discountPercentForHsn("6907", new Date("2026-04-01"))).toBe(5);
    expect(discountPercentForHsn("9999", new Date("2026-04-01"))).toBe(0);
  });

  it("hard-caps the discount at the user's maxDiscount%", async () => {
    const request: CounterSaleRequest = {
      customerId: "customer-2",
      lines: [
        {
          ...tileLine,
          discountType: "percent",
          discountValue: 6,
        },
      ],
      paymentMode: "cash",
      amountReceived: 0,
    };
    await expect(
      mockServices.sales.invoices.create(request, scope),
    ).rejects.toThrow("Discount exceeds your 5% limit");
  });

  it("lets the admin bill any discount (no cap)", async () => {
    useAppStore.setState({ userId: "user-01" });
    const request: CounterSaleRequest = {
      customerId: "customer-2",
      lines: [
        {
          ...tileLine,
          discountType: "percent",
          discountValue: 40,
        },
      ],
      paymentMode: "credit",
      amountReceived: 0,
    };
    const invoice = await mockServices.sales.invoices.create(request, scope);
    expect(invoice.lines[0]!.discountValue).toBe(40);
  });

  it("rejects walk-in sales that are not paid in full", async () => {
    const request: CounterSaleRequest = {
      lines: [{ ...tileLine }],
      paymentMode: "cash",
      amountReceived: 0,
    };
    await expect(
      mockServices.sales.invoices.create(request, scope),
    ).rejects.toThrow("Walk-in sales must be paid in full");
  });

  it("requires a shade batch for batch-tracked tiles", async () => {
    const request: CounterSaleRequest = {
      lines: [{ ...tileLine, batchId: undefined }],
      paymentMode: "cash",
      amountReceived: 100000000,
    };
    await expect(
      mockServices.sales.invoices.create(request, scope),
    ).rejects.toThrow("A shade batch is required");
  });

  it("blocks the sale when stock is insufficient", async () => {
    const request: CounterSaleRequest = {
      customerId: "customer-2",
      lines: [{ ...tileLine, quantity: 999999 }],
      paymentMode: "credit",
      amountReceived: 0,
    };
    await expect(
      mockServices.sales.invoices.create(request, scope),
    ).rejects.toThrow("Negative stock is blocked for this company");
  });

  it("requires a reference for upi payments", async () => {
    const request: CounterSaleRequest = {
      customerId: "customer-2",
      lines: [{ ...tileLine }],
      paymentMode: "upi",
      amountReceived: 1,
    };
    await expect(
      mockServices.sales.invoices.create(request, scope),
    ).rejects.toThrow("A UTR or approval reference is required");
  });
});
