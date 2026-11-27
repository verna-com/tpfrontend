import "@/lib/zod-config";
import { z } from "zod";
export const allocationSchema = z.object({
  openItemId: z.string(),
  amount: z.number().int().nonnegative(),
});
export const receiptSchema = z.object({
  customerId: z.string(),
  amount: z.number().int().positive(),
  mode: z.enum([
    "cash",
    "upi",
    "card",
    "bank-transfer",
    "cheque",
    "pdc",
    "adjustment-from-advance",
  ]),
  allocations: z.array(allocationSchema),
});
export const paymentSchema = receiptSchema
  .omit({ customerId: true })
  .extend({ supplierId: z.string() });
