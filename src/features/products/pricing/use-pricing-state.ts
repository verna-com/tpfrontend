"use client";

import { useState } from "react";
import {
  entryKey,
  startOfDay,
  type EditState,
} from "@/features/products/pricing/pricing-utils";
import { useBulkPriceUpdate } from "@/features/products/pricing/use-bulk-price-update";
import { usePricingData } from "@/features/products/pricing/use-pricing-data";
import { useDivision, useEffectiveDemoUser } from "@/hooks/use-org-context";
import {
  useCreatePriceEntry,
  useUpdatePriceEntry,
} from "@/hooks/use-product-master";
import { toPaise } from "@/lib/money";
import type { PriceEntry } from "@/types/product-master";

/** Everything the pricing page shows and does, minus permissions. */
export function usePricingState() {
  const { user } = useEffectiveDemoUser();
  const { division } = useDivision();
  const [selectedPriceListId, setSelectedPriceListId] = useState<string>("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [edit, setEdit] = useState<EditState | null>(null);
  const [historyVariantId, setHistoryVariantId] = useState<string | null>(null);
  const [selectedVariantIds, setSelectedVariantIds] = useState<Set<string>>(
    new Set(),
  );
  // One error flag for inline saves and the bulk wizard; the wizard shows it.
  const [mutationError, setMutationError] = useState(false);

  const data = usePricingData({ page, search });
  const updatePriceEntry = useUpdatePriceEntry();
  const createPriceEntry = useCreatePriceEntry();
  const activePriceListId = selectedPriceListId || data.priceLists[0]?.id || "";
  const bulk = useBulkPriceUpdate({
    data,
    activePriceListId,
    selectedVariantIds,
    divisionId: division?.id,
    changedBy: user?.name,
    setError: setMutationError,
  });

  const historyEntries = historyVariantId
    ? data.entries.filter((entry) => entry.variantId === historyVariantId)
    : [];
  const historyVariant = historyVariantId
    ? data.variantById.get(historyVariantId)
    : undefined;
  const historyProduct = historyVariant
    ? data.productById.get(historyVariant.productId)
    : undefined;

  const saveEntry = async () => {
    if (!edit || !activePriceListId) return;
    const rupees = Number(edit.price);
    if (!Number.isFinite(rupees) || rupees < 0) return;
    const price = toPaise(rupees);
    setMutationError(false);
    try {
      const existing = data.entryByKey.get(
        entryKey(edit.variantId, edit.priceListId),
      );
      if (existing) {
        await updatePriceEntry.mutateAsync({
          key: { variantId: edit.variantId, priceListId: edit.priceListId },
          patch: { price, effectiveFrom: startOfDay(edit.effectiveFrom) },
        });
      } else {
        const variant = data.variantById.get(edit.variantId);
        const product = variant
          ? data.productById.get(variant.productId)
          : undefined;
        if (!variant || !product) return;
        const entry: PriceEntry = {
          variantId: variant.id,
          priceListId: edit.priceListId,
          unit: product.saleUnit,
          price,
          effectiveFrom: startOfDay(edit.effectiveFrom),
          effectiveTo: null,
          changedBy: user?.name ?? "",
          reason: "",
        };
        await createPriceEntry.mutateAsync(entry);
      }
      setEdit(null);
    } catch {
      setMutationError(true);
    }
  };

  const toggleVariant = (variantId: string, checked: boolean) => {
    setSelectedVariantIds((current) => {
      const next = new Set(current);
      if (checked) next.add(variantId);
      else next.delete(variantId);
      return next;
    });
  };

  return {
    ...data,
    division,
    search,
    page,
    edit,
    activePriceListId,
    selectedVariantIds,
    mutationError,
    history: historyVariant
      ? {
          variant: historyVariant,
          product: historyProduct,
          entries: historyEntries,
        }
      : null,
    bulk,
    setEdit,
    saveEntry,
    toggleVariant,
    setPage,
    showHistory: setHistoryVariantId,
    closeHistory: () => setHistoryVariantId(null),
    selectPriceList: (id: string) => {
      setSelectedPriceListId(id);
      setPage(1);
    },
    changeSearch: (value: string) => {
      setSearch(value);
      setPage(1);
    },
  };
}

export type PricingState = ReturnType<typeof usePricingState>;
