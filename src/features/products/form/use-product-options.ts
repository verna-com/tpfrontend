"use client";

import {
  useBrands,
  useAttributes,
  usePriceLists,
  useUnits,
  useVariants,
} from "@/hooks/use-product-master";
import {
  useGstRates,
  useHsnCodes,
  useProductCategories,
  useProductSubcategories,
  useTileSpecs,
  useUoms,
} from "@/hooks/use-product-tax-master";

/**
 * Lookup lists for every tab, fetched up front so a tab opens with its
 * options ready. Category, subcategory, HSN and GST options come from the
 * Admin > Masters > Product & tax master records.
 */
export function useProductOptions(
  divisionId: string,
  productId: string | undefined,
) {
  const categoriesQuery = useProductCategories();
  const subcategoriesQuery = useProductSubcategories();
  const hsnQuery = useHsnCodes();
  const ratesQuery = useGstRates();
  const tileSpecsQuery = useTileSpecs();
  const uomsQuery = useUoms();
  const brandsQuery = useBrands({ pageSize: 200 });
  const unitsQuery = useUnits({ pageSize: 200 });
  const attributesQuery = useAttributes({ pageSize: 200 });
  const priceListsQuery = usePriceLists({ pageSize: 200 });
  const variantsQuery = useVariants({ pageSize: 500 });

  return {
    categories: (categoriesQuery.data ?? []).filter(
      (category) => category.status === "active",
    ),
    subcategories: (subcategoriesQuery.data ?? []).filter(
      (subcategory) => subcategory.status === "active",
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
    hsnCodes: (hsnQuery.data ?? []).filter((hsn) => hsn.status === "active"),
    taxRates: (ratesQuery.data ?? []).filter(
      (rate) => rate.status === "active",
    ),
    tileSpecs: (tileSpecsQuery.data ?? []).filter(
      (spec) => spec.status === "active",
    ),
    uoms: (uomsQuery.data ?? []).filter((uom) => uom.status === "active"),
    priceLists: priceListsQuery.data?.rows ?? [],
  };
}
