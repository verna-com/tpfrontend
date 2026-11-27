import type { Paise } from "@/lib/money";
import type {
  BulkPriceAdjustmentRequest,
  PriceAdjustmentPreviewRow,
  PriceEntry,
  PriceEntryKey,
  PriceRoundingOptions,
} from "@/types/product-master";
import type { ServiceScope } from "@/services/contracts";
import {
  beginRequest,
  clone,
  priceEntries,
  priceLists,
  products,
  setProductMasterErrorState,
  variants,
} from "@/services/product-master/store";
import { asReadable, listResult } from "@/services/product-master/query";
import { variantInScope } from "@/services/product-master/variants";
import type { PriceService } from "@/services/product-master/types";

let previewSequence = 0;

function priceEntryInScope(entry: PriceEntry, scope: ServiceScope): boolean {
  const variant = variants.find((item) => item.id === entry.variantId);
  return variant ? variantInScope(variant, scope) : false;
}

function assertPriceEntry(entry: PriceEntry, scope: ServiceScope): void {
  if (!priceEntryInScope(entry, scope)) {
    throw new Error("Price entry is outside the current organization scope.");
  }
}

function priceEntryLookup(entry: PriceEntry, key: string): unknown {
  if (key === "productId" || key === "productName" || key === "sku") {
    const variant = variants.find((item) => item.id === entry.variantId);
    const product = variant
      ? products.find((item) => item.id === variant.productId)
      : undefined;
    if (key === "productId") return product?.id;
    if (key === "productName") return product?.name;
    return variant?.sku;
  }
  return asReadable(entry)[key];
}

function priceEntrySearchText(entry: PriceEntry): string {
  const variant = variants.find((item) => item.id === entry.variantId);
  const product = variant
    ? products.find((item) => item.id === variant.productId)
    : undefined;
  const list = priceLists.find((item) => item.id === entry.priceListId);
  return [
    entry.variantId,
    entry.unit,
    entry.reason,
    variant?.sku,
    variant?.barcode,
    product?.name,
    product?.hsnCode,
    list?.name,
  ].join(" ");
}

function samePriceKey(first: PriceEntryKey, second: PriceEntryKey): boolean {
  return (
    first.variantId === second.variantId &&
    first.priceListId === second.priceListId
  );
}

function priceEntryAt(
  key: PriceEntryKey,
): { index: number; entry: PriceEntry } | null {
  const index = priceEntries.findIndex((entry) => samePriceKey(entry, key));
  const entry = priceEntries[index];
  return index >= 0 && entry ? { index, entry } : null;
}

/**
 * Rounds a price in paise: first to a multiple of `increment` paise, then to
 * `decimals` rupee places. The result is always whole paise.
 */
function roundPrice(value: Paise, options?: PriceRoundingOptions): Paise {
  let rounded = value;
  if (options?.increment && options.increment > 0)
    rounded = Math.round(rounded / options.increment) * options.increment;
  if (options?.decimals !== undefined) {
    const step = 10 ** (2 - Math.min(2, Math.max(0, options.decimals)));
    rounded = Math.round(rounded / step) * step;
  }
  return Math.max(0, Math.round(rounded));
}

function adjustedPrice(
  before: Paise,
  request: BulkPriceAdjustmentRequest,
): Paise {
  const raw =
    request.adjustmentType === "percentage"
      ? before * (1 + request.amount / 100)
      : before + request.amount;
  return roundPrice(raw, request.rounding);
}

function validateBulkRequest(request: BulkPriceAdjustmentRequest): void {
  if (!priceLists.some((list) => list.id === request.priceListId))
    throw new Error("Price list not found.");
  if (!Number.isFinite(request.amount))
    throw new Error("Price adjustment amount must be finite.");
}

