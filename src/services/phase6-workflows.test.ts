// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { inventorySeed } from "@/services/inventory-services";
import { mockServices } from "@/services/adapters/mock";
import { mockAuthService } from "@/services/mock-auth-service";
import { setMockLatency } from "@/services/mock-latency";
import { useAppStore } from "@/store/use-app-store";
import type { Scope } from "@/services/ports";

const scope: Scope = {
  companyId: "company-tp",
  branchId: "branch-klp",
  divisionId: null,
};
const variantId = "var-tiles-001-01";
const batchId = "batch-var-tiles-001-01-a";

beforeEach(() => {
  setMockLatency(false);
  const user = mockAuthService.findUserForRole("admin");
  if (!user) throw new Error("Missing admin fixture");
  useAppStore.setState({ userId: user.id });
});

describe("Phase 6 transactional workflow", () => {
  it("posts purchase, stock, billing, receipts, supplier payment and reconciles", async () => {
    expect((await mockServices.accounts.reconcile(scope)).reconciled).toBe(
      true,
    );

    const grn = await mockServices.purchasing.goodsReceipts.create(
      {
        supplierId: "supplier-6",
        locationId: "branch-klp-main",
        lines: [
          {
            variantId,
            batchId,
            orderedQty: 10,
            receivedQty: 10,
            acceptedQty: 9,
            damagedQty: 1,
            rejectedQty: 0,
            rate: 100_000,
            purchaseUnit: "unit-box",
          },
        ],
      },
      scope,
    );
    expect(grn.status).toBe("draft");
    expect(grn.lines[0]?.batchId).toBe(batchId);

    const postedGrn = await mockServices.purchasing.goodsReceipts.confirm(
      grn.id,
      { damagedLocationId: "branch-klp-damaged" },
      scope,
    );
    expect(postedGrn.status).toBe("posted");
    expect(postedGrn.grnNo).toMatch(/^KLP\/GRN\/26-27\/\d{5}$/);
    const receiptMovements = inventorySeed.movements.filter(
      (movement) => movement.referenceId === grn.id,
    );
    expect(receiptMovements).toHaveLength(2);
    expect(
      receiptMovements.find((movement) => movement.movementType === "RECEIPT")
        ?.quantityBase,
    ).toBe(36);
    expect(
      receiptMovements.find((movement) => movement.movementType === "DAMAGE")
        ?.quantityBase,
    ).toBe(4);
    expect(
      receiptMovements.every((movement) => movement.batchId === batchId),
    ).toBe(true);

    const bill = await mockServices.purchasing.supplierBills.create(
      {
        grnIds: [grn.id],
        supplierInvoiceNo: `SUP-${Date.now()}`,
      },
      scope,
    );
    const postedBill = await mockServices.purchasing.supplierBills.confirm(
      bill.id,
      {},
      scope,
    );
    expect(postedBill.status).toBe("posted");
    expect(postedBill.supplyType).toBe("inter-state");
    expect(postedBill.totals.tax).toBeGreaterThan(0);
    expect(postedBill.openItemId).toBeTruthy();
    expect(
      inventorySeed.movements.filter(
        (movement) => movement.referenceId === grn.id,
      ),
    ).toHaveLength(2);

    const draft = await mockServices.sales.invoices.createDraft(
      {
        customerId: "customer-walk-in",
        lines: [
          {
            variantId,
            batchId,
            quantity: 1,
            unit: "unit-box",
            rate: 200_000,
          },
        ],
      },
      scope,
    );
    expect(draft.status).toBe("draft");
    const invoice = await mockServices.sales.invoices.confirm(
      draft.id,
      { locationId: "branch-klp-main" },
      scope,
    );
    expect(invoice.status).toBe("posted");
    expect(invoice.supplyType).toBe("intra-state");
    expect(invoice.totals.cgst).toBeGreaterThan(0);
    expect(invoice.totals.igst).toBe(0);
    expect(invoice.openItemId).toBeTruthy();
    const saleMovements = inventorySeed.movements.filter(
      (movement) => movement.referenceId === invoice.id,
    );
    expect(saleMovements).toHaveLength(1);
    expect(saleMovements[0]?.movementType).toBe("SALE");
    expect(saleMovements[0]?.quantityBase).toBe(4);

    const receipt = await mockServices.accounts.receipts.record(
      {
        customerId: invoice.customerId,
        amount: invoice.totals.grandTotal,
        mode: "bank-transfer",
        reference: `UTR-${Date.now()}`,
        allocationMode: "manual",
        allocations: [
          {
            openItemId: invoice.openItemId!,
            amount: invoice.totals.grandTotal,
          },
        ],
      },
      scope,
    );
    expect(receipt.unallocatedAmount).toBe(0);
    expect(
      (await mockServices.sales.invoices.get(invoice.id, scope))?.paymentStatus,
    ).toBe("paid");

    const payment = await mockServices.accounts.payments.record(
      {
        supplierId: postedBill.supplierId,
        amount: postedBill.totals.grandTotal,
        mode: "bank-transfer",
        reference: `SUP-UTR-${Date.now()}`,
        allocationMode: "manual",
        allocations: [
          {
            openItemId: postedBill.openItemId!,
            amount: postedBill.totals.grandTotal,
          },
        ],
      },
      scope,
    );
    expect(payment.unallocatedAmount).toBe(0);
    expect(
      (await mockServices.purchasing.supplierBills.get(postedBill.id, scope))
        ?.paymentStatus,
    ).toBe("paid");

    const reconciliation = await mockServices.accounts.reconcile(scope);
    expect(reconciliation).toMatchObject({
      reconciled: true,
      stock: { differences: [] },
      parties: { differences: [] },
      openItems: { differences: [], orphanAllocations: [] },
      payments: { differences: [] },
    });
  });

  it("replays a concurrent double submit once and rejects key reuse with another payload", async () => {
    const key = `phase6-counter-${Date.now()}`;
    const request = {
      customerId: "customer-walk-in",
      lines: [
        {
          variantId,
          batchId,
          quantity: 1,
          unit: "unit-box",
          rate: 200_000,
          discountValue: 0,
        },
      ],
      paymentMode: "cash" as const,
      amountReceived: 200_000,
    };
    const [first, second] = await Promise.all([
      mockServices.sales.invoices.create(request, scope, {
        idempotencyKey: key,
      }),
      mockServices.sales.invoices.create(request, scope, {
        idempotencyKey: key,
      }),
    ]);
    expect(second).toEqual(first);
    expect(first.paidAmount).toBe(200_000);
    expect(first.balanceAmount).toBe(0);
    expect(
      inventorySeed.movements.filter(
        (movement) => movement.referenceId === first.id,
      ),
    ).toHaveLength(1);
    await expect(
      mockServices.sales.invoices.create(
        { ...request, amountReceived: 199_900 },
        scope,
        { idempotencyKey: key },
      ),
    ).rejects.toThrow("different payload");
    expect((await mockServices.accounts.reconcile(scope)).reconciled).toBe(
      true,
    );
  });
});
