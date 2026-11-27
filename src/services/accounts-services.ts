import { scopedPage, type MockListParams } from "@/services/mock-list";
import { branches, companies, seedOrg } from "@/mocks/seed";
import { salesSeed } from "@/services/sales-services";
import type {
  AccountsSettings,
  BankAccount,
  Cheque,
  Customer,
  LedgerEntry,
  OpenItem,
  Payment,
  PaymentModeMaster,
  PaymentTerm,
  Receipt,
  Reminder,
} from "@/types/accounts";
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
  unallocatedAmount: 0,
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
// Simple read-only lists share the mock server's scope rules.
function list<T extends object>(rows: T[], params: Params) {
  return Promise.resolve(scopedPage(rows, params));
}
export const customerService = {
  list: (p: Params) => list(customers, p),
  get: async (id: string) => customers.find((x) => x.id === id),
};
export const openItemService = { list: (p: Params) => list(openItems, p) };
export const ledgerService = { list: (p: Params) => list(ledger, p) };
export const receiptService = { list: (p: Params) => list(receipts, p) };
export const paymentService = { list: (p: Params) => list(payments, p) };
export const chequeService = { list: (p: Params) => list(cheques, p) };
export const reminderService = { list: (p: Params) => list(reminders, p) };
export const bankAccountService = {
  list: (p: Params) => list(bankAccounts, p),
};
export const paymentModeService = {
  list: (p: Params) => list(paymentModes, p),
};
export const paymentTermService = {
  list: (p: Params) => list(paymentTerms, p),
};
export const accountsSettingsService = { get: async () => settings };
export { customers, openItems, receipts, payments, cheques, ledger, settings };
