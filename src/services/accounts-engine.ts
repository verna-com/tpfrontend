import type { AgeingBucket, LedgerEntry, OpenItem } from "@/types/accounts";

export class LedgerPostingService {
  private entries: LedgerEntry[] = [];
  constructor(seed: LedgerEntry[] = []) {
    this.entries = [...seed];
  }
  post(
    entry: Omit<LedgerEntry, "id" | "runningBalance" | "appendOnly">,
  ): LedgerEntry {
    const balance =
      this.entries
        .filter(
          (e) => e.partyType === entry.partyType && e.partyId === entry.partyId,
        )
        .reduce((s, e) => s + e.debit - e.credit, 0) +
      entry.debit -
      entry.credit;
    const posted: LedgerEntry = {
      ...entry,
      id: `ledger-${this.entries.length + 1}`,
      runningBalance: balance,
      appendOnly: true,
    };
    this.entries.push(posted);
    return posted;
  }
  reverse(id: string, date: string): LedgerEntry {
    const original = this.entries.find((e) => e.id === id);
    if (!original) throw new Error("Ledger entry not found");
    return this.post({
      ...original,
      voucherType: "REVERSAL",
      voucherId: `REV-${original.voucherId}`,
      date,
      debit: original.credit,
      credit: original.debit,
      reversalOf: original.id,
    });
  }
  list() {
    return [...this.entries];
  }
}
export function allocateOldestFirst(openItems: OpenItem[], amount: number) {
  if (amount < 0) throw new Error("Allocation cannot be negative");
  const result = openItems
    .filter((i) => i.outstandingAmount > 0)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .map((item) => ({
      openItemId: item.id,
      amount: Math.min(item.outstandingAmount, amount),
    }))
    .filter((x) => x.amount > 0);
  let remaining = amount;
  return result.map((x) => {
    const n = Math.min(x.amount, remaining);
    remaining -= n;
    return { ...x, amount: n };
  });
}
export function allocateManual(
  openItems: OpenItem[],
  allocations: { openItemId: string; amount: number }[],
  total: number,
) {
  const valid = allocations.map((a) => {
    const item = openItems.find((i) => i.id === a.openItemId);
    if (!item) throw new Error("Open item not found");
    if (a.amount > item.outstandingAmount)
      throw new Error("Over-allocation blocked");
    return a;
  });
  if (valid.reduce((s, a) => s + a.amount, 0) > total)
    throw new Error("Allocation exceeds receipt");
  return valid;
}
export function applyAllocations(
  items: OpenItem[],
  allocations: { openItemId: string; amount: number }[],
) {
  return items.map((item) => {
    const amount = allocations
      .filter((a) => a.openItemId === item.id)
      .reduce((s, a) => s + a.amount, 0);
    const outstanding = item.outstandingAmount - amount;
    return {
      ...item,
      allocatedAmount: item.allocatedAmount + amount,
      outstandingAmount: outstanding,
      status:
        outstanding === 0
          ? "paid"
          : outstanding < item.originalAmount
            ? "partially-paid"
            : "open",
    } as OpenItem;
  });
}
export function ageing(
  openItems: OpenItem[],
  asOf: string = new Date().toISOString().slice(0, 10),
): AgeingBucket[] {
  const buckets = ["0-30", "31-60", "61-90", "91-180", "180+"];
  const out = buckets.map((label) => ({ label, amount: 0, count: 0 }));
  const date = new Date(asOf).getTime();
  for (const item of openItems) {
    if (item.outstandingAmount <= 0) continue;
    const days = Math.max(
      0,
      Math.floor((date - new Date(item.dueDate).getTime()) / 86400000),
    );
    const index =
      days <= 30 ? 0 : days <= 60 ? 1 : days <= 90 ? 2 : days <= 180 ? 3 : 4;
    out[index]!.amount += item.outstandingAmount;
    out[index]!.count++;
  }
  return out;
}
export function creditExposure(openItems: OpenItem[], customerId: string) {
  return openItems
    .filter((i) => i.partyId === customerId && i.partyType === "customer")
    .reduce((s, i) => s + i.outstandingAmount, 0);
}
export function checkCredit(
  openItems: OpenItem[],
  customerId: string,
  limit: number,
  proposed: number,
  creditHold = false,
) {
  const exposure = creditExposure(openItems, customerId);
  return {
    allowed: !creditHold && exposure + proposed <= limit,
    exposure,
    available: Math.max(0, limit - exposure),
    reason: creditHold
      ? "Customer is on credit hold"
      : exposure + proposed > limit
        ? "Credit limit exceeded"
        : undefined,
  };
}
export function reconcile(openItems: OpenItem[], entries: LedgerEntry[]) {
  const openBalance = openItems.reduce((s, i) => s + i.outstandingAmount, 0);
  const ledgerBalance = entries.reduce((s, e) => s + e.debit - e.credit, 0);
  return {
    openBalance,
    ledgerBalance,
    difference: ledgerBalance - openBalance,
    balanced: ledgerBalance === openBalance,
  };
}
