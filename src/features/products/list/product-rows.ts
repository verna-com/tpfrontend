import { downloadCsv } from "@/lib/csv";
import { formatINR } from "@/lib/formatters";
import { messages } from "@/lib/messages";
import { toRupees, type Paise } from "@/lib/money";
import type {
  PriceEntry,
  Product,
  ProductStatus,
} from "@/types/product-master";

export interface ProductRow extends Product {
  brandName: string;
  categoryName: string;
  divisionName: string;
  variantCount: number;
  sku: string;
  barcode: string;
  minPrice: Paise | null;
  maxPrice: Paise | null;
  costPrice?: Paise;
}

export type StatusFilter = "all" | ProductStatus;

export type ProductCounts = Record<StatusFilter | "missing", number>;

export type VariantSummary = {
  id: string;
  sku: string;
  barcode: string;
  costPrice?: Paise;
};

export function priceRangeForProduct(
  variantIds: string[],
  prices: PriceEntry[],
  priceListId: string | undefined,
): { min: Paise; max: Paise } | null {
  if (!priceListId || variantIds.length === 0) return null;
  const variantSet = new Set(variantIds);
  const today = new Date();
  const currentByVariant = new Map<string, PriceEntry>();
  for (const entry of prices) {
    if (entry.priceListId !== priceListId || !variantSet.has(entry.variantId))
      continue;
    const startsAt = new Date(entry.effectiveFrom);
    const endsAt = entry.effectiveTo ? new Date(entry.effectiveTo) : null;
    if (startsAt > today || (endsAt && endsAt < today)) continue;
    const current = currentByVariant.get(entry.variantId);
    if (!current || startsAt > new Date(current.effectiveFrom)) {
      currentByVariant.set(entry.variantId, entry);
    }
  }
  const values = [...currentByVariant.values()].map((entry) => entry.price);
  return values.length
    ? { min: Math.min(...values), max: Math.max(...values) }
    : null;
}

/** "₹1,200" or "₹1,200 – ₹1,800" for a row's current prices. */
export function priceRangeLabel(
  row: Pick<ProductRow, "minPrice" | "maxPrice">,
): string {
  if (row.minPrice === null) return messages.common.unavailable;
  return row.maxPrice === row.minPrice
    ? formatINR(row.minPrice)
    : `${formatINR(row.minPrice)} – ${formatINR(row.maxPrice ?? row.minPrice)}`;
}

export function exportRows(rows: ProductRow[], canViewCost: boolean) {
  const columns = messages.productMaster.columns;
  const headings = [
    columns.product,
    columns.sku,
    columns.barcode,
    columns.brand,
    columns.division,
    columns.category,
    columns.variants,
    columns.status,
    columns.hsn,
    columns.price,
    ...(canViewCost ? [columns.cost] : []),
  ];
  const values = rows.map((row) => [
    row.name,
    row.sku,
    row.barcode,
    row.brandName,
    row.divisionName,
    row.categoryName,
    row.variantCount,
    row.status,
    row.hsnCode,
    // Spreadsheets get rupees, not the stored paise.
    row.minPrice === null
      ? ""
      : row.maxPrice === row.minPrice
        ? toRupees(row.minPrice)
        : `${toRupees(row.minPrice)}–${toRupees(row.maxPrice ?? row.minPrice)}`,
    ...(canViewCost
      ? [row.costPrice === undefined ? "" : toRupees(row.costPrice)]
      : []),
  ]);
  downloadCsv("tpgroup-products.csv", [headings, ...values]);
}

/** A draft copy of a product, without the row's display fields. */
export function duplicateOf(product: Product): Omit<Product, "id"> {
  return {
    name: `${product.name} · ${messages.productMaster.duplicateProduct}`,
    description: product.description,
    divisionId: product.divisionId,
    categoryId: product.categoryId,
    brandId: product.brandId,
    productType: product.productType,
    catalogScope: product.catalogScope,
    ownerCompanyId: product.ownerCompanyId,
    availableBranchIds: product.availableBranchIds,
    status: "draft",
    images: product.images,
    documents: product.documents,
    tags: product.tags,
    hsnCode: product.hsnCode,
    taxId: product.taxId,
    trackBatch: product.trackBatch,
    trackSerial: product.trackSerial,
    warrantyMonths: product.warrantyMonths,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    unitConversions: product.unitConversions,
    saleUnit: product.saleUnit,
    purchaseUnit: product.purchaseUnit,
    stockUnit: product.stockUnit,
  };
}
