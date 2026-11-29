import { scopedPage, type MockListParams } from "@/services/mock-list";
import { branches, companies, seedOrg } from "@/mocks/seed";
import { salesSeed } from "@/services/sales-services";
import { purchasingSeed } from "@/services/purchasing-services";
import { inventorySeed } from "@/services/inventory-services";
import { productMasterSeed } from "@/mocks/product-master-seed";
import {
  allocateManual,
  allocateOldestFirst,
} from "@/services/accounts-engine";
import type { Scope } from "@/services/ports";
import type {
  AccountsSettings,
  Allocation,
  BankAccount,
  Cheque,
  Customer,
  LedgerEntry,
  OpenItem,
  Payment,
  PaymentAllocationRequest,
  PaymentMode,
  PaymentModeMaster,
  PaymentTerm,
  Receipt,
  ReceiptRequest,
  ReconciliationResult,
  Reminder,
  SupplierPaymentRequest,
} from "@/types/accounts";
import type { CustomerType, SalesInvoice } from "@/types/sales";
import type { SupplierBill } from "@/types/purchasing";
const companyId = companies[0]!.id;
const branchId = branches[0]!.id;
const now = "2026-10-23";
const customers: Customer[] = salesSeed.customers.map((c, i) => ({
  ...c,
  legalName: c.name,
  pan: `AAAPA${String(i + 1).padStart(4, "0")}K`,
  creditHold: i % 19 === 0,
  riskRating: i % 11 === 0 ? "high" : i % 5 === 0 ? "medium" : "low",
  tags: i % 3 === 0 ? ["contractor"] : [],
  ...seedOrg(i),
  dummy: true,
}));
/** Amounts are paise; partial payments are seeded to whole rupees. */
const wholeRupees = (amount: number) => Math.floor(amount / 100) * 100;
const openItems: OpenItem[] = salesSeed.invoices
  .slice(0, 170)
  .map((invoice, i) => ({
    id: `oi-${i + 1}`,
    partyType: "customer",
    partyId: invoice.customerId,
    documentId: invoice.id,
    documentNo: invoice.invoiceNo,
    documentDate: now,
    dueDate: invoice.dueDate,
    originalAmount: invoice.totals.grandTotal,
    allocatedAmount:
      i % 4 === 0 ? wholeRupees(invoice.totals.grandTotal * 0.45) : 0,
    outstandingAmount:
      i % 4 === 0
        ? wholeRupees(invoice.totals.grandTotal * 0.55)
        : invoice.totals.grandTotal,
    disputed: i % 17 === 0,
    status: i % 4 === 0 ? "partially-paid" : "open",
    companyId: invoice.companyId,
    branchId: invoice.branchId,
  }));