export const priceService: PriceService = {
  setErrorState: setProductMasterErrorState,
  async list(params) {
    await beginRequest();
    // ListParams has no permission field: cost visibility is intentionally a UI/export gate.
    return listResult(
      priceEntries.filter((entry) => priceEntryInScope(entry, params)),
      params,
      priceEntrySearchText,
      priceEntryLookup,
    );
  },
  async get(key, scope) {
    await beginRequest();
    const located = priceEntryAt(key);
    return located && priceEntryInScope(located.entry, scope)
      ? clone(located.entry)
      : null;
  },
  async create(data, scope) {
    await beginRequest();
    if (priceEntryAt(data))
      throw new Error(
        "Price entry already exists for this variant and price list.",
      );
    const variant = variants.find((item) => item.id === data.variantId);
    if (!variant || !priceLists.some((list) => list.id === data.priceListId))
      throw new Error("Variant or price list not found.");
    assertPriceEntry(data, scope);
    priceEntries.unshift(clone(data));
    return clone(data);
  },
  async update(key, patch, scope) {
    await beginRequest();
    const located = priceEntryAt(key);
    if (!located || !priceEntryInScope(located.entry, scope))
      throw new Error(
        "Price entry not found in the current organization scope.",
      );
    const updated = {
      ...located.entry,
      ...clone(patch),
      variantId: key.variantId,
      priceListId: key.priceListId,
    };
    assertPriceEntry(updated, scope);
    priceEntries[located.index] = updated;
    return clone(updated);
  },
  async delete(key, scope) {
    await beginRequest();
    const located = priceEntryAt(key);
    if (!located || !priceEntryInScope(located.entry, scope))
      throw new Error(
        "Price entry not found in the current organization scope.",
      );
    priceEntries.splice(located.index, 1);
  },
  async previewBulkAdjustment(request, scope) {
    await beginRequest();
    validateBulkRequest(request);
    const wantedVariants = request.variantIds
      ? new Set(request.variantIds)
      : null;
    const rows: PriceAdjustmentPreviewRow[] = [];
    const warnings: string[] = [];
    priceEntries
      .filter((entry) => entry.priceListId === request.priceListId)
      .filter((entry) => !wantedVariants || wantedVariants.has(entry.variantId))
      .filter((entry) => priceEntryInScope(entry, scope))
      .forEach((entry) => {
        const variant = variants.find((item) => item.id === entry.variantId);
        const product = variant
          ? products.find((item) => item.id === variant.productId)
          : undefined;
        if (!variant || !product) return;
        const after = adjustedPrice(entry.price, request);
        const marginPercent =
          after > 0 ? ((after - variant.costPrice) / after) * 100 : -100;
        const marginWarning =
          after <= variant.costPrice
            ? "Adjusted price is at or below cost."
            : marginPercent < 10
              ? "Adjusted margin is below 10%."
              : null;
        if (marginWarning) warnings.push(`${variant.sku}: ${marginWarning}`);
        rows.push({
          variantId: entry.variantId,
          priceListId: entry.priceListId,
          productId: product.id,
          sku: variant.sku,
          before: entry.price,
          after,
          costPrice: variant.costPrice,
          marginPercent: Math.round(marginPercent * 100) / 100,
          marginWarning,
        });
      });
    previewSequence += 1;
    return {
      token: `price-preview-${Date.now()}-${previewSequence}`,
      request: clone(request),
      rows,
      warnings: [...new Set(warnings)],
    };
  },
  async confirmBulkAdjustment(preview, scope) {
    await beginRequest();
    validateBulkRequest(preview.request);
    const updatedRows: PriceEntry[] = [];
    for (const row of preview.rows) {
      const located = priceEntryAt(row);
      if (!located)
        throw new Error(
          `Price entry ${row.variantId}/${row.priceListId} no longer exists.`,
        );
      assertPriceEntry(located.entry, scope);
      const updated: PriceEntry = {
        ...located.entry,
        price: row.after,
        changedBy: preview.request.changedBy ?? located.entry.changedBy,
        reason: preview.request.reason ?? "Bulk price adjustment",
      };
      priceEntries[located.index] = updated;
      updatedRows.push(clone(updated));
    }
    return {
      committed: true,
      rows: updatedRows,
      warnings: clone(preview.warnings),
    };
  },
  async applyBulkAdjustment(request, scope) {
    const preview = await this.previewBulkAdjustment(request, scope);
    return preview;
  },
};

export const variantPriceService = priceService;
export const productMasterPriceService = priceService;
