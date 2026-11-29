import type { Paise } from "@/types/money";
export type PartyType = "customer" | "supplier";
export type VoucherType =
  | "INVOICE"
  | "CREDIT_NOTE"
  | "DEBIT_NOTE"
  | "RECEIPT"
  | "PAYMENT"
  | "OPENING"
  | "ADJUSTMENT"
  | "WRITE_OFF"
  | "CHEQUE_BOUNCE"
  | "ADVANCE"
  | "REFUND"
  | "REVERSAL";
export type PaymentMode =
  | "cash"
  | "upi"
  | "card"
  | "bank-transfer"
  | "cheque"
  | "pdc"
  | "adjustment-from-advance";
export type DocumentStatus = "draft" | "posted" | "cancelled" | "bounced";

export interface Customer {
  id: string;
  code: string;
  name: string;
  legalName?: string;
  type: string;
  phone: string;
  email?: string;
  gstin?: string;
  pan?: string;
  billingAddress: string;
  shippingAddresses: string[];
  state: string;
  stateCode: string;
  priceListId: string;
  creditLimit: Paise;
  creditDays: number;
  creditHold: boolean;
  riskRating: "low" | "medium" | "high";
  salespersonId?: string;
  preferredBranchId?: string;
  tags: string[];
  notes?: string;
  status: "active" | "inactive";
  parentCustomerId?: string;
  companyId: string;
  branchId: string;
  dummy?: boolean;
}
export interface ProjectSite {
  id: string;
  code: string;
  name: string;
  customerId: string;
  address: string;
  status: "active" | "closed";
  companyId: string;
  branchId: string;
}
export interface LedgerEntry {
  id: string;
  partyType: PartyType;
  partyId: string;
  companyId: string;
  branchId: string;
  voucherType: VoucherType;
  voucherId: string;
  date: string;
  debit: Paise;
  credit: Paise;
  runningBalance: Paise;
  dueDate?: string;
  narration: string;
  reversalOf?: string;
  appendOnly: true;
  dummy?: boolean;
}
export interface OpenItem {
  id: string;
  partyType: PartyType;
  partyId: string;
  documentId: string;
  documentNo: string;
  documentDate: string;
  dueDate: string;
  originalAmount: Paise;
  allocatedAmount: Paise;
  outstandingAmount: Paise;
  disputed: boolean;
  status: "open" | "partially-paid" | "paid" | "cancelled";
  companyId: string;
  branchId: string;
}
export interface Allocation {
  openItemId: string;
  amount: Paise;
}

export interface PaymentAllocationRequest {
  allocations: Allocation[];
  allocationMode?: "automatic" | "manual";
}

export interface ReceiptRequest {
  customerId: string;
  amount: Paise;
  mode: PaymentMode;
  reference?: string;
  allocations?: Allocation[];
  allocationMode?: "automatic" | "manual";
}

export interface SupplierPaymentRequest {
  supplierId: string;
  amount: Paise;
  mode: PaymentMode;
  reference?: string;
  allocations?: Allocation[];
  allocationMode?: "automatic" | "manual";
}

export interface ReconciliationResult {
  stock: { checked: number; differences: unknown[] };
  parties: { checked: number; differences: unknown[] };
  openItems: {
    checked: number;
    differences: unknown[];
    orphanAllocations: Array<{ paymentId: string; openItemId: string }>;
  };
  payments: { checked: number; differences: unknown[]; advances: Paise };
  reconciled: boolean;
}
export interface Receipt {
  id: string;
  receiptNo: string;
  customerId: string;
  date: string;
  amount: Paise;
  mode: PaymentMode;
  allocations: Allocation[];
  unallocatedAmount: Paise;
  status: DocumentStatus;
  reference?: string;
  companyId: string;
  branchId: string;
  dummy?: boolean;
}
export interface Payment {
  id: string;
  paymentNo: string;
  supplierId: string;
  date: string;
  amount: Paise;
  mode: PaymentMode;
  allocations: Allocation[];
  unallocatedAmount: Paise;
  status: DocumentStatus;
  reference?: string;
  companyId: string;
  branchId: string;
  dummy?: boolean;
}
export interface Cheque {
  id: string;
  chequeNo: string;
  partyType: PartyType;
  partyId: string;
  amount: Paise;
  issueDate: string;
  expectedDate: string;
  bankName: string;
  status:
    "received" | "issued" | "deposited" | "cleared" | "bounced" | "cancelled";
  receiptId?: string;
  bounceCharge?: Paise;
  companyId: string;
  branchId: string;
  pdc: boolean;
}
export interface BankAccount {
  id: string;
  name: string;
  accountType: "bank" | "cash";
  accountNo: string;
  bankName: string;
  openingBalance: Paise;
  currentBalance: Paise;
  companyId: string;
  branchId: string;
}

/** PDF 1 §13 payment mode master — each mode declares its reference rule. */
export interface PaymentModeMaster {
  id: string;
  code: string;
  name: string;
  /** Reference the clerk must capture, e.g. UTR or cheque number. */
  referenceLabel?: string;
  requiresReference: boolean;
  /** Whether receiving in this mode moves the bank balance. */
  affectsBankBalance: boolean;
  isActive: boolean;
}

export type PaymentTermCode = "ADVANCE" | "IMMEDIATE" | "NET15" | "NET30";
/** PDF 1 §13 payment terms master: Advance / Immediate / Net 15 / Net 30. */
export interface PaymentTerm {
  id: string;
  code: PaymentTermCode;
  name: string;
  /** Credit period in days; 0 for Advance and Immediate. */
  days: number;
}
export interface Reminder {
  id: string;
  partyId: string;
  partyType: PartyType;
  dueAmount: Paise;
  dueDate: string;
  status: "planned" | "sent" | "promised" | "closed";
  nextAction?: string;
}
export interface AccountsSettings {
  companyId: string;
  allocationDefault: "oldest-first" | "manual";
  allowAdvance: boolean;
  creditHoldEnabled: boolean;
  ageingBuckets: number[];
  interestEnabled: boolean;
  tdsEnabled: boolean;
  tcsEnabled: boolean;
  chequeBounceCharge: Paise;
  pdcAlertDays: number;
}
export interface AgeingBucket {
  label: string;
  amount: Paise;
  count: number;
}