const receipts: Receipt[] = Array.from({ length: 620 }, (_, i) => {
  const customer = customers[i % customers.length]!;
  const amount = (10000 + (i % 15) * 5000) * 100;
  const item = openItems[i % openItems.length]!;
  const allocation = Math.min(amount, item.outstandingAmount);
  return {
    id: `receipt-${i + 1}`,
    receiptNo: `RCPT-${String(i + 1).padStart(5, "0")}`,
    customerId: customer.id,
    date: now,
    amount,
    mode: (["upi", "cash", "bank-transfer", "cheque"] as const)[i % 4]!,
    allocations: allocation
      ? [{ openItemId: item.id, amount: allocation }]
      : [],
    unallocatedAmount: amount - allocation,
    status: "posted",
    companyId: item.companyId,
    branchId: item.branchId,
    dummy: true,
  };
});
const payments: Payment[] = Array.from({ length: 160 }, (_, i) => ({
  id: `payment-${i + 1}`,
  paymentNo: `PAY-${String(i + 1).padStart(5, "0")}`,
  supplierId: `supplier-${(i % 90) + 1}`,
  date: now,
  amount: (15000 + (i % 10) * 4000) * 100,
  mode: i % 3 ? "bank-transfer" : "cheque",
  allocations: [],
  unallocatedAmount: (15000 + (i % 10) * 4000) * 100,
  status: "posted",
  ...seedOrg(i),
  dummy: true,
}));
const cheques: Cheque[] = Array.from({ length: 60 }, (_, i) => ({
  id: `cheque-${i + 1}`,
  chequeNo: `CHQ${String(80000 + i)}`,
  partyType: i % 3 ? "customer" : "supplier",
  partyId:
    i % 3 ? customers[i % customers.length]!.id : `supplier-${(i % 90) + 1}`,
  amount: (20000 + i * 1000) * 100,
  issueDate: now,
  expectedDate: now,
  bankName: ["HDFC Bank", "ICICI Bank", "SBI"][i % 3]!,
  status: i < 6 ? "bounced" : i < 21 ? "received" : "cleared",
  ...seedOrg(i),
  pdc: i >= 6 && i < 21,
  bounceCharge: i < 6 ? 50000 : undefined,
}));
const ledger: LedgerEntry[] = openItems.map((item, i) => ({
  id: `ledger-${i + 1}`,
  partyType: item.partyType,
  partyId: item.partyId,
  companyId: item.companyId,
  branchId: item.branchId,
  voucherType: "INVOICE",
  voucherId: item.documentId,
  date: item.documentDate,
  debit: item.originalAmount,
  credit: 0,
  runningBalance: item.originalAmount,
  dueDate: item.dueDate,
  narration: item.documentNo,
  appendOnly: true,
  dummy: true,
}));
const runningByParty = new Map<string, number>();
for (const entry of ledger) {
  const balance =
    (runningByParty.get(entry.partyId) ?? 0) + entry.debit - entry.credit;
  entry.runningBalance = balance;
  runningByParty.set(entry.partyId, balance);
}
const reminders: Reminder[] = openItems.slice(0, 40).map((i, n) => ({
  id: `reminder-${n + 1}`,
  partyId: i.partyId,
  partyType: "customer",
  dueAmount: i.outstandingAmount,
  dueDate: i.dueDate,
  status: n % 3 === 0 ? "sent" : "planned",
  nextAction: "Call customer",
}));
const settings: AccountsSettings = {
  companyId,
  allocationDefault: "oldest-first",
  allowAdvance: true,
  creditHoldEnabled: true,
  ageingBuckets: [30, 60, 90, 180],
  interestEnabled: false,
  tdsEnabled: false,
  tcsEnabled: false,
  chequeBounceCharge: 50000,
  pdcAlertDays: 7,
};
/** PDF 1 §13 payment mode master: UPI/bank transfers and cheques must carry a reference. */
const paymentModes: PaymentModeMaster[] = [
  {
    id: "mode-cash",
    code: "CASH",
    name: "Cash",
    requiresReference: false,
    affectsBankBalance: false,
    isActive: true,
  },
  {
    id: "mode-upi",
    code: "UPI",
    name: "UPI",
    referenceLabel: "UTR number",
    requiresReference: true,
    affectsBankBalance: true,
    isActive: true,
  },
  {
    id: "mode-card",
    code: "CARD",
    name: "Card",
    referenceLabel: "Approval code",
    requiresReference: true,
    affectsBankBalance: true,
    isActive: true,
  },
  {
    id: "mode-bank-transfer",
    code: "NEFT",
    name: "Bank transfer (NEFT/RTGS/IMPS)",
    referenceLabel: "UTR number",
    requiresReference: true,
    affectsBankBalance: true,
    isActive: true,
  },
  {
    id: "mode-cheque",
    code: "CHEQUE",
    name: "Cheque",
    referenceLabel: "Cheque number",
    requiresReference: true,
    affectsBankBalance: true,
    isActive: true,
  },
  {
    id: "mode-pdc",
    code: "PDC",
    name: "Post-dated cheque",
    referenceLabel: "Cheque number",
    requiresReference: true,
    affectsBankBalance: false,
    isActive: true,
  },
];

