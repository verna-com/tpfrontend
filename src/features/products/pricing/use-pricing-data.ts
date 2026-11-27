"use client";

import { useMemo } from "react";
import { entryKey, PAGE_SIZE } from "@/features/products/pricing/pricing-utils";
import { useNames } from "@/hooks/use-names";
import {
  usePriceEntries,
  usePriceLists,
  useProducts,
  useVariants,
} from "@/hooks/use-product-master";

/** Price lists, the page of variants being priced and their lookups. */
export function usePricingData({
  page,
  search,
}: {
  page: number;
  search: string;
}) {
  const priceListsQuery = usePriceLists({ page: 1, pageSize: 100 });
  const variantsQuery = useVariants({ page, pageSize: PAGE_SIZE, search });
  const allVariantsQuery = useVariants({ page: 1, pageSize: 500 });
  const productsQuery = useProducts({ page: 1, pageSize: 500 });
  const entriesQuery = usePriceEntries({ page: 1, pageSize: 500 });

  const priceLists = useMemo(
    () => priceListsQuery.data?.rows ?? [],
    [priceListsQuery.data?.rows],
  );
  const variants = useMemo(
    () => variantsQuery.data?.rows ?? [],
    [variantsQuery.data?.rows],
  );
  const allVariants = useMemo(
    () => allVariantsQuery.data?.rows ?? [],
    [allVariantsQuery.data?.rows],
  );
  const products = useMemo(
    () => productsQuery.data?.rows ?? [],
    [productsQuery.data?.rows],
  );
  const entries = useMemo(
    () => entriesQuery.data?.rows ?? [],
    [entriesQuery.data?.rows],
  );
  const productById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products],
  );
  const entryByKey = useMemo(
    () =>
      new Map(
        entries.map((entry) => [
          entryKey(entry.variantId, entry.priceListId),
          entry,
        ]),
      ),
    [entries],
  );
  const listNames = useNames(priceLists);
  const variantById = useMemo(
    () => new Map(allVariants.map((variant) => [variant.id, variant])),
    [allVariants],
  );

  const total = variantsQuery.data?.total ?? 0;
  const loading =
    priceListsQuery.isLoading ||
    variantsQuery.isLoading ||
    productsQuery.isLoading ||
    entriesQuery.isLoading;
  const hasError =
    priceListsQuery.isError ||
    variantsQuery.isError ||
    productsQuery.isError ||
    entriesQuery.isError;
  const empty = !loading && !hasError && variantsQuery.data?.total === 0;

  const retry = () => {
    void Promise.all([
      priceListsQuery.refetch(),
      variantsQuery.refetch(),
      productsQuery.refetch(),
      entriesQuery.refetch(),
    ]);
  };

  return {
    priceLists,
    priceListsLoading: priceListsQuery.isLoading,
    variants,
    allVariants,
    products,
    entries,
    productById,
    entryByKey,
    listNames,
    variantById,
    total,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    loading,
    hasError,
    empty,
    retry,
  };
}

export type PricingData = ReturnType<typeof usePricingData>;
