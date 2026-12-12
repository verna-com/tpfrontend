import "@/lib/zod-config";
import { z } from "zod";

import { messages } from "@/lib/messages";
import type {
  ActivityLog,
  AttributeDefinition,
  Brand,
  BranchStockSettings,
  Category,
  HSNCode,
  PriceEntry,
  PriceList,
  Product,
  ProductDocumentAsset,
  ProductMediaAsset,
  TaxRate,
  Unit,
  UnitConversion,
  UnitFactor,
  Variant,
} from "./product-master";

const nonEmptyString = z.string().min(1);

export const productStatusSchema = z.enum(["active", "draft", "discontinued"]);
export const variantStatusSchema = z.enum(["active", "draft", "inactive"]);
export const productTypeSchema = z.enum([
  "standard",
  "variant",
  "kit-set",
  "service-charge",
]);
export const catalogScopeSchema = z.enum(["group", "company"]);
export const unitTypeSchema = z.enum([
  "count",
  "weight",
  "length",
  "area",
  "volume",
  "pack",
]);
export const attributeTypeSchema = z.enum([
  "text",
  "number",
  "select",
  "multiselect",
  "colour",
]);
export const catalogStatusSchema = z.enum(["active", "inactive"]);

export const categorySchema = z.object({
  id: nonEmptyString,
  name: nonEmptyString,
  slug: nonEmptyString,
  parentId: z.string().nullable(),
  divisionId: nonEmptyString,
  sortOrder: z.number().int().nonnegative(),
  status: catalogStatusSchema,
});

export const brandSchema = z.object({
  id: nonEmptyString,
  name: nonEmptyString,
  logo: z.string().min(1).optional(),
  divisionIds: z.array(nonEmptyString),
  isAuthorizedDealer: z.boolean(),
  defaultWarrantyMonths: z.number().nonnegative(),
  status: catalogStatusSchema,
});

export const unitSchema = z.object({
  id: nonEmptyString,
  name: nonEmptyString,
  symbol: nonEmptyString,
  type: unitTypeSchema,
});

export const unitFactorSchema = z.object({
  unit: nonEmptyString,
  factorToBase: z.number().refine((factor) => factor > 0, {
    message: messages.productMaster.invalidConversion,
  }),
});

export const unitConversionSchema = z.object({
  baseUnit: nonEmptyString,
  alternateUnits: z.array(unitFactorSchema),
});

export const attributeDefinitionSchema = z.object({
  id: nonEmptyString,
  name: nonEmptyString,
  type: attributeTypeSchema,
  options: z.array(nonEmptyString).optional(),
  unit: nonEmptyString.optional(),
  divisionIds: z.array(nonEmptyString),
  isVariantAxis: z.boolean(),
});

export const productMediaAssetSchema = z.object({
  id: nonEmptyString,
  url: nonEmptyString,
  alt: z.string().min(1).optional(),
  sortOrder: z.number().int().nonnegative().optional(),
});

export const productDocumentAssetSchema = z.object({
  id: nonEmptyString,
  name: nonEmptyString,
  url: nonEmptyString,
  mimeType: z.string().min(1).optional(),
  sizeBytes: z.number().int().nonnegative().optional(),
});

export const branchStockSettingsSchema = z.object({
  reorderLevel: z.number().nonnegative(),
  minStock: z.number().nonnegative(),
});

export const productSchema = z
  .object({
    id: nonEmptyString,
    name: nonEmptyString,
    description: z.string(),
    divisionId: nonEmptyString,
    categoryId: nonEmptyString,
    brandId: nonEmptyString,
    productType: productTypeSchema,
    catalogScope: catalogScopeSchema,
    ownerCompanyId: z.string().nullable(),
    availableBranchIds: z.array(nonEmptyString),
    status: productStatusSchema,
    images: z.array(productMediaAssetSchema),
    documents: z.array(productDocumentAssetSchema),
    tags: z.array(nonEmptyString),
    hsnCode: z.string(),
    taxId: z.string(),
    trackBatch: z.boolean(),
    trackSerial: z.boolean(),
    warrantyMonths: z.number().nonnegative(),
    createdAt: nonEmptyString,
    updatedAt: nonEmptyString,
    unitConversions: z.array(unitConversionSchema),
    saleUnit: nonEmptyString,
    purchaseUnit: nonEmptyString,
    stockUnit: nonEmptyString,
    subcategoryId: z.string().optional(),
    tileMaterial: z.string().optional(),
    tileSize: z.string().optional(),
    tileLength: z.string().optional(),
    tileWidth: z.string().optional(),
    tileThickness: z.string().optional(),
    surfaceFinish: z.string().optional(),
    design: z.string().optional(),
    colour: z.string().optional(),
    shape: z.string().optional(),
    grade: z.string().optional(),
    usage: z.string().optional(),
    edgeType: z.string().optional(),
    conversionFactor: z.number().nonnegative().optional(),
    piecesPerBox: z.number().nonnegative().optional(),
    sqftPerBox: z.number().nonnegative().optional(),
    sqmPerBox: z.number().nonnegative().optional(),
    boxesPerPallet: z.number().nonnegative().optional(),
    grossWeight: z.number().nonnegative().optional(),
    netWeight: z.number().nonnegative().optional(),
    packagingType: z.string().optional(),
  })
  .superRefine((product, context) => {
    if (product.status === "active" && !product.hsnCode.trim()) {
      context.addIssue({
        code: "custom",
        path: ["hsnCode"],
        message: messages.productMaster.hsnRequiredForPublish,
      });
    }
    if (product.status === "active" && !product.taxId.trim()) {
      context.addIssue({
        code: "custom",
        path: ["taxId"],
        message: messages.productMaster.taxRequiredForPublish,
      });
    }
  });