/** PDF 1 §13 payment terms master. */
const paymentTerms: PaymentTerm[] = [
  { id: "term-advance", code: "ADVANCE", name: "Advance", days: 0 },
  { id: "term-immediate", code: "IMMEDIATE", name: "Immediate", days: 0 },
  { id: "term-net15", code: "NET15", name: "Net 15", days: 15 },
  { id: "term-net30", code: "NET30", name: "Net 30", days: 30 },
];

const bankAccounts: BankAccount[] = [
  {
    id: "bank-1",
    name: "Operating account",
    accountType: "bank",
    accountNo: "XXXXXX4582",
    bankName: "HDFC Bank",
    openingBalance: 1250000000,
    currentBalance: 1435000000,
    companyId,
    branchId,
  },
  {
    id: "cash-1",
    name: "Cash in hand — KLP",
    accountType: "cash",
    accountNo: "—",
    bankName: "Cash",
    openingBalance: 25000000,
    currentBalance: 25000000,
    companyId,
    branchId,
  },
];
type Params = MockListParams;

function requireScope(scope: Scope) {
  if (!scope.companyId || !scope.branchId)
    throw new Error("Select a company and branch for this workflow");
  return { companyId: scope.companyId, branchId: scope.branchId };
}

function documentNo(prefix: string, scope: Scope, rows: object[]) {
  const branch = branches.find((item) => item.id === scope.branchId);
  const code = branch?.code ?? "TP";
  return `${code}/${prefix}/26-27/${String(rows.length + 1).padStart(5, "0")}`;
}

function appendLedger(
  entry: Omit<LedgerEntry, "id" | "runningBalance" | "appendOnly">,
) {
  const runningBalance =
    ledger
      .filter(
        (row) =>
          row.partyType === entry.partyType && row.partyId === entry.partyId,
      )
      .reduce((sum, row) => sum + row.debit - row.credit, 0) +
    entry.debit -
    entry.credit;
  const posted: LedgerEntry = {
    ...entry,
    id: `ledger-${Date.now()}-${ledger.length}`,
    runningBalance,
    appendOnly: true,
  };
  ledger.push(posted);
  return posted;
}

function modeMaster(mode: PaymentMode) {
  const aliases: Partial<Record<PaymentMode, string>> = {
    "bank-transfer": "mode-bank-transfer",
    "adjustment-from-advance": "mode-cash",
  };
  return paymentModes.find(
    (item) =>
      item.id === mode ||
      item.id === aliases[mode] ||
      item.code === mode.toUpperCase(),
  );
}

function validatePaymentMode(mode: PaymentMode, reference?: string) {
  const master = modeMaster(mode);
  if (!master || !master.isActive) throw new Error("Payment mode is inactive");
  if (master.requiresReference && !reference?.trim())
    throw new Error(`A reference is required for ${master.name}`);
}

function allocationsFor(
  request: Pick<ReceiptRequest, "allocations" | "allocationMode">,
  partyType: OpenItem["partyType"],
  partyId: string,
  scope: Scope,
  amount: number,
): Allocation[] {
  const candidates = openItems.filter(
    (item) =>
      item.partyType === partyType &&
      item.partyId === partyId &&
      item.companyId === scope.companyId &&
      item.branchId === scope.branchId &&
      item.outstandingAmount > 0 &&
      item.status !== "cancelled",
  );
  if (request.allocationMode === "manual" || request.allocations?.length)
    return allocateManual(candidates, request.allocations ?? [], amount);
  return allocateOldestFirst(candidates, amount);
}

