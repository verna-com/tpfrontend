/** Validation for the master editor; kept apart so only the editor loads zod. */
import "@/lib/zod-config";
import { z } from "zod";
import {
  attributeTypes,
  catalogStatus,
  unitTypes,
} from "@/features/masters/master-schemas";
import type { EditableKind } from "@/features/masters/master-schemas";

export const schemas = {
  categories: z.object({
    name: z.string().min(1),
    slug: z.string().min(1),
    parentId: z.string(),
    divisionId: z.string().min(1),
    sortOrder: z.coerce.number().int().min(0),
    status: z.enum(catalogStatus),
  }),
  brands: z.object({
    name: z.string().min(1),
    divisionIds: z.string(),
    isAuthorizedDealer: z.boolean(),
    defaultWarrantyMonths: z.coerce.number().int().min(0),
    status: z.enum(catalogStatus),
  }),
  units: z.object({
    name: z.string().min(1),
    symbol: z.string().min(1),
    type: z.enum(unitTypes),
  }),
  attributes: z.object({
    name: z.string().min(1),
    type: z.enum(attributeTypes),
    options: z.string(),
    unit: z.string(),
    divisionIds: z.string(),
    isVariantAxis: z.boolean(),
  }),
  taxes: z.object({
    name: z.string().min(1),
    gstPercent: z.coerce.number().min(0).max(100),
    cessPercent: z.coerce.number().min(0).max(100),
    isActive: z.boolean(),
  }),
  "price-lists": z.object({
    name: z.string().min(1),
    isDefault: z.boolean(),
    status: z.enum(catalogStatus),
    taxInclusive: z.boolean(),
  }),
} as const;

export type SchemaValues<K extends EditableKind> = z.infer<(typeof schemas)[K]>;
