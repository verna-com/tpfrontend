import type { Paise } from "@/types/money";
import type { UnitConversion } from "@/types/product-master";

export type LocationType =
  "warehouse" | "showroom" | "yard" | "damaged-bay" | "transit";
export type InventoryStatus = "active" | "inactive";
export interface Location {
  id: string;
  companyId: string;
  branchId: string;
  name: string;
  code: string;
  type: LocationType;
  isSellable: boolean;
  /** PDF 1 §3: allows outbound movements to drive this location negative. */
  allowNegativeStock?: boolean;
  /** User id of the in-charge (storekeeper) for this location (PDF 1 §3). */
  inChargeUserId?: string;
  status: InventoryStatus;
}
export type BatchStatus = "active" | "quarantined" | "exhausted";
export interface StockBatch {
  id: string;
  variantId: string;
  batchNo: string;
  shadeCode?: string;
  lotNo?: string;
  manufactureDate?: string;
  expiryDate?: string | null;
  receivedDate: string;
  supplierRef?: string;
  costPerBaseUnit: Paise;
  status: BatchStatus;
}
export type SerialStatus = "in-stock" | "sold" | "returned" | "damaged";
export interface StockSerial {
  id: string;
  variantId: string;
  serialNo: string;
  batchId?: string;
  locationId: string;
  status: SerialStatus;
  warrantyStart?: string;
  warrantyEnd?: string;
}
export type MovementType =
  | "OPENING"
  | "RECEIPT"
  | "ISSUE"
  | "SALE"
  | "SALE_RETURN"
  | "PURCHASE_RETURN"
  | "TRANSFER_OUT"
  | "TRANSFER_IN"
  | "ADJUSTMENT_GAIN"
  | "ADJUSTMENT_LOSS"
  | "DAMAGE"
  | "BREAKAGE"
  | "COUNT_CORRECTION"
  | "REVERSAL";
export type MovementStatus = "posted" | "reversed";
export interface StockMovement {
  id: string;
  movementNo: string;
  movementType: MovementType;
  variantId: string;
  batchId?: string;
  serialIds?: string[];
  fromLocationId?: string;
  toLocationId?: string;
  quantityBase: number;
  enteredQuantity: number;
  enteredUnit: string;
  unitCost: Paise;
  value: Paise;
  referenceType?: string;
  referenceId?: string;
  reasonCode?: string;
  notes?: string;
  createdBy: string;
  createdAt: string;
  companyId: string;
  branchId: string;
  status: MovementStatus;
}
export interface StockBalance {
  variantId: string;
  /** Present on list responses so screens need no extra catalog lookup. */
  sku?: string;
  productName?: string;
  batchId?: string;
  locationId: string;
  onHand: number;
  /** PDF 2 §4 simplified view: quantity that came in (OPENING/RECEIPT/...). */
  inQty: number;
  /** PDF 2 §4 simplified view: quantity that went out (SALE/ISSUE/...). */
  outQty: number;
  /** Purchase threshold from the reorder rule; drives the In/Low/Out status. */
  purchaseThreshold?: number;
  reserved: number;
  available: number;
  inTransit: number;
  valueAtCost: Paise;
  lastMovementAt?: string;
}
export interface StockReservation {
  id: string;
  variantId: string;
  batchId?: string;
  locationId: string;
  quantity: number;
  referenceType: string;
  referenceId: string;
  expiresAt: string;
}
export type TransferStatus =
  | "draft"
  | "pending-approval"
  | "approved"
  | "in-transit"
  | "partially-received"
  | "received"
  | "cancelled"
  | "rejected";
export interface StockTransferLine {
  variantId: string;
  batchId?: string;
  quantity: number;
  unit: string;
  quantityReceived: number;
  quantityShort: number;
  quantityDamaged: number;
}
export interface StockTransfer {
  id: string;
  transferNo: string;
  fromCompanyId: string;
  fromLocationId: string;
  toCompanyId: string;
  toLocationId: string;
  isInterCompany: boolean;
  status: TransferStatus;
  lines: StockTransferLine[];
  vehicleNo?: string;
  driverName?: string;
  dispatchedAt?: string;
  receivedAt?: string;
  requestedBy: string;
  approvedBy?: string;
  notes?: string;
}
export type AdjustmentStatus =
  "draft" | "pending-approval" | "posted" | "rejected";
export type AdjustmentReason =
  | "damage"
  | "breakage"
  | "theft"
  | "expiry"
  | "count-correction"
  | "found"
  | "other";
export interface StockAdjustmentLine {
  variantId: string;
  batchId?: string;
  quantity: number;
  unit: string;
  unitCost: Paise;
}
export interface StockAdjustment {
  id: string;
  adjustmentNo: string;
  locationId: string;
  reasonCode: AdjustmentReason;
  lines: StockAdjustmentLine[];
  status: AdjustmentStatus;
  attachments: string[];
  notes?: string;
}
export type CountStatus = "draft" | "counting" | "review" | "posted";
export interface StockCountLine {
  variantId: string;
  systemQty: number;
  countedQty?: number;
  variance?: number;
  varianceValue?: Paise;
  countedBy?: string;
}
export interface StockCount {
  id: string;
  countNo: string;
  locationId: string;
  scope: "full" | "division" | "category" | "selection";
  mode: "blind" | "open";
  status: CountStatus;
  lines: StockCountLine[];
}
export interface ReorderRule {
  id: string;
  variantId?: string;
  categoryId?: string;
  locationId?: string;
  branchId?: string;
  minQty: number;
  reorderLevel: number;
  maxQty: number;
  leadTimeDays: number;
  preferredSupplier?: string;
}
export interface CostingSettings {
  companyId: string;
  method: "weighted-average" | "fifo";
  allowNegativeStock: boolean;
  adjustmentApprovalThreshold: Paise;
  nearExpiryDays: number;
}
export type InventoryListParams = {
  companyId: string | null;
  branchId?: string | null;
  divisionId?: string | null;
  locationId?: string | null;
  allowedCompanyIds?: string[];
  allowedBranchIds?: string[];
  page: number;
  pageSize: number;
  search?: string;
  sort?: { id: string; desc: boolean } | null;
  filters?: Record<string, string | number | boolean | undefined>;
};
export interface StockPostingRequest {
  movement: Omit<
    StockMovement,
    "id" | "movementNo" | "value" | "status" | "createdAt"
  >;
  conversion?: UnitConversion[];
  trackBatch?: boolean;
  trackSerial?: boolean;
}
export interface InventorySeedData {
  locations: Location[];
  batches: StockBatch[];
  serials: StockSerial[];
  movements: StockMovement[];
  reservations: StockReservation[];
  transfers: StockTransfer[];
  adjustments: StockAdjustment[];
  counts: StockCount[];
  reorderRules: ReorderRule[];
  settings: CostingSettings[];
}