function settleDocument(documentId: string, amount: number) {
  const invoice = salesSeed.invoices.find((item) => item.id === documentId);
  if (invoice) {
    invoice.paidAmount += amount;
    invoice.balanceAmount = Math.max(0, invoice.balanceAmount - amount);
    invoice.paymentStatus =
      invoice.balanceAmount === 0
        ? "paid"
        : invoice.paidAmount > 0
          ? "partial"
          : "unpaid";
  }
  const bill = purchasingSeed.supplierBills.find(
    (item) => item.id === documentId,
  );
  if (bill) {
    bill.paidAmount = (bill.paidAmount ?? 0) + amount;
    bill.balanceAmount = Math.max(
      0,
      (bill.balanceAmount ?? bill.totals.grandTotal) - amount,
    );
    bill.paymentStatus =
      bill.balanceAmount === 0
        ? "paid"
        : bill.paidAmount > 0
          ? "partial"
          : "unpaid";
  }
}

function commitAllocations(
  payment: Receipt | Payment,
  allocations: Allocation[],
  partyType: OpenItem["partyType"],
  settleDocuments = true,
) {
  const targets = new Set<string>();
  for (const allocation of allocations) {
    if (targets.has(allocation.openItemId))
      throw new Error("An open item can only be allocated once per payment");
    targets.add(allocation.openItemId);
    if (!Number.isFinite(allocation.amount) || allocation.amount <= 0)
      throw new Error("Allocation amount must be positive");
    const item = openItems.find((row) => row.id === allocation.openItemId);
    if (!item) throw new Error("Open item not found");
    if (
      item.partyType !== partyType ||
      item.companyId !== payment.companyId ||
      item.branchId !== payment.branchId
    )
      throw new Error("Open item is outside the party scope");
    if (payment.allocations.some((row) => row.openItemId === item.id))
      throw new Error("Open item is already allocated on this payment");
    if (allocation.amount > item.outstandingAmount)
      throw new Error("Allocation exceeds the open item balance");
  }
  const total = allocations.reduce((sum, item) => sum + item.amount, 0);
  if (total > payment.unallocatedAmount)
    throw new Error("Allocation exceeds the unallocated payment amount");
  for (const allocation of allocations) {
    const item = openItems.find((row) => row.id === allocation.openItemId)!;
    item.allocatedAmount += allocation.amount;
    item.outstandingAmount -= allocation.amount;
    item.status =
      item.outstandingAmount === 0
        ? "paid"
        : item.outstandingAmount < item.originalAmount
          ? "partially-paid"
          : "open";
    payment.allocations.push(allocation);
    if (settleDocuments) settleDocument(item.documentId, allocation.amount);
  }
  payment.unallocatedAmount -= total;
}

function createLedgerPayment(
  payment: Receipt | Payment,
  partyType: OpenItem["partyType"],
) {
  const incoming = "receiptNo" in payment;
  appendLedger({
    partyType,
    partyId: incoming ? payment.customerId : payment.supplierId,
    companyId: payment.companyId,
    branchId: payment.branchId,
    voucherType: incoming ? "RECEIPT" : "PAYMENT",
    voucherId: payment.id,
    date: payment.date,
    debit: incoming ? 0 : payment.amount,
    credit: incoming ? payment.amount : 0,
    narration: `${incoming ? "Receipt" : "Payment"} ${incoming ? payment.receiptNo : payment.paymentNo}`,
  });
}

