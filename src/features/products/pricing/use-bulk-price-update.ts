"use client";

import { useMemo, useState } from "react";
import {
  hasNegativeMargin,
  roundingOptions,
  type BulkScope,
} from "@/features/products/pricing/pricing-utils";
import type { PricingData } from "@/features/products/pricing/use-pricing-data";
import {
  useConfirmBulkPriceAdjustment,
  usePreviewBulkPriceAdjustment,
} from "@/hooks/use-product-master";
import { toPaise } from "@/lib/money";
import type {
  BulkPriceAdjustmentPreview,
  BulkPriceAdjustmentRequest,
  PriceAdjustmentType,
} from "@/types/product-master";

/** The bulk price update wizard: pick a scope, set the change, preview, confirm. */
export function useBulkPriceUpdate({
  data,
  activePriceListId,
  selectedVariantIds,
  divisionId,
  changedBy,
  setError,
}: {
  data: Pick<PricingData, "allVariants" | "products" | "productById">;
  activePriceListId: string;
  selectedVariantIds: Set<string>;
  divisionId: string | undefined;
  changedBy: string | undefined;
  setError: (failed: boolean) => void;
}) {
  const { allVariants, products, productById } = data;
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [scope, setScope] = useState<BulkScope>("division");
  const [filterId, setFilterId] = useState("");
  const [priceListId, setPriceListId] = useState("");
  const [adjustmentType, setAdjustmentType] =
    useState<PriceAdjustmentType>("percentage");
  const [amount, setAmount] = useState("0");
  const [rounding, setRounding] = useState("none");
  const [preview, setPreview] = useState<BulkPriceAdjustmentPreview | null>(
    null,
  );
  const [negativeConfirmed, setNegativeConfirmed] = useState(false);
  const previewBulk = usePreviewBulkPriceAdjustment();
  const confirmBulk = useConfirmBulkPriceAdjustment();

  const listId = priceListId || activePriceListId;
  const filterOptions = useMemo(
    () =>
      Array.from(
        new Set(
          products.map((product) =>
            scope === "brand" ? product.brandId : product.categoryId,
          ),
        ),
      ).sort(),
    [scope, products],
  );

  const variantIds = (() => {
    if (scope === "selection") return Array.from(selectedVariantIds);
    return allVariants
      .filter((variant) => {
        const product = productById.get(variant.productId);
        if (!product) return false;
        if (scope === "brand") return !filterId || product.brandId === filterId;
        if (scope === "category")
          return !filterId || product.categoryId === filterId;
        return divisionId ? product.divisionId === divisionId : true;
      })
      .map((variant) => variant.id);
  })();

  const reset = () => {
    setOpen(false);
    setStep(1);
    setPreview(null);
    setNegativeConfirmed(false);
    setError(false);
  };

  const buildRequest = (): BulkPriceAdjustmentRequest | null => {
    const value = Number(amount);
    if (!listId || !Number.isFinite(value)) return null;
    return {
      priceListId: listId,
      variantIds,
      adjustmentType,
      // A fixed change is typed in rupees; the request carries paise.
      amount: adjustmentType === "fixed" ? toPaise(value) : value,
      rounding: roundingOptions(rounding),
      changedBy,
    };
  };

  const previewChanges = async () => {
    const request = buildRequest();
    if (!request) return;
    setError(false);
    try {
      const next = await previewBulk.mutateAsync(request);
      setPreview(next);
      setNegativeConfirmed(false);
      setStep(3);
    } catch {
      setError(true);
    }
  };

  const confirmChanges = async () => {
    if (!preview) return;
    if (hasNegativeMargin(preview) && !negativeConfirmed) return;
    setError(false);
    try {
      await confirmBulk.mutateAsync(preview);
      reset();
    } catch {
      setError(true);
    }
  };

  return {
    open,
    step,
    scope,
    filterId,
    listId,
    adjustmentType,
    amount,
    rounding,
    preview,
    negativeConfirmed,
    filterOptions,
    previewPending: previewBulk.isPending,
    confirmPending: confirmBulk.isPending,
    scopeReady: !(
      !listId ||
      (scope === "selection" && selectedVariantIds.size === 0) ||
      ((scope === "brand" || scope === "category") && !filterId)
    ),
    start: () => {
      setOpen(true);
      setPriceListId(activePriceListId);
    },
    reset,
    setStep,
    chooseScope: (next: BulkScope) => {
      setScope(next);
      setFilterId("");
    },
    setFilterId,
    setPriceListId,
    setAdjustmentType,
    setAmount,
    setRounding,
    setNegativeConfirmed,
    previewChanges,
    confirmChanges,
  };
}

export type BulkPriceUpdate = ReturnType<typeof useBulkPriceUpdate>;
