import type { Paise } from "@/types/money";
export type ProductStatus = "active" | "draft" | "discontinued";
export type VariantStatus = "active" | "draft" | "inactive";
export type ProductType = "standard" | "variant" | "kit-set" | "service-charge";
export type CatalogScope = "group" | "company";
export type UnitType =
  "count" | "weight" | "length" | "area" | "volume" | "pack";
export type AttributeType =
  "text" | "number" | "select" | "multiselect" | "colour";
export type CatalogStatus = "active" | "inactive";

export interface Category {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  divisionId: string;
  sortOrder: number;
  status: CatalogStatus;
}

export interface Brand {
  id: string;
  name: string;
  logo?: string;
  divisionIds: string[];
  isAuthorizedDealer: boolean;
  defaultWarrantyMonths: number;
  status: CatalogStatus;
}

export interface Unit {
  id: string;
  name: string;
  symbol: string;
  type: UnitType;
}

export interface UnitFactor {
  unit: string;
  factorToBase: number;
}

export interface UnitConversion {
  baseUnit: string;
  alternateUnits: UnitFactor[];
}

export interface AttributeDefinition {
  id: string;
  name: string;
  type: AttributeType;
  options?: string[];
  unit?: string;
  divisionIds: string[];
  isVariantAxis: boolean;
}

export interface ProductMediaAsset {
  id: string;
  url: string;
  alt?: string;
  sortOrder?: number;
}

export interface ProductDocumentAsset {
  id: string;
  name: string;
  url: string;
  mimeType?: string;
  sizeBytes?: number;
}

export interface BranchStockSettings {
  reorderLevel: number;
  minStock: number;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  divisionId: string;
  categoryId: string;
  brandId: string;
  productType: ProductType;
  catalogScope: CatalogScope;
  ownerCompanyId: string | null;
  availableBranchIds: string[];
  status: ProductStatus;
  images: ProductMediaAsset[];
  documents: ProductDocumentAsset[];
  tags: string[];
  hsnCode: string;
  taxId: string;
  trackBatch: boolean;
  trackSerial: boolean;
  warrantyMonths: number;
  createdAt: string;
  updatedAt: string;
  unitConversions: UnitConversion[];
  saleUnit: string;
  purchaseUnit: string;
  stockUnit: string;
  /** Subcategory from the product subcategory master. */
  subcategoryId?: string;
  // Tile specifications, from the product master requirement.
  tileMaterial?: string;
  tileSize?: string;
  tileLength?: string;
  tileWidth?: string;
  tileThickness?: string;
  surfaceFinish?: string;
  design?: string;
  colour?: string;
  shape?: string;
  grade?: string;
  usage?: string;
  edgeType?: string;
  // Packing and weights.
  conversionFactor?: number;
  piecesPerBox?: number;
  sqftPerBox?: number;
  sqmPerBox?: number;
  boxesPerPallet?: number;
  grossWeight?: number;
  netWeight?: number;
  packagingType?: string;
}

export interface Variant {
  id: string;
  productId: string;
  sku: string;
  barcode: string;
  attributeValues: Record<string, string | number | string[]>;
  unitOverrides: Record<string, string>;
  images: ProductMediaAsset[];
  status: VariantStatus;
  costPrice: Paise;
  stockSettings: Record<string, BranchStockSettings>;
}

export interface TaxRate {
  id: string;
  name: string;
  gstPercent: number;
  cessPercent: number;
  isActive: boolean;
}

export interface HSNCode {
  code: string;
  description: string;
  defaultTaxId: string;
}

export interface PriceList {
  id: string;
  name: string;
  isDefault: boolean;
  status: CatalogStatus;
  taxInclusive: boolean;
}

export interface PriceEntry {
  variantId: string;
  priceListId: string;
  unit: string;
  price: Paise;
  effectiveFrom: string;
  effectiveTo: string | null;
  changedBy: string;
  reason: string;
}

/**
 * HSN-level discount maintained by the Product module (TP One Sales Management
 * PDF, Tab 4): a percent that applies while the bill date is inside the range.
 */
export interface HsnDiscount {
  id: string;
  hsnCode: string;
  percent: number;
  /** ISO date (YYYY-MM-DD), inclusive. */
  fromDate: string;
  /** ISO date (YYYY-MM-DD), inclusive. */
  toDate: string;
  isActive: boolean;
}

export interface ActivityLog {
  id: string;
  productId: string;
  action: string;
  actor: string;
  details: string;
  timestamp: string;
}

export interface ProductMasterSeedData {
  products: Product[];
  variants: Variant[];
  categories: Category[];
  brands: Brand[];
  units: Unit[];
  attributes: AttributeDefinition[];
  taxRates: TaxRate[];
  hsnCodes: HSNCode[];
  hsnDiscounts: HsnDiscount[];
  priceLists: PriceList[];
  priceEntries: PriceEntry[];
  activityLogs: ActivityLog[];
}

export interface PriceEntryKey {
  variantId: string;
  priceListId: string;
}

export type PriceAdjustmentType = "percentage" | "fixed";

export interface PriceRoundingOptions {
  /** Rupee decimal places to keep (0 rounds to whole rupees). */
  decimals?: number;
  /** Round to a multiple of this amount, e.g. 500 for the nearest ₹5. */
  increment?: Paise;
}

export interface BulkPriceAdjustmentRequest {
  priceListId: string;
  variantIds?: string[];
  adjustmentType: PriceAdjustmentType;
  /** Percent for "percentage"; paise for "fixed". */
  amount: number;
  rounding?: PriceRoundingOptions;
  reason?: string;
  changedBy?: string;
}

export interface PriceAdjustmentPreviewRow extends PriceEntryKey {
  productId: string;
  sku: string;
  before: Paise;
  after: Paise;
  costPrice: Paise;
  marginPercent: number;
  marginWarning: string | null;
}

export interface BulkPriceAdjustmentPreview {
  token: string;
  request: BulkPriceAdjustmentRequest;
  rows: PriceAdjustmentPreviewRow[];
  warnings: string[];
}

export interface BulkPriceAdjustmentResult {
  committed: true;
  rows: PriceEntry[];
  warnings: string[];
}
