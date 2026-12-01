import { describe, expect, it } from "vitest";
import {
  ageing,
  allocateManual,
  allocateOldestFirst,
  applyAllocations,
  checkCredit,
  LedgerPostingService,
  reconcile,
} from "@/services/accounts-engine";
import type { OpenItem } from "@/types/accounts";

function openItem(overrides: Partial<OpenItem> = {}): OpenItem {
  return {
    id: "oi-1",
    partyType: "customer",
    partyId: "c1",
    documentId: "inv-1",
    documentNo: "INV-1",
    documentDate: "2026-09-01",
    dueDate: "2026-09-01",
    originalAmount: 100,
    allocatedAmount: 0,
    outstandingAmount: 100,
    disputed: false,
    status: "open",
    companyId: "co1",
    branchId: "br1",
    ...overrides,
  };
}

const entry = {
  partyType: "customer" as const,
  partyId: "c1",
  companyId: "co1",
  branchId: "br1",
  voucherType: "INVOICE" as const,
  voucherId: "INV-1",
  date: "2026-10-01",
  narration: "Sale",
};

describe("LedgerPostingService", () => {
  it("keeps a running balance per party", () => {
    const ledger = new LedgerPostingService();
    ledger.post({ ...entry, debit: 1000, credit: 0 });
    const receipt = ledger.post({
      ...entry,
      voucherType: "RECEIPT",
      voucherId: "RCT-1",
      debit: 0,
      credit: 400,
    });
    expect(receipt.runningBalance).toBe(600);
  });

  it("reverses by appending an opposite entry, never editing the original", () => {
    const ledger = new LedgerPostingService();
    const original = ledger.post({ ...entry, debit: 1000, credit: 0 });
    const reversal = ledger.reverse(original.id, "2026-10-02");
    expect(reversal).toMatchObject({
      debit: 0,
      credit: 1000,
      reversalOf: original.id,
      runningBalance: 0,
    });
    expect(ledger.list()).toHaveLength(2);
    expect(ledger.list()[0]).toEqual(original);
  });
});

describe("allocations", () => {
  const items = [
    openItem({
      id: "late",
      dueDate: "2026-10-01",
      originalAmount: 200,
      outstandingAmount: 200,
    }),
    openItem({ id: "early", dueDate: "2026-09-01", outstandingAmount: 100 }),
  ];

  it("allocates to the oldest due item first", () => {
    expect(allocateOldestFirst(items, 150)).toEqual([
      { openItemId: "early", amount: 100 },
      { openItemId: "late", amount: 50 },
    ]);
  });

  it("rejects negative allocations, over-allocation and totals above the receipt", () => {
    expect(() => allocateOldestFirst(items, -1)).toThrow();
    expect(() =>
      allocateManual(items, [{ openItemId: "early", amount: 101 }], 500),
    ).toThrow("Over-allocation blocked");
    expect(() =>
      allocateManual(
        items,
        [
          { openItemId: "early", amount: 100 },
          { openItemId: "late", amount: 100 },
        ],
        150,
      ),
    ).toThrow("Allocation exceeds receipt");
  });

  it("updates outstanding amounts and statuses", () => {
    const [late, early] = applyAllocations(items, [
      { openItemId: "early", amount: 100 },
      { openItemId: "late", amount: 50 },
    ]);
    expect(early).toMatchObject({ outstandingAmount: 0, status: "paid" });
    expect(late).toMatchObject({
      outstandingAmount: 150,
      status: "partially-paid",
    });
  });
});

describe("ageing, credit and reconciliation", () => {
  it("buckets outstanding amounts by days overdue", () => {
    const buckets = ageing(
      [
        openItem({ id: "a", dueDate: "2026-10-20", outstandingAmount: 10 }),
        openItem({ id: "b", dueDate: "2026-08-01", outstandingAmount: 20 }),
        openItem({ id: "c", dueDate: "2026-01-01", outstandingAmount: 30 }),
      ],
      "2026-10-23",
    );
    expect(buckets.map((bucket) => bucket.amount)).toEqual([10, 0, 20, 0, 30]);
  });

  it("defaults asOf to today, not a fixed date", () => {
    const buckets = ageing([
      openItem({
        id: "today",
        dueDate: new Date().toISOString().slice(0, 10),
        outstandingAmount: 7,
      }),
      openItem({ id: "old", dueDate: "2000-01-01", outstandingAmount: 3 }),
    ]);
    expect(buckets[0]!.amount).toBe(7);
    expect(buckets[4]!.amount).toBe(3);
  });

  it("blocks sales above the credit limit or on credit hold", () => {
    const items = [openItem({ outstandingAmount: 800 })];
    expect(checkCredit(items, "c1", 1000, 100).allowed).toBe(true);
    expect(checkCredit(items, "c1", 1000, 300)).toMatchObject({
      allowed: false,
      reason: "Credit limit exceeded",
    });
    expect(checkCredit(items, "c1", 1000, 0, true).allowed).toBe(false);
  });

  it("detects a difference between open items and the ledger", () => {
    const ledger = new LedgerPostingService();
    ledger.post({ ...entry, debit: 100, credit: 0 });
    expect(reconcile([openItem()], ledger.list()).balanced).toBe(true);
    expect(
      reconcile([openItem({ outstandingAmount: 90 })], ledger.list()),
    ).toMatchObject({
      balanced: false,
      difference: 10,
    });
  });
});
