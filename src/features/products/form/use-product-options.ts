"use client";

import {
  useAttributes,
  useBrands,
  useCategories,
  useHsnCodes,
  usePriceLists,
  useTaxRates,
  useUnits,
  useVariants,
} from "@/hooks/use-product-master";

/**
 * Lookup lists for every tab, fetched up front so a tab opens with its
 * options ready. Division-bound lists follow the chosen division.
 */
export function useProductOptions(
  divisionId: string,
  productId: string | undefined,
) {
  const categoriesQuery = useCategories({ pageSize: 200 });
  const brandsQuery = useBrands({ pageSize: 200 });
  const unitsQuery = useUnits({ pageSize: 200 });
  const attributesQuery = useAttributes({ pageSize: 200 });
  const taxRatesQuery = useTaxRates({ pageSize: 200 });
  const hsnQuery = useHsnCodes({ pageSize: 200 });
  const priceListsQuery = usePriceLists({ pageSize: 200 });
  const variantsQuery = useVariants({ pageSize: 500 });

  return {
    categories: (categoriesQuery.data?.rows ?? []).filter(
      (category) => !divisionId || category.divisionId === divisionId,
    ),
    brands: (brandsQuery.data?.rows ?? []).filter(
      (brand) => !divisionId || brand.divisionIds.includes(divisionId),
    ),
    attributes: (attributesQuery.data?.rows ?? []).filter(
      (attribute) => !divisionId || attribute.divisionIds.includes(divisionId),
    ),
    variants: (variantsQuery.data?.rows ?? []).filter(
      (variant) => variant.productId === productId,
    ),
    units: unitsQuery.data?.rows ?? [],
    taxRates: (taxRatesQuery.data?.rows ?? []).filter(
      (taxRate) => taxRate.isActive,
    ),
    hsnCodes: hsnQuery.data?.rows ?? [],
    priceLists: priceListsQuery.data?.rows ?? [],
  };
}