export function postCustomerInvoice(
  invoice: SalesInvoice,
  received = 0,
  payment?: { mode: PaymentMode; reference?: string },
) {
  let item = openItems.find((row) => row.documentId === invoice.id);
  if (!item) {
    item = {
      id: `oi-${invoice.id}`,
      partyType: "customer",
      partyId: invoice.customerId,
      documentId: invoice.id,
      documentNo: invoice.invoiceNo,
      documentDate: invoice.postedAt ?? new Date().toISOString(),
      dueDate: invoice.dueDate,
      originalAmount: invoice.totals.grandTotal,
      allocatedAmount: 0,
      outstandingAmount: invoice.totals.grandTotal,
      disputed: false,
      status: "open",
      companyId: invoice.companyId,
      branchId: invoice.branchId,
    };
    openItems.push(item);
    invoice.openItemId = item.id;
    appendLedger({
      partyType: "customer",
      partyId: invoice.customerId,
      companyId: invoice.companyId,
      branchId: invoice.branchId,
      voucherType: "INVOICE",
      voucherId: invoice.id,
      date: item.documentDate,
      debit: invoice.totals.grandTotal,
      credit: 0,
      dueDate: invoice.dueDate,
      narration: invoice.invoiceNo,
    });
  }
  if (received > 0) {
    const receipt: Receipt = {
      id: `receipt-${invoice.id}`,
      receiptNo: documentNo("RCP", invoice, receipts),
      customerId: invoice.customerId,
      date: new Date().toISOString(),
      amount: received,
      mode: payment?.mode ?? "cash",
      ...(payment?.reference ? { reference: payment.reference } : {}),
      allocations: [],
      unallocatedAmount: received,
      status: "posted",
      companyId: invoice.companyId,
      branchId: invoice.branchId,
    };
    receipts.push(receipt);
    createLedgerPayment(receipt, "customer");
    // Counter billing has already projected the receipt on the invoice. Allocate
    // the open item without applying that document settlement a second time.
    commitAllocations(
      receipt,
      [{ openItemId: item.id, amount: received }],
      "customer",
      false,
    );
  }
  return item;
}

export function postSupplierBill(bill: SupplierBill) {
  let item = openItems.find((row) => row.documentId === bill.id);
  if (!item) {
    item = {
      id: `oi-${bill.id}`,
      partyType: "supplier",
      partyId: bill.supplierId,
      documentId: bill.id,
      documentNo: bill.billNo,
      documentDate: bill.supplierInvoiceDate,
      dueDate: bill.dueDate,
      originalAmount: bill.totals.grandTotal,
      allocatedAmount: 0,
      outstandingAmount: bill.totals.grandTotal,
      disputed: false,
      status: "open",
      companyId: bill.companyId,
      branchId: bill.branchId,
    };
    openItems.push(item);
    bill.openItemId = item.id;
    appendLedger({
      partyType: "supplier",
      partyId: bill.supplierId,
      companyId: bill.companyId,
      branchId: bill.branchId,
      voucherType: "INVOICE",
      voucherId: bill.id,
      date: bill.supplierInvoiceDate,
      debit: 0,
      credit: bill.totals.grandTotal,
      dueDate: bill.dueDate,
      narration: bill.billNo,
    });
  }
  return item;
}

