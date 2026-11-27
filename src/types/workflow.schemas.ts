import "@/lib/zod-config";
import { z } from "zod";
export const conditionSchema = z.object({
  field: z.string(),
  operator: z.string(),
  value: z.unknown(),
  group: z.enum(["AND", "OR"]).optional(),
});
export const approvalRequestSchema = z.object({
  documentType: z.string(),
  action: z.string(),
  documentId: z.string(),
  reason: z.string().min(1),
  amount: z.number().int().nonnegative(),
});
