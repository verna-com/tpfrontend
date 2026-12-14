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

/** The tile fields the Product master fills from the specification master. */
export type TileSpecKind =
  | "material"
  | "size"
  | "length"
  | "width"
  | "thickness"
  | "surfaceFinish"
  | "design"
  | "colour"
  | "shape"
  | "grade"
  | "usage"
  | "edgeType";

export const tileSpecKinds: { kind: TileSpecKind; label: string }[] = [
  { kind: "material", label: "Tile material" },
  { kind: "size", label: "Tile size" },
  { kind: "length", label: "Tile length" },
  { kind: "width", label: "Tile width" },
  { kind: "thickness", label: "Tile thickness" },
  { kind: "surfaceFinish", label: "Surface finish" },
  { kind: "design", label: "Tile design" },
  { kind: "colour", label: "Colour" },
  { kind: "shape", label: "Shape" },
  { kind: "grade", label: "Grade" },
  { kind: "usage", label: "Usage" },
  { kind: "edgeType", label: "Edge type" },
];

export interface TileSpec {
  id: string;
  /** The product field this value fills, e.g. surfaceFinish. */
  kind: TileSpecKind;
  /** The value the product picks, e.g. Glossy. */
  value: string;
  status: MasterStatus;
  createdAt: string;
}

/** Units of measurement and the packaging types the product form selects. */
export type UomKind = "unit" | "packaging";

export interface UomRecord {
  id: string;
  kind: UomKind;
  /** Short code, e.g. PCS. */
  code: string;
  /** Readable name, e.g. Pieces. */
  name: string;
  /** What the unit or pack is used for. */
  meaning: string;
  status: MasterStatus;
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
export type TileSpecInput = Omit<TileSpec, "id" | "createdAt"> & {
  id?: string;
};
export type UomInput = Omit<UomRecord, "id" | "createdAt"> & { id?: string };