export const accountWorkflowService = {
  async recordReceipt(request: ReceiptRequest, scope: Scope): Promise<Receipt> {
    requireScope(scope);
    const customer = customers.find((item) => item.id === request.customerId);
    if (!customer) throw new Error("Customer not found");
    if (customer.status !== "active") throw new Error("Customer is inactive");
    if (!Number.isFinite(request.amount) || request.amount <= 0)
      throw new Error("Payment amount must be positive");
    validatePaymentMode(request.mode, request.reference);
    const allocations = allocationsFor(
      request,
      "customer",
      customer.id,
      scope,
      request.amount,
    );
    const receipt: Receipt = {
      id: `receipt-${Date.now()}-${receipts.length}`,
      receiptNo: documentNo("RCP", scope, receipts),
      customerId: customer.id,
      date: new Date().toISOString(),
      amount: request.amount,
      mode: request.mode,
      reference: request.reference,
      allocations: [],
      unallocatedAmount: request.amount,
      status: "posted",
      companyId: scope.companyId!,
      branchId: scope.branchId!,
    };
    commitAllocations(receipt, allocations, "customer");
    createLedgerPayment(receipt, "customer");
    receipts.unshift(receipt);
    return structuredClone(receipt);
  },

  async recordPayment(
    request: SupplierPaymentRequest,
    scope: Scope,
  ): Promise<Payment> {
    requireScope(scope);
    const supplier = purchasingSeed.suppliers.find(
      (item) => item.id === request.supplierId,
    );
    if (!supplier) throw new Error("Supplier not found");
    if (supplier.status !== "active") throw new Error("Supplier is inactive");
    if (!Number.isFinite(request.amount) || request.amount <= 0)
      throw new Error("Payment amount must be positive");
    validatePaymentMode(request.mode, request.reference);
    const allocations = allocationsFor(
      request,
      "supplier",
      supplier.id,
      scope,
      request.amount,
    );
    const payment: Payment = {
      id: `payment-${Date.now()}-${payments.length}`,
      paymentNo: documentNo("PAY", scope, payments),
      supplierId: supplier.id,
      date: new Date().toISOString(),
      amount: request.amount,
      mode: request.mode,
      reference: request.reference,
      allocations: [],
      unallocatedAmount: request.amount,
      status: "posted",
      companyId: scope.companyId!,
      branchId: scope.branchId!,
    };
    commitAllocations(payment, allocations, "supplier");
    createLedgerPayment(payment, "supplier");
    payments.unshift(payment);
    return structuredClone(payment);
  },

  async allocatePayment(
    id: string,
    request: PaymentAllocationRequest,
    scope: Scope,
  ): Promise<Payment> {
    requireScope(scope);
    const payment = payments.find((item) => item.id === id);
    if (
      !payment ||
      payment.companyId !== scope.companyId ||
      payment.branchId !== scope.branchId
    )
      throw new Error("Payment not found");
    if (payment.status !== "posted")
      throw new Error("Only posted payments can be allocated");
    const allocations = allocationsFor(
      request,
      "supplier",
      payment.supplierId,
      scope,
      payment.unallocatedAmount,
    );
    commitAllocations(payment, allocations, "supplier");
    return structuredClone(payment);
  },

  async reconcile(scope: Scope): Promise<ReconciliationResult> {
    requireScope(scope);
    const authoritativeIds = new Set(
      [...salesSeed.invoices, ...purchasingSeed.supplierBills].flatMap(
        (document) => (document.openItemId ? [document.openItemId] : []),
      ),
    );
    const scopedItems = openItems.filter(
      (item) =>
        item.companyId === scope.companyId &&
        item.branchId === scope.branchId &&
        authoritativeIds.has(item.id),
    );
    const scopedPayments = [...receipts, ...payments].filter(
      (item) =>
        item.companyId === scope.companyId && item.branchId === scope.branchId,
    );
    const allocatedByItem = new Map<string, number>();
    const allocations = scopedPayments
      .filter((payment) => !payment.dummy)
      .flatMap((payment) =>
        payment.allocations.map((allocation) => ({
          paymentId: payment.id,
          ...allocation,
        })),
      );
    for (const allocation of allocations)
      allocatedByItem.set(
        allocation.openItemId,
        (allocatedByItem.get(allocation.openItemId) ?? 0) + allocation.amount,
      );
    const itemDifferences = scopedItems.flatMap((item) => {
      const allocated = allocatedByItem.get(item.id) ?? 0;
      const outstanding = item.originalAmount - allocated;
      return item.allocatedAmount !== allocated ||
        item.outstandingAmount !== outstanding
        ? [
            {
              openItemId: item.id,
              allocated,
              projectedAllocated: item.allocatedAmount,
              outstanding,
              projectedOutstanding: item.outstandingAmount,
            },
          ]
        : [];
    });
    const orphanAllocations = allocations
      .filter(
        (allocation) =>
          !scopedItems.some((item) => item.id === allocation.openItemId),
      )
      .map(({ paymentId, openItemId }) => ({ paymentId, openItemId }));
    const paymentDifferences = scopedPayments.flatMap((payment) => {
      const allocated = payment.allocations.reduce(
        (sum, allocation) => sum + allocation.amount,
        0,
      );
      return payment.unallocatedAmount !== payment.amount - allocated
        ? [
            {
              paymentId: payment.id,
              allocated,
              unallocated: payment.unallocatedAmount,
            },
          ]
        : [];
    });
    const movements = inventorySeed.movements.filter(
      (movement) =>
        movement.companyId === scope.companyId &&
        movement.branchId === scope.branchId,
    );
    const movementIds = new Set<string>();
    const stockDifferences = movements.flatMap((movement) => {
      const issues: string[] = [];
      if (movementIds.has(movement.id)) issues.push("duplicate movement id");
      movementIds.add(movement.id);
      if (
        !productMasterSeed.variants.some(
          (item) => item.id === movement.variantId,
        )
      )
        issues.push("missing variant");
      if (!Number.isFinite(movement.quantityBase) || movement.quantityBase <= 0)
        issues.push("invalid quantity");
      if (
        Math.abs(movement.value - movement.quantityBase * movement.unitCost) >
        0.01
      )
        issues.push("value mismatch");
      for (const locationId of [
        movement.fromLocationId,
        movement.toLocationId,
      ]) {
        if (!locationId) continue;
        const location = inventorySeed.locations.find(
          (item) => item.id === locationId,
        );
        if (
          !location ||
          location.companyId !== movement.companyId ||
          location.branchId !== movement.branchId
        )
          issues.push("location outside scope");
      }
      if (
        movement.batchId &&
        !inventorySeed.batches.some((batch) => batch.id === movement.batchId)
      )
        issues.push("missing batch");
      return issues.length ? [{ movementId: movement.id, issues }] : [];
    });
    const scopedLedger = ledger.filter(
      (entry) =>
        entry.companyId === scope.companyId &&
        entry.branchId === scope.branchId,
    );
    const ledgerByParty = new Map<
      string,
      { balance: number; projected: number }
    >();
    for (const entry of scopedLedger) {
      const row = ledgerByParty.get(entry.partyId) ?? {
        balance: 0,
        projected: 0,
      };
      row.balance += entry.debit - entry.credit;
      row.projected = entry.runningBalance;
      ledgerByParty.set(entry.partyId, row);
    }
    const partyDifferences = [...ledgerByParty].flatMap(([partyId, row]) =>
      Math.abs(row.balance - row.projected) > 0.01
        ? [
            {
              partyId,
              ledgerBalance: row.balance,
              storedBalance: row.projected,
              difference: row.projected - row.balance,
            },
          ]
        : [],
    );
    return {
      stock: { checked: movements.length, differences: stockDifferences },
      parties: {
        checked: ledgerByParty.size,
        differences: partyDifferences,
      },
      openItems: {
        checked: scopedItems.length,
        differences: itemDifferences,
        orphanAllocations,
      },
      payments: {
        checked: scopedPayments.length,
        differences: paymentDifferences,
        advances: scopedPayments.reduce(
          (sum, payment) => sum + payment.unallocatedAmount,
          0,
        ),
      },
      reconciled:
        stockDifferences.length === 0 &&
        partyDifferences.length === 0 &&
        itemDifferences.length === 0 &&
        orphanAllocations.length === 0 &&
        paymentDifferences.length === 0,
    };
  },
};

