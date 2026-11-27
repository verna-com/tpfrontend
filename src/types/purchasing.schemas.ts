import "@/lib/zod-config";
import { z } from "zod";
export const supplierSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  name: z.string().min(1),
  type: z.enum([
    "manufacturer",
    "distributor",
    "brand-principal",
    "local-trader",
    "transporter",
    "service",
  ]),
  contactPersons: z.array(z.string()),
  phones: z.array(z.string()),
  email: z.string().email().optional(),
  gstin: z
    .string()
    .regex(/^\d{2}[A-Z0-9]{10,13}$/, "Use a valid GSTIN format")
    .optional(),
  billingAddress: z.string().min(1),
  state: z.string().min(1),
  stateCode: z.string().min(1),
  paymentTerms: z.number().int().nonnegative(),
  creditLimit: z.number().nonnegative(),
  status: z.enum(["active", "on-hold", "blocked"]),
});
export const purchaseLineSchema = z.object({
  variantId: z.string().min(1),
  description: z.string().min(1),
  purchaseUnit: z.string().min(1),
  orderedQty: z.number().positive(),
  receivedQty: z.number().nonnegative(),
  rejectedQty: z.number().nonnegative(),
  billedQty: z.number().nonnegative(),
  rate: z.number().int().nonnegative(),
  discount: z.number().nonnegative(),
  taxId: z.string().min(1),
});
