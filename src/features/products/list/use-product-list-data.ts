"use client";

import { useMemo } from "react";
import {
  priceRangeForProduct,
  type ProductCounts,
  type ProductRow,
  type VariantSummary,
} from "@/features/products/list/product-rows";
import { useNames } from "@/hooks/use-names";
import { useDivision } from "@/hooks/use-org-context";
import {
  useBrands,
  useCategories,
  usePriceEntries,
  usePriceLists,
  useProducts,
  useVariants,
} from "@/hooks/use-product-master";
import { useProductCategories } from "@/hooks/use-product-tax-master";
import type { ListOptions } from "@/hooks/use-query-scope";
import { countWhere } from "@/lib/collections";
import { messages } from "@/lib/messages";

/** The product page, its lookups and the catalog-wide counts. */
export function useProductListData(query: ListOptions, canViewCost: boolean) {
  const { accessibleDivisions } = useDivision();
  const result = useProducts(query);
  const allProducts = useProducts({ page: 1, pageSize: 1000 });
  const variants = useVariants({ page: 1, pageSize: 2000 });
  const prices = usePriceEntries({ page: 1, pageSize: 9000 });
  const categories = useCategories({ page: 1, pageSize: 300 });
  // The form picks categories from the product category master, so the list
  // resolves both kinds of category id.
  const masterCategories = useProductCategories();
  const brands = useBrands({ page: 1, pageSize: 300 });
  const priceLists = usePriceLists({ page: 1, pageSize: 100 });
  const defaultPriceList = priceLists.data?.rows.find((item) => item.isDefault);
  const defaultPriceListId = defaultPriceList?.id;

  const masterCategoryRows = useMemo(
    () => masterCategories.data ?? [],
    [masterCategories.data],
  );
  const categoryNames = useMemo(() => {
    const map = new Map<string, string>();
    for (const row of categories.data?.rows ?? []) map.set(row.id, row.name);
    for (const row of masterCategoryRows) map.set(row.id, row.name);
    return map;
  }, [categories.data?.rows, masterCategoryRows]);
  const categoryOptions = useMemo(() => {
    const catalogRows = categories.data?.rows ?? [];
    const names = new Set(catalogRows.map((row) => row.name.toLowerCase()));
    return [
      ...catalogRows.map((row) => ({ id: row.id, name: row.name })),
      ...masterCategoryRows
        .filter((row) => !names.has(row.name.toLowerCase()))
        .map((row) => ({ id: row.id, name: row.name })),
    ];
  }, [categories.data?.rows, masterCategoryRows]);
  const brandNames = useNames(brands.data?.rows);
  const divisionNames = useNames(accessibleDivisions);
  const variantMap = useMemo(() => {
    const map = new Map<string, VariantSummary[]>();
    for (const variant of variants.data?.rows ?? []) {
      const current = map.get(variant.productId) ?? [];
      current.push({
        id: variant.id,
        sku: variant.sku,
        barcode: variant.barcode,
        ...(canViewCost ? { costPrice: variant.costPrice } : {}),
      });
      map.set(variant.productId, current);
    }
    return map;
  }, [canViewCost, variants.data?.rows]);
  const rows = useMemo<ProductRow[]>(
    () =>
      (result.data?.rows ?? []).map((product) => {
        const productVariants = variantMap.get(product.id) ?? [];
        const priceRange = priceRangeForProduct(
          productVariants.map((item) => item.id),
          prices.data?.rows ?? [],
          defaultPriceListId,
        );
        return {
          ...product,
          brandName:
            brandNames.get(product.brandId) ?? messages.common.unavailable,
          categoryName:
            categoryNames.get(product.categoryId) ??
            messages.common.unavailable,
          divisionName:
            divisionNames.get(product.divisionId) ??
            messages.common.unavailable,
          variantCount: productVariants.length,
          sku: productVariants[0]?.sku ?? "",
          barcode: productVariants[0]?.barcode ?? "",
          minPrice: priceRange?.min ?? null,
          maxPrice: priceRange?.max ?? null,
          ...(canViewCost
            ? { costPrice: productVariants[0]?.costPrice ?? 0 }
            : {}),
        };
      }),
    [
      brandNames,
      canViewCost,
      categoryNames,
      defaultPriceListId,
      divisionNames,
      prices.data?.rows,
      result.data?.rows,
      variantMap,
    ],
  );

  const aggregateRows = allProducts.data?.rows ?? [];
  const currentPricedVariantIds = useMemo(() => {
    const today = new Date();
    return new Set(
      (prices.data?.rows ?? [])
        .filter((entry) => {
          if (entry.priceListId !== defaultPriceListId) return false;
          const startsAt = new Date(entry.effectiveFrom);
          const endsAt = entry.effectiveTo ? new Date(entry.effectiveTo) : null;
          return startsAt <= today && (!endsAt || endsAt >= today);
        })
        .map((entry) => entry.variantId),
    );
  }, [defaultPriceListId, prices.data?.rows]);
  const counts: ProductCounts = {
    all: allProducts.data?.total ?? aggregateRows.length,
    active: countWhere(aggregateRows, (item) => item.status === "active"),
    draft: countWhere(aggregateRows, (item) => item.status === "draft"),
    discontinued: countWhere(
      aggregateRows,
      (item) => item.status === "discontinued",
    ),
    missing: countWhere(aggregateRows, (item) => {
      const productVariants = variantMap.get(item.id) ?? [];
      return (
        item.hsnCode.trim() === "" ||
        productVariants.length === 0 ||
        productVariants.some(
          (variant) => !currentPricedVariantIds.has(variant.id),
        )
      );
    }),
  };
  const metricsLoading =
    allProducts.isLoading ||
    variants.isLoading ||
    prices.isLoading ||
    priceLists.isLoading;

  return {
    result,
    rows,
    counts,
    metricsLoading,
    defaultPriceList,
    accessibleDivisions,
    categories: categoryOptions,
    brands: brands.data?.rows ?? [],
    priceLists: priceLists.data?.rows ?? [],
  };
}
