import { messages } from "@/lib/messages";
import { toPaise, type Paise } from "@/lib/money";
import type {
  BulkPriceAdjustmentPreview,
  PriceList,
  PriceRoundingOptions,
} from "@/types/product-master";

export const PAGE_SIZE = 25;
export const currentDate = () => new Date().toISOString().slice(0, 10);

export function inputDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? currentDate()
    : date.toISOString().slice(0, 10);
}

/** A date input's value as the ISO timestamp of that day's local midnight. */
export const startOfDay = (value: string) =>
  new Date(`${value}T00:00:00`).toISOString();

export function marginFor(price: Paise, cost: Paise): number {
  return price > 0 ? ((price - cost) / price) * 100 : -100;
}

export function statusVariant(
  status: PriceList["status"],
): "success" | "danger" {
  return status === "active" ? "success" : "danger";
}

/** Lookup key of a variant's entry in one price list. */
export const entryKey = (variantId: string, priceListId: string) =>
  `${variantId}:${priceListId}`;

export type EditState = {
  variantId: string;
  priceListId: string;
  price: string;
  effectiveFrom: string;
};

export const bulkScopes = [
  "division",
  "brand",
  "category",
  "selection",
] as const;
export type BulkScope = (typeof bulkScopes)[number];

export function scopeLabel(scope: BulkScope): string {
  return scope === "division"
    ? messages.productMaster.division
    : scope === "brand"
      ? messages.productMaster.brand
      : scope === "category"
        ? messages.productMaster.category
        : messages.common.items;
}

/** "whole" rounds to whole rupees, "five" to the nearest ₹5. */
export function roundingOptions(
  rounding: string,
): PriceRoundingOptions | undefined {
  return rounding === "whole"
    ? { decimals: 0 }
    : rounding === "five"
      ? { decimals: 0, increment: toPaise(5) }
      : undefined;
}

/** Whether any previewed price would sell at or below cost. */
export const hasNegativeMargin = (preview: BulkPriceAdjustmentPreview) =>
  preview.rows.some((row) => row.after <= row.costPrice);
