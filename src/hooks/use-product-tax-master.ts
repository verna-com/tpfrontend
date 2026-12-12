"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { services } from "@/services/registry";
import type {
  DiscountRecordInput,
  GstRateInput,
  HsnCodeInput,
  ProductCategoryInput,
  ProductRecordInput,
  ProductSubcategoryInput,
} from "@/types/product-tax-master";

const { productTaxMaster } = services;
const root = ["product-tax-master"] as const;
const key = (name: string) => [...root, name];

function useMasterQuery<T>(name: string, fetch: () => Promise<T>) {
  return useQuery({ queryKey: key(name), queryFn: fetch });
}

function useMasterSave<TInput, TResult>(
  name: string,
  save: (input: TInput) => Promise<TResult>,
  alsoRefresh: string[] = [],
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: save,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: key(name) });
      for (const other of alsoRefresh)
        void client.invalidateQueries({ queryKey: key(other) });
    },
  });
}

export function useGstRates() {
  return useMasterQuery("gst-rates", () => productTaxMaster.gstRates.list());
}

export function useSaveGstRate() {
  return useMasterSave<GstRateInput, unknown>(
    "gst-rates",
    (input) => productTaxMaster.gstRates.save(input),
    ["hsn"],
  );
}

export function useProductCategories() {
  return useMasterQuery("categories", () => productTaxMaster.categories.list());
}

export function useSaveProductCategory() {
  return useMasterSave<ProductCategoryInput, unknown>(
    "categories",
    (input) => productTaxMaster.categories.save(input),
    ["subcategories"],
  );
}

export function useProductSubcategories() {
  return useMasterQuery("subcategories", () =>
    productTaxMaster.subcategories.list(),
  );
}

export function useSaveProductSubcategory() {
  return useMasterSave<ProductSubcategoryInput, unknown>(
    "subcategories",
    (input) => productTaxMaster.subcategories.save(input),
    ["products"],
  );
}

export function useHsnCodes() {
  return useMasterQuery("hsn", () => productTaxMaster.hsnCodes.list());
}

export function useSaveHsnCode() {
  return useMasterSave<HsnCodeInput, unknown>(
    "hsn",
    (input) => productTaxMaster.hsnCodes.save(input),
    ["products"],
  );
}

export function useProductRecords() {
  return useMasterQuery("products", () => productTaxMaster.products.list());
}

export function useSaveProductRecord() {
  return useMasterSave<ProductRecordInput, unknown>("products", (input) =>
    productTaxMaster.products.save(input),
  );
}

export function useDiscountRecords() {
  return useMasterQuery("discounts", () => productTaxMaster.discounts.list());
}

export function useSaveDiscountRecord() {
  return useMasterSave<DiscountRecordInput, unknown>(
    "discounts",
    (input) => productTaxMaster.discounts.save(input),
    ["categories"],
  );
}

/** The category, subcategory, HSN and rate lists the product form selects. */
export function useMasterOptions() {
  const categories = useProductCategories();
  const subcategories = useProductSubcategories();
  const hsn = useHsnCodes();
  const rates = useGstRates();
  const products = useProductRecords();
  return {
    categories: categories.data ?? [],
    subcategories: subcategories.data ?? [],
    hsnCodes: hsn.data ?? [],
    rates: rates.data ?? [],
    products: products.data ?? [],
    categoryMap: new Map((categories.data ?? []).map((row) => [row.id, row])),
    subcategoryMap: new Map(
      (subcategories.data ?? []).map((row) => [row.id, row]),
    ),
    hsnMap: new Map((hsn.data ?? []).map((row) => [row.id, row])),
    rateMap: new Map((rates.data ?? []).map((row) => [row.id, row])),
  };
}
