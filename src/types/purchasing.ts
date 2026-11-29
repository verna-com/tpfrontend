import type { Paise } from "@/types/money";
export type SupplierType =
  | "manufacturer"
  | "distributor"
  | "brand-principal"
  | "local-trader"
  | "transporter"
  | "service";
export interface Supplier {
  id: string;
  code: string;
  name: string;
  type: SupplierType;
  contactPersons: string[];
  phones: string[];
  email?: string;
  gstin?: string;
  pan?: string;
  billingAddress: string;
  state: string;
  stateCode: string;
  bankDetails?: { accountName: string; accountNumber: string; ifsc: string };
  paymentTerms: number;
  creditLimit: Paise;
  defaultCurrency: string;
  divisionIds: string[];
  brandIds: string[];
  leadTimeDays: number;
  status: "active" | "on-hold" | "blocked";
  rating: number;
  notes?: string;
  documents: string[];
}
export interface SupplierItem {
  id: string;
  supplierId: string;
  variantId: string;
  supplierSku: string;
  purchaseUnit: string;
  lastPurchasePrice: Paise;
  agreedPrice: Paise;
  minOrderQty: number;
  leadTimeDays: number;
  validFrom: string;
  validTo?: string;
  preferred: boolean;
}
export interface PurchaseLine {
  variantId: string;
  supplierSku?: string;
  description: string;
  hsnCode: string;
  purchaseUnit: string;
  orderedQty: number;
  receivedQty: number;
  rejectedQty: number;
  billedQty: number;
  rate: Paise;
  discount: Paise;
  taxId: string;
  expectedDate?: string;
}

export interface GoodsReceiptLineInput {
  variantId: string;
  orderedQty: number;
  receivedQty: number;
  acceptedQty: number;
  damagedQty: number;
  rejectedQty: number;
  rate: Paise;
  purchaseUnit: string;
  supplierSku?: string;
  description?: string;
  hsnCode?: string;
  taxId?: string;
  discount?: Paise;
  batchId?: string;
  batchNo?: string;
  shadeCode?: string;
}

export interface GoodsReceiptRequest {
  poId?: string;
  supplierId?: string;
  locationId: string;
  receivedAt?: string;
  supplierDeliveryNoteNo?: string;
  vehicleNo?: string;
  lines: GoodsReceiptLineInput[];
  inspection?: GoodsReceipt["inspection"];
  landedCost?: GoodsReceipt["landedCost"];
}

export interface GoodsReceiptConfirmRequest {
  damagedLocationId?: string;
}

export interface SupplierBillRequest {
  grnIds: string[];
  supplierId?: string;
  supplierInvoiceNo: string;
  supplierInvoiceDate?: string;
  dueDate?: string;
}

export type SupplierBillConfirmRequest = Record<string, never>;
export interface PurchaseRequisition {
  id: string;
  prNo: string;
  companyId: string;
  branchId: string;
  requestedBy: string;
  lines: PurchaseLine[];
  status: "draft" | "submitted" | "approved" | "converted" | "rejected";
  source: "manual" | "reorder-alert" | "sales-backorder";
  notes?: string;
}
export interface PurchaseOrder {
  id: string;
  poNo: string;
  companyId: string;
  branchId: string;
  supplierId: string;
  orderDate: string;
  expectedDate: string;
  deliveryLocationId: string;
  supplyType: "intra-state" | "inter-state";
  status:
    | "draft"
    | "pending-approval"
    | "approved"
    | "sent"
    | "partially-received"
    | "received"
    | "closed"
    | "cancelled";
  lines: PurchaseLine[];
  freight: Paise;
  otherCharges: Paise;
  paymentTerms: number;
  terms: string;
  notes?: string;
  revision: number;
  approvalRequired: boolean;
}
export interface GoodsReceiptLine extends PurchaseLine {
  acceptedQty: number;
  damagedQty: number;
  shortQty: number;
  excessQty: number;
  batchId?: string;
  batchNo?: string;
  shadeCode?: string;
  lotNo?: string;
  manufactureDate?: string;
  expiryDate?: string;
  serialNumbers: string[];
  actualWeight?: number;
  remarks?: string;
}
export interface GoodsReceipt {
  id: string;
  grnNo: string;
  companyId: string;
  branchId: string;
  poId?: string;
  supplierId: string;
  locationId: string;
  receivedAt: string;
  supplierDeliveryNoteNo?: string;
  vehicleNo?: string;
  transporterId?: string;
  status: "draft" | "posted" | "cancelled";
  lines: GoodsReceiptLine[];
  movementIds?: string[];
  postedAt?: string;
  postedBy?: string;
  inspection: {
    status: "pending" | "passed" | "failed";
    notes?: string;
    photos: string[];
  };
  landedCost: {
    freight: Paise;
    unloading: Paise;
    insurance: Paise;
    other: Paise;
    allocationBasis: "value" | "quantity" | "weight";
  };
}
export interface SupplierBill {
  id: string;
  billNo: string;
  supplierInvoiceNo: string;
  supplierInvoiceDate: string;
  companyId: string;
  branchId: string;
  supplierId: string;
  poIds: string[];
  grnIds: string[];
  supplyType: "intra-state" | "inter-state";
  placeOfSupply: string;
  reverseCharge: boolean;
  status: "draft" | "posted" | "cancelled";
  paymentStatus: "unpaid" | "partial" | "paid" | "overdue";
  dueDate: string;
  lines: PurchaseLine[];
  totals: {
    subtotal: Paise;
    tax: Paise;
    grandTotal: Paise;
    roundOff: number;
    amountInWords: string;
  };
  itcEligible: boolean[];
  matchStatus: "matched" | "price-variance" | "qty-variance" | "unmatched";
  attachments: string[];
  paidAmount?: Paise;
  balanceAmount?: Paise;
  openItemId?: string;
  postedAt?: string;
  postedBy?: string;
}
export interface PurchaseReturn {
  id: string;
  debitNoteNo: string;
  supplierId: string;
  grnId?: string;
  billId?: string;
  reason:
    | "damaged"
    | "wrong-item"
    | "shade-mismatch"
    | "quality"
    | "excess"
    | "other";
  lines: GoodsReceiptLine[];
  status: "draft" | "posted";
  settlementMode:
    "credit-note-expected" | "refund" | "replacement" | "adjust-bill";
  replacementTracking: boolean;
}
export interface SupplierPaymentLite {
  id: string;
  billId: string;
  amount: Paise;
  mode: "cash" | "bank" | "cheque" | "upi";
  reference?: string;
  paidAt: string;
}
export interface PurchaseSettings {
  companyId: string;
  poApprovalThreshold: Paise;
  overReceiptTolerancePercent: number;
  underReceiptAutoCloseDays: number;
  requirePOForReceipt: boolean;
  allowDirectPurchase: boolean;
  threeWayMatch: boolean;
  priceVarianceTolerancePercent: number;
  landedCostDefaultBasis: "value" | "quantity" | "weight";
}
export interface PurchasingSeedData {
  suppliers: Supplier[];
  supplierItems: SupplierItem[];
  requisitions: PurchaseRequisition[];
  purchaseOrders: PurchaseOrder[];
  goodsReceipts: GoodsReceipt[];
  supplierBills: SupplierBill[];
  returns: PurchaseReturn[];
  payments: SupplierPaymentLite[];
  settings: PurchaseSettings[];
}