// Simple read-only lists share the mock server's scope rules.
function list<T extends object>(rows: T[], params: Params) {
  return Promise.resolve(scopedPage(rows, params));
}
export const customerService = {
  list: (p: Params) => list(customers, p),
  get: async (id: string) => customers.find((x) => x.id === id),
  async create(data: Omit<Customer, "id">, scope: Scope): Promise<Customer> {
    if (
      customers.some(
        (x) => x.code.toLowerCase() === data.code.trim().toLowerCase(),
      )
    ) {
      throw new Error(`Customer code ${data.code} already exists`);
    }
    const id = `customer-${Date.now()}-${customers.length + 1}`;
    const created: Customer = {
      ...data,
      id,
      companyId: data.companyId || scope.companyId || companyId,
      branchId: data.branchId || scope.branchId || branchId,
    };
    customers.unshift(created);
    salesSeed.customers.unshift({
      ...created,
      type: created.type as CustomerType,
    });
    return structuredClone(created);
  },
  async update(id: string, patch: Partial<Customer>): Promise<Customer> {
    const idx = customers.findIndex((x) => x.id === id);
    if (idx === -1) throw new Error("Customer not found");
    if (
      patch.code &&
      customers.some(
        (x) =>
          x.id !== id &&
          x.code.toLowerCase() === patch.code!.trim().toLowerCase(),
      )
    ) {
      throw new Error(`Customer code ${patch.code} already exists`);
    }
    const updated: Customer = { ...customers[idx]!, ...patch, id };
    customers[idx] = updated;
    const sIdx = salesSeed.customers.findIndex((x) => x.id === id);
    if (sIdx !== -1) {
      salesSeed.customers[sIdx] = {
        ...updated,
        type: updated.type as CustomerType,
      };
    }
    return structuredClone(updated);
  },
};
export const openItemService = { list: (p: Params) => list(openItems, p) };
export const ledgerService = { list: (p: Params) => list(ledger, p) };
export const receiptService = {
  list: (p: Params) => list(receipts, p),
  record: accountWorkflowService.recordReceipt,
};
export const paymentService = {
  list: (p: Params) => list(payments, p),
  record: accountWorkflowService.recordPayment,
  allocate: accountWorkflowService.allocatePayment,
};
export const chequeService = { list: (p: Params) => list(cheques, p) };
export const reminderService = { list: (p: Params) => list(reminders, p) };
export const bankAccountService = {
  list: (p: Params) => list(bankAccounts, p),
  async create(
    data: Omit<BankAccount, "id">,
    scope: Scope,
  ): Promise<BankAccount> {
    const created: BankAccount = {
      ...data,
      id: `bank-${Date.now()}-${bankAccounts.length + 1}`,
      companyId: data.companyId || scope.companyId || companyId,
      branchId: data.branchId || scope.branchId || branchId,
    };
    bankAccounts.unshift(created);
    return structuredClone(created);
  },
  async update(id: string, patch: Partial<BankAccount>): Promise<BankAccount> {
    const idx = bankAccounts.findIndex((x) => x.id === id);
    if (idx === -1) throw new Error("Bank account not found");
    const updated: BankAccount = { ...bankAccounts[idx]!, ...patch, id };
    bankAccounts[idx] = updated;
    return structuredClone(updated);
  },
};
export const paymentModeService = {
  list: (p: Params) => list(paymentModes, p),
  async create(
    data: Omit<PaymentModeMaster, "id">,
  ): Promise<PaymentModeMaster> {
    const created: PaymentModeMaster = {
      ...data,
      id: `pm-${Date.now()}-${paymentModes.length + 1}`,
    };
    paymentModes.unshift(created);
    return structuredClone(created);
  },
  async update(
    id: string,
    patch: Partial<PaymentModeMaster>,
  ): Promise<PaymentModeMaster> {
    const idx = paymentModes.findIndex((x) => x.id === id);
    if (idx === -1) throw new Error("Payment mode not found");
    const updated: PaymentModeMaster = { ...paymentModes[idx]!, ...patch, id };
    paymentModes[idx] = updated;
    return structuredClone(updated);
  },
};
export const paymentTermService = {
  list: (p: Params) => list(paymentTerms, p),
  async create(data: Omit<PaymentTerm, "id">): Promise<PaymentTerm> {
    const created: PaymentTerm = {
      ...data,
      id: `pt-${Date.now()}-${paymentTerms.length + 1}`,
    };
    paymentTerms.unshift(created);
    return structuredClone(created);
  },
  async update(id: string, patch: Partial<PaymentTerm>): Promise<PaymentTerm> {
    const idx = paymentTerms.findIndex((x) => x.id === id);
    if (idx === -1) throw new Error("Payment term not found");
    const updated: PaymentTerm = { ...paymentTerms[idx]!, ...patch, id };
    paymentTerms[idx] = updated;
    return structuredClone(updated);
  },
};
export const accountsSettingsService = { get: async () => settings };
export const reconciliationService = { get: accountWorkflowService.reconcile };
export { customers, openItems, receipts, payments, cheques, ledger, settings };
