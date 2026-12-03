import "@/lib/zod-config";
import { z } from "zod";
export const locationSchema = z.object({
  id: z.string().min(1),
  companyId: z.string().min(1),
  branchId: z.string().min(1),
  name: z.string().min(1),
  code: z.string().min(1),
  type: z.enum(["warehouse", "showroom", "yard", "damaged-bay", "transit"]),
  isSellable: z.boolean(),
  allowNegativeStock: z.boolean().optional(),
  inChargeUserId: z.string().optional(),
  status: z.enum(["active", "inactive"]),
});
export const stockMovementSchema = z.object({
  variantId: z.string().min(1),
  movementType: z.enum([
    "OPENING",
    "RECEIPT",
    "ISSUE",
    "SALE",
    "SALE_RETURN",
    "PURCHASE_RETURN",
    "TRANSFER_OUT",
    "TRANSFER_IN",
    "ADJUSTMENT_GAIN",
    "ADJUSTMENT_LOSS",
    "DAMAGE",
    "BREAKAGE",
    "COUNT_CORRECTION",
    "REVERSAL",
  ]),
  quantityBase: z.number().finite(),
  enteredQuantity: z.number().positive(),
  enteredUnit: z.string().min(1),
  unitCost: z.number().nonnegative(),
  companyId: z.string().min(1),
  branchId: z.string().min(1),
});
