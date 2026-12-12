/**
 * Tax, category, HSN, product and discount master records. Create them in this
 * order: GST rates, categories, subcategories, HSN codes, products, discounts.
 * Products and HSN codes select the other records, so the records must exist
 * before they can be selected.
 */
export type MasterStatus = "active" | "inactive";

export interface GstRate {
  id: string;
  /** Unique code, e.g. GST-12. */
  code: string;
  /** Percentage value, 0 to 100. */
  percent: number;
  description: string;
  effectiveFrom: string;
  /** Empty while the rate is current. */
  effectiveTo: string;
  status: MasterStatus;
  createdAt: string;
}

export interface ProductCategory {
  id: string;
  code: string;
  name: string;
  status: MasterStatus;
  createdAt: string;
}

export interface ProductSubcategory {
  id: string;
  code: string;
  name: string;
  /** Parent category from the Product Category master. */
  categoryId: string;
  status: MasterStatus;
  createdAt: string;
}

export interface HsnCode {
  id: string;
  /** Kept as text so leading zeroes stay. */
  code: string;
  description: string;
  /** Optional link to the Product Category master. */
  categoryId: string;
  gstRateId: string;
  effectiveFrom: string;
  effectiveTo: string;
  status: MasterStatus;
  createdAt: string;
}

export interface ProductRecord {
  id: string;
  /** Product code or SKU. */
  code: string;
  name: string;
  categoryId: string;
  subcategoryId: string;
  hsnId: string;
  brand: string;
  productType: string;
  description: string;
  barcode: string;
  status: MasterStatus;
  // Tile specifications.
  tileMaterial: string;
  tileSize: string;
  tileLength: string;
  tileWidth: string;
  tileThickness: string;
  surfaceFinish: string;
  design: string;
  colour: string;
  shape: string;
  grade: string;
  usage: string;
  edgeType: string;
  // Units of measurement and packaging.
  baseUnit: string;
  purchaseUnit: string;
  salesUnit: string;
  conversionFactor: number;
  piecesPerBox: number;
  sqftPerBox: number;
  sqmPerBox: number;
  boxesPerPallet: number;
  grossWeight: number;
  netWeight: number;
  packagingType: string;
  createdAt: string;
}

export interface DiscountRecord {
  id: string;
  code: string;
  name: string;
  categoryId: string;
  /** Percentage, above 0 and up to 100. */
  percent: number;
  fromDate: string;
  toDate: string;
  status: MasterStatus;
  createdAt: string;
}

export type GstRateInput = Omit<GstRate, "id" | "createdAt"> & { id?: string };
export type ProductCategoryInput = Omit<ProductCategory, "id" | "createdAt"> & {
  id?: string;
};
export type ProductSubcategoryInput = Omit<
  ProductSubcategory,
  "id" | "createdAt"
> & { id?: string };
export type HsnCodeInput = Omit<HsnCode, "id" | "createdAt"> & { id?: string };
export type ProductRecordInput = Omit<ProductRecord, "id" | "createdAt"> & {
  id?: string;
};
export type DiscountRecordInput = Omit<DiscountRecord, "id" | "createdAt"> & {
  id?: string;
};