const attributeValueSchema = z.union([
  z.string(),
  z.number(),
  z.array(nonEmptyString),
]);

export const variantSchema = z.object({
  id: nonEmptyString,
  productId: nonEmptyString,
  sku: nonEmptyString,
  barcode: nonEmptyString,
  attributeValues: z.record(z.string(), attributeValueSchema),
  unitOverrides: z.record(z.string(), nonEmptyString),
  images: z.array(productMediaAssetSchema),
  status: variantStatusSchema,
  costPrice: z.number().int().nonnegative(),
  stockSettings: z.record(z.string(), branchStockSettingsSchema),
});

export const taxRateSchema = z.object({
  id: nonEmptyString,
  name: nonEmptyString,
  gstPercent: z.number().nonnegative(),
  cessPercent: z.number().nonnegative(),
  isActive: z.boolean(),
});

export const hsnCodeSchema = z.object({
  code: nonEmptyString,
  description: z.string(),
  defaultTaxId: nonEmptyString,
});

export const priceListSchema = z.object({
  id: nonEmptyString,
  name: nonEmptyString,
  isDefault: z.boolean(),
  status: catalogStatusSchema,
  taxInclusive: z.boolean(),
});

export const priceEntrySchema = z.object({
  variantId: nonEmptyString,
  priceListId: nonEmptyString,
  unit: nonEmptyString,
  price: z.number().int().nonnegative(),
  effectiveFrom: nonEmptyString,
  effectiveTo: z.string().nullable(),
  changedBy: nonEmptyString,
  reason: z.string(),
});

export const activityLogSchema = z.object({
  id: nonEmptyString,
  productId: nonEmptyString,
  action: nonEmptyString,
  actor: nonEmptyString,
  details: z.string(),
  timestamp: nonEmptyString,
});

export type CategoryValues = z.infer<typeof categorySchema>;
export type BrandValues = z.infer<typeof brandSchema>;
export type UnitValues = z.infer<typeof unitSchema>;
export type UnitFactorValues = z.infer<typeof unitFactorSchema>;
export type UnitConversionValues = z.infer<typeof unitConversionSchema>;
export type AttributeDefinitionValues = z.infer<
  typeof attributeDefinitionSchema
>;
export type ProductMediaAssetValues = z.infer<typeof productMediaAssetSchema>;
export type ProductDocumentAssetValues = z.infer<
  typeof productDocumentAssetSchema
>;
export type BranchStockSettingsValues = z.infer<
  typeof branchStockSettingsSchema
>;
export type ProductValues = z.infer<typeof productSchema>;
export type VariantValues = z.infer<typeof variantSchema>;
export type TaxRateValues = z.infer<typeof taxRateSchema>;
export type HSNCodeValues = z.infer<typeof hsnCodeSchema>;
export type PriceListValues = z.infer<typeof priceListSchema>;
export type PriceEntryValues = z.infer<typeof priceEntrySchema>;
export type ActivityLogValues = z.infer<typeof activityLogSchema>;

export type ProductSchemaTypes = {
  category: Category;
  brand: Brand;
  unit: Unit;
  unitFactor: UnitFactor;
  unitConversion: UnitConversion;
  attributeDefinition: AttributeDefinition;
  productMediaAsset: ProductMediaAsset;
  productDocumentAsset: ProductDocumentAsset;
  branchStockSettings: BranchStockSettings;
  product: Product;
  variant: Variant;
  taxRate: TaxRate;
  hsnCode: HSNCode;
  priceList: PriceList;
  priceEntry: PriceEntry;
  activityLog: ActivityLog;
};
