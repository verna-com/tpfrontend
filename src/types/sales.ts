import type { Paise } from "@/types/money";
export type CustomerType =
  "retail" | "contractor" | "dealer" | "project" | "institution";
export type SalesDocumentStatus =
  | "draft"
  | "sent"
  | "accepted"
  | "rejected"
  | "expired"
  | "converted"
  | "confirmed"
  | "partially-delivered"
  | "delivered"
  | "invoiced"
  | "cancelled"
  | "pending-approval"
  | "posted";
export interface CustomerLite {
  id: string;
  code: string;
  name: string;
  type: CustomerType;
  phone: string;
  email?: string;
  gstin?: string;
  billingAddress: string;
  shippingAddresses: string[];
  state: string;
  stateCode: string;
  priceListId: string;
  creditLimit: Paise;
  creditDays: number;
  status: "active" | "inactive";
}
export interface SalesLine {
  variantId: string;
  description: string;
  hsnCode: string;
  batchId?: string;
  shadeCode?: string;
  serialIds?: string[];
  quantity: number;
  unit: string;
  baseQuantity: number;
  rate: Paise;
  priceListSource: string;
  discountType: "percent" | "amount";
  /** Percent when discountType is "percent"; paise when it is "amount". */
  discountValue: number;
  taxableValue: Paise;
  taxId: string;
  cgst: Paise;
  sgst: Paise;
  igst: Paise;
  cess: Paise;
  lineTotal: Paise;
  costAtSale?: Paise;
  marginValue?: Paise;
}
export interface SalesQuotation {
  id: string;
  quoteNo: string;
  companyId: string;
  branchId: string;
  customerId: string;
  contactPerson?: string;
  projectName?: string;
  siteAddress?: string;
  validUntil: string;
  priceListId: string;
  status: "draft" | "sent" | "accepted" | "rejected" | "expired" | "converted";
  version: number;
  parentQuoteId?: string;
  lines: SalesLine[];
  discount: Paise;
  terms: string;
  notes?: string;
  salespersonId: string;
  createdAt: string;
}
export interface SalesOrderLine extends SalesLine {
  orderedQty: number;
  deliveredQty: number;
  invoicedQty: number;
  expectedDeliveryDate?: string;
  deliveryAddress?: string;
}
export interface SalesOrder {
  id: string;
  orderNo: string;
  companyId: string;
  branchId: string;
  customerId: string;
  quoteId?: string;
  status:
    | "draft"
    | "confirmed"
    | "partially-delivered"
    | "delivered"
    | "invoiced"
    | "cancelled";
  lines: SalesOrderLine[];
  deliveryAddress?: string;
  salespersonId: string;
  reservationIds: string[];
  createdAt: string;
}
export interface DeliveryChallan {
  id: string;
  challanNo: string;
  orderId: string;
  lines: SalesLine[];
  vehicleNo?: string;
  driverName?: string;
  status: "draft" | "dispatched" | "delivered";
  podNotes?: string;
}
export interface SalesInvoice {
  id: string;
  invoiceNo: string;
  companyId: string;
  branchId: string;
  customerId: string;
  orderId?: string;
  challanIds: string[];
  invoiceType: "tax-invoice" | "bill-of-supply" | "cash-memo";
  supplyType: "intra-state" | "inter-state";
  placeOfSupply: string;
  status: "draft" | "pending-approval" | "posted" | "cancelled";
  paymentStatus: "unpaid" | "partial" | "paid" | "overdue";
  dueDate: string;
  lines: SalesLine[];
  totals: SalesTotals;
  paidAmount: Paise;
  balanceAmount: Paise;
  einvoice: {
    status: "not-applicable" | "pending" | "generated";
    irn?: string;
    ackNo?: string;
    qr?: string;
  };
  ewayBill: {
    status: "not-applicable" | "pending" | "generated";
    number?: string;
    vehicleNo?: string;
  };
  terms: string;
  notes?: string;
  createdBy: string;
  postedAt?: string;
  postedBy?: string;
  openItemId?: string;
}
export interface SalesTotals {
  subtotal: Paise;
  discount: Paise;
  taxableValue: Paise;
  cgst: Paise;
  sgst: Paise;
  igst: Paise;
  cess: Paise;
  roundOff: Paise;
  grandTotal: Paise;
  amountInWords: string;
}
export interface SalesReturn {
  id: string;
  creditNoteNo: string;
  invoiceId: string;
  reason:
    | "damaged"
    | "wrong-item"
    | "shade-mismatch"
    | "excess"
    | "quality"
    | "other";
  lines: Array<
    SalesLine & {
      returnQty: number;
      restock: boolean;
      restockLocationId: string;
    }
  >;
  status: "draft" | "pending-approval" | "posted";
  refundMode: "credit-to-account" | "cash" | "adjust-invoice";
}
export interface DebitNote {
  id: string;
  debitNoteNo: string;
  invoiceId?: string;
  reason: string;
  status: "draft" | "posted";
}
export interface PaymentReceiptLite {
  id: string;
  invoiceId: string;
  amount: Paise;
  mode: "cash" | "upi" | "card" | "bank" | "cheque";
  reference?: string;
  receivedAt: string;
}
/** PDF 2 §6 payment modes offered at the counter. "credit" settles later. */
export type CounterPaymentMode = "cash" | "upi" | "card" | "credit";
export interface CounterSaleLineInput {
  variantId: string;
  /** Shade lot; required for batch-tracked products (tiles, paints). */
  batchId?: string;
  quantity: number;
  /** Sale unit (usually the product sale unit, e.g. BOX for tiles). */
  unit: string;
  /** Selling rate in paise; falls back to the customer's price list when omitted. */
  rate?: Paise;
  discountType?: "percent" | "amount";
  /** Percent when discountType is "percent"; paise when it is "amount". */
  discountValue?: number;
}
/**
 * One counter sale (PDF 2 §5). Confirm atomically posts the invoice, the
 * stock OUT movements and, when money is received, the payment receipt.
 */
