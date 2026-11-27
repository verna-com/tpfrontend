import "@/lib/zod-config";
import { z } from "zod";
export const interCompanyRelationshipSchema = z.object({
  fromCompanyId: z.string(),
  toCompanyId: z.string(),
  pricingBasis: z.enum([
    "at-cost",
    "cost-plus-percent",
    "price-list",
    "manual",
  ]),
  markupPercent: z.number().nonnegative().optional(),
  taxMode: z.enum(["taxable-supply", "non-supply", "as-configured"]),
});
export const settlementSchema = z.object({
  fromCompanyId: z.string(),
  toCompanyId: z.string(),
  amount: z.number().int().positive(),
  mode: z.enum(["bank", "cash", "adjustment"]),
});
