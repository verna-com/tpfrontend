import "@/lib/zod-config";
import { z } from "zod";
import { messages } from "@/lib/messages";

export const loginSchema = z.object({
  email: z.string().email(messages.validation.email),
  password: z.string().min(1, messages.validation.password),
});

export const companySchema = z.object({
  name: z.string().min(2, messages.validation.minimumLength),
  legalName: z.string().min(2, messages.validation.minimumLength),
  gstin: z.string().min(5, messages.validation.minimumLength),
  address: z.string().min(5, messages.validation.address),
  invoicePrefix: z.string().min(1, messages.validation.required),
});

export const divisionSchema = z.object({
  name: z.string().min(2, messages.validation.minimumLength),
  slug: z.string().min(2, messages.validation.minimumLength),
  sharedAcrossGroup: z.boolean(),
});

export const localeSettingsSchema = z.object({
  country: z
    .string()
    .refine(
      (value) =>
        [
          "India",
          "United States",
          "United Kingdom",
          "United Arab Emirates",
        ].includes(value),
      messages.validation.chooseCountry,
    ),
  currency: z
    .string()
    .refine(
      (value) => ["INR", "USD", "GBP", "AED"].includes(value),
      messages.validation.chooseCurrency,
    ),
  taxSystem: z.string().min(1, messages.validation.required),
  taxCode: z.string().min(1, messages.validation.required),
  dateFormat: z
    .string()
    .refine(
      (value) => ["dd/MM/yyyy", "MM/dd/yyyy", "yyyy-MM-dd"].includes(value),
      messages.validation.chooseDateFormat,
    ),
  financialYearStartMonth: z.number().int().min(1).max(12),
  language: z.string().min(2, messages.validation.required),
});

export type LoginValues = z.infer<typeof loginSchema>;