export interface CounterSaleRequest {
  /** Omitted for a walk-in cash memo. */
  customerId?: string;
  lines: CounterSaleLineInput[];
  paymentMode: CounterPaymentMode;
  /** UTR/approval reference for upi and card modes. */
  reference?: string;
  amountReceived: Paise;
  notes?: string;
}

export interface SalesInvoiceRequest {
  customerId: string;
  lines: CounterSaleLineInput[];
  notes?: string;
}

export interface SalesInvoiceConfirmRequest {
  locationId?: string;
}
export interface SalesInvoiceLineQuantity {
  /** The bill line this quantity belongs to; order must match the invoice. */
  variantId: string;
  quantity: number;
}
/** Correct the product quantities on a bill from the bill list. */
export interface SalesInvoiceUpdateRequest {
  lines: SalesInvoiceLineQuantity[];
}
export interface NumberSeries {
  id: string;
  companyId: string;
  documentType: string;
  financialYear: string;
  prefix: string;
  padding: number;
  nextSequence: number;
}
export interface SalesSettings {
  companyId: string;
  stockIssueOn: "invoice" | "challan";
  allowBackdatedInvoices: boolean;
  roundOffRule: "nearest-rupee" | "none";
  defaultTerms: string;
  discountApprovalThresholdPercent: number;
  creditLimitPolicy: "warn" | "block";
  shadeWarning: boolean;
  tilesBreakageAllowancePercentDefault: number;
  quoteValidityDays: number;
  quotePrefix: string;
}
export interface SalesSeedData {
  customers: CustomerLite[];
  quotations: SalesQuotation[];
  orders: SalesOrder[];
  challans: DeliveryChallan[];
  invoices: SalesInvoice[];
  returns: SalesReturn[];
  debitNotes: DebitNote[];
  payments: PaymentReceiptLite[];
  numberSeries: NumberSeries[];
  settings: SalesSettings[];
}
