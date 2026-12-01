"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useQueryScope, type ListOptions } from "@/hooks/use-query-scope";
import type { ListQuery, Scope } from "@/services/ports";
import { services } from "@/services/registry";
import type { Division } from "@/types/domain";
import type {
  ActivityLog,
  AttributeDefinition,
  Brand,
  BulkPriceAdjustmentPreview,
  BulkPriceAdjustmentRequest,
  Category,
  HSNCode,
  PriceEntry,
  PriceEntryKey,
  PriceList,
  Product,
  TaxRate,
  Unit,
  Variant,
} from "@/types/product-master";

const rootKey = "product-master";

interface ProductMasterContext {
  scope: Scope;
  key: readonly unknown[];
}

function useProductMasterContext(): ProductMasterContext {
  const { scope, key } = useQueryScope();
  return { scope, key: [rootKey, "scope", ...key] };
}

function listParams(options: ListOptions, scope: Scope): ListQuery {
  return {
    ...scope,
    page: options.page ?? 1,
    pageSize: options.pageSize ?? 50,
    search: options.search ?? "",
    sort: options.sort ?? null,
    filters: options.filters ?? {},
  };
}

function queryKey(
  resource: string,
  context: ProductMasterContext,
  options?: ListOptions,
): readonly unknown[] {
  return [rootKey, resource, ...context.key.slice(2), options ?? {}];
}

function invalidateProductMaster(
  queryClient: ReturnType<typeof useQueryClient>,
): void {
  void queryClient.invalidateQueries({ queryKey: [rootKey] });
}

export function useProducts(options: ListOptions = {}) {
  const context = useProductMasterContext();
  const params = listParams(options, context.scope);
  return useQuery({
    queryKey: queryKey("products", context, options),
    queryFn: () => services.catalog.products.list(params),
    placeholderData: (previous) => previous,
  });
}

export function useProduct(id: string | null | undefined) {
  const context = useProductMasterContext();
  return useQuery({
    queryKey: [rootKey, "product", ...context.key.slice(2), id ?? null],
    queryFn: () =>
      id
        ? services.catalog.products.get(id, context.scope)
        : Promise.resolve(null),
    enabled: Boolean(id),
  });
}

/**
 * The product plus its ETag, for the edit form. A backend supplies a version
 * token; the in-memory store returns null, which disables the If-Match check.
 */
export function useProductVersion(id: string | null | undefined) {
  const context = useProductMasterContext();
  return useQuery({
    queryKey: [rootKey, "product-version", ...context.key.slice(2), id ?? null],
    queryFn: async () => {
      if (!id) return null;
      const port = services.catalog.products;
      return port.getWithMeta ? port.getWithMeta(id, context.scope) : null;
    },
    enabled: Boolean(id),
    staleTime: 0,
  });
}

export function useVariants(options: ListOptions = {}) {
  const context = useProductMasterContext();
  const params = listParams(options, context.scope);
  return useQuery({
    queryKey: queryKey("variants", context, options),
    queryFn: () => services.catalog.variants.list(params),
    placeholderData: (previous) => previous,
  });
}

export function useVariant(id: string | null | undefined) {
  const context = useProductMasterContext();
  return useQuery({
    queryKey: [rootKey, "variant", ...context.key.slice(2), id ?? null],
    queryFn: () =>
      id
        ? services.catalog.variants.get(id, context.scope)
        : Promise.resolve(null),
    enabled: Boolean(id),
  });
}

export function useCategories(options: ListOptions = {}) {
  const context = useProductMasterContext();
  const params = listParams(options, context.scope);
  return useQuery({
    queryKey: queryKey("categories", context, options),
    queryFn: () => services.catalog.categories.list(params),
    placeholderData: (previous) => previous,
  });
}

export function useDivisions(options: ListOptions = {}) {
  const context = useProductMasterContext();
  const params = listParams(options, context.scope);
  return useQuery({
    queryKey: queryKey("divisions", context, options),
    queryFn: () => services.catalog.divisions.list(params),
    placeholderData: (previous) => previous,
  });
}

export function useCategory(id: string | null | undefined) {
  const context = useProductMasterContext();
  return useQuery({
    queryKey: [rootKey, "category", ...context.key.slice(2), id ?? null],
    queryFn: () =>
      id
        ? services.catalog.categories.get(id, context.scope)
        : Promise.resolve(null),
    enabled: Boolean(id),
  });
}

export function useBrands(options: ListOptions = {}) {
  const context = useProductMasterContext();
  const params = listParams(options, context.scope);
  return useQuery({
    queryKey: queryKey("brands", context, options),
    queryFn: () => services.catalog.brands.list(params),
    placeholderData: (previous) => previous,
  });
}

export function useBrand(id: string | null | undefined) {
  const context = useProductMasterContext();
  return useQuery({
    queryKey: [rootKey, "brand", ...context.key.slice(2), id ?? null],
    queryFn: () =>
      id
        ? services.catalog.brands.get(id, context.scope)
        : Promise.resolve(null),
    enabled: Boolean(id),
  });
}

export function useUnits(options: ListOptions = {}) {
  const context = useProductMasterContext();
  const params = listParams(options, context.scope);
  return useQuery({
    queryKey: queryKey("units", context, options),
    queryFn: () => services.catalog.units.list(params),
    placeholderData: (previous) => previous,
  });
}

export function useUnit(id: string | null | undefined) {
  const context = useProductMasterContext();
  return useQuery({
    queryKey: [rootKey, "unit", ...context.key.slice(2), id ?? null],
    queryFn: () =>
      id
        ? services.catalog.units.get(id, context.scope)
        : Promise.resolve(null),
    enabled: Boolean(id),
  });
}

export function useAttributes(options: ListOptions = {}) {
  const context = useProductMasterContext();
  const params = listParams(options, context.scope);
  return useQuery({
    queryKey: queryKey("attributes", context, options),
    queryFn: () => services.catalog.attributes.list(params),
    placeholderData: (previous) => previous,
  });
}

export function useAttribute(id: string | null | undefined) {
  const context = useProductMasterContext();
  return useQuery({
    queryKey: [rootKey, "attribute", ...context.key.slice(2), id ?? null],
    queryFn: () =>
      id
        ? services.catalog.attributes.get(id, context.scope)
        : Promise.resolve(null),
    enabled: Boolean(id),
  });
}

export function useTaxRates(options: ListOptions = {}) {
  const context = useProductMasterContext();
  const params = listParams(options, context.scope);
  return useQuery({
    queryKey: queryKey("tax-rates", context, options),
    queryFn: () => services.catalog.taxes.list(params),
    placeholderData: (previous) => previous,
  });
}

export function useTaxRate(id: string | null | undefined) {
  const context = useProductMasterContext();
  return useQuery({
    queryKey: [rootKey, "tax-rate", ...context.key.slice(2), id ?? null],
    queryFn: () =>
      id
        ? services.catalog.taxes.get(id, context.scope)
        : Promise.resolve(null),
    enabled: Boolean(id),
  });
}

export function useHsnCodes(options: ListOptions = {}) {
  const context = useProductMasterContext();
  const params = listParams(options, context.scope);
  return useQuery({
    queryKey: queryKey("hsn-codes", context, options),
    queryFn: () => services.catalog.hsnCodes.list(params),
    placeholderData: (previous) => previous,
  });
}

export const useHSNCodes = useHsnCodes;

export function useHsnCode(code: string | null | undefined) {
  const context = useProductMasterContext();
  return useQuery({
    queryKey: [rootKey, "hsn-code", ...context.key.slice(2), code ?? null],
    queryFn: () =>
      code
        ? services.catalog.hsnCodes.get(code, context.scope)
        : Promise.resolve(null),
    enabled: Boolean(code),
  });
}

export const useHSNCode = useHsnCode;

export function usePriceLists(options: ListOptions = {}) {
  const context = useProductMasterContext();
  const params = listParams(options, context.scope);
  return useQuery({
    queryKey: queryKey("price-lists", context, options),
    queryFn: () => services.catalog.priceLists.list(params),
    placeholderData: (previous) => previous,
  });
}

export function usePriceList(id: string | null | undefined) {
  const context = useProductMasterContext();
  return useQuery({
    queryKey: [rootKey, "price-list", ...context.key.slice(2), id ?? null],
    queryFn: () =>
      id
        ? services.catalog.priceLists.get(id, context.scope)
        : Promise.resolve(null),
    enabled: Boolean(id),
  });
}

export function usePriceEntries(options: ListOptions = {}) {
  const context = useProductMasterContext();
  const params = listParams(options, context.scope);
  return useQuery({
    queryKey: queryKey("price-entries", context, options),
    queryFn: () => services.catalog.prices.list(params),
    placeholderData: (previous) => previous,
  });
}

export function usePriceEntry(key: PriceEntryKey | null | undefined) {
  const context = useProductMasterContext();
  return useQuery({
    queryKey: [
      rootKey,
      "price-entry",
      ...context.key.slice(2),
      key?.variantId ?? null,
      key?.priceListId ?? null,
    ],
    queryFn: () =>
      key
        ? services.catalog.prices.get(key, context.scope)
        : Promise.resolve(null),
    enabled: Boolean(key?.variantId && key.priceListId),
  });
}

export function useActivityLogs(options: ListOptions = {}) {
  const context = useProductMasterContext();
  const params = listParams(options, context.scope);
  return useQuery({
    queryKey: queryKey("activity-logs", context, options),
    queryFn: () => services.catalog.activityLogs.list(params),
    placeholderData: (previous) => previous,
  });
}

export function useCreateProduct() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<Product, "id">) =>
      services.catalog.products.create(data, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export function useUpdateProduct() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      patch,
      etag,
    }: {
      id: string;
      patch: Partial<Product>;
      /** From `useProductVersion`; a stale value makes the save fail with 412. */
      etag?: string;
    }) =>
      services.catalog.products.update(
        id,
        patch,
        context.scope,
        etag ? { etag } : undefined,
      ),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export function useDeleteProduct() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      services.catalog.products.delete(id, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export function useCreateVariant() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<Variant, "id">) =>
      services.catalog.variants.create(data, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export function useUpdateVariant() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Variant> }) =>
      services.catalog.variants.update(id, patch, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export function useDeleteVariant() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      services.catalog.variants.delete(id, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export function useCreateCategory() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<Category, "id">) =>
      services.catalog.categories.create(data, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export function useUpdateCategory() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Category> }) =>
      services.catalog.categories.update(id, patch, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export function useUpdateDivision() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Division> }) =>
      services.catalog.divisions.update(id, patch, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export function useDeleteCategory() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      services.catalog.categories.delete(id, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export function useCreateBrand() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<Brand, "id">) =>
      services.catalog.brands.create(data, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export function useUpdateBrand() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Brand> }) =>
      services.catalog.brands.update(id, patch, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export function useDeleteBrand() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      services.catalog.brands.delete(id, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export function useCreateUnit() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<Unit, "id">) =>
      services.catalog.units.create(data, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export function useUpdateUnit() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Unit> }) =>
      services.catalog.units.update(id, patch, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export function useDeleteUnit() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      services.catalog.units.delete(id, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export function useCreateAttribute() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<AttributeDefinition, "id">) =>
      services.catalog.attributes.create(data, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export function useUpdateAttribute() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      patch,
    }: {
      id: string;
      patch: Partial<AttributeDefinition>;
    }) => services.catalog.attributes.update(id, patch, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export function useDeleteAttribute() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      services.catalog.attributes.delete(id, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export function useCreateTaxRate() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<TaxRate, "id">) =>
      services.catalog.taxes.create(data, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export function useUpdateTaxRate() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<TaxRate> }) =>
      services.catalog.taxes.update(id, patch, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export function useDeleteTaxRate() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      services.catalog.taxes.delete(id, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export function useCreateHsnCode() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<HSNCode, "code"> & { code?: string }) =>
      services.catalog.hsnCodes.create(data, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export const useCreateHSNCode = useCreateHsnCode;

export function useUpdateHsnCode() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ code, patch }: { code: string; patch: Partial<HSNCode> }) =>
      services.catalog.hsnCodes.update(code, patch, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export const useUpdateHSNCode = useUpdateHsnCode;

export function useDeleteHsnCode() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (code: string) =>
      services.catalog.hsnCodes.delete(code, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export const useDeleteHSNCode = useDeleteHsnCode;

export function useCreatePriceList() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<PriceList, "id">) =>
      services.catalog.priceLists.create(data, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export function useUpdatePriceList() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<PriceList> }) =>
      services.catalog.priceLists.update(id, patch, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export function useDeletePriceList() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      services.catalog.priceLists.delete(id, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export function useCreatePriceEntry() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: PriceEntry) =>
      services.catalog.prices.create(data, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export function useUpdatePriceEntry() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      key,
      patch,
    }: {
      key: PriceEntryKey;
      patch: Partial<PriceEntry>;
    }) => services.catalog.prices.update(key, patch, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export function useDeletePriceEntry() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (key: PriceEntryKey) =>
      services.catalog.prices.delete(key, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export function usePreviewBulkPriceAdjustment() {
  const context = useProductMasterContext();
  return useMutation({
    mutationFn: (request: BulkPriceAdjustmentRequest) =>
      services.catalog.prices.previewBulkAdjustment(request, context.scope),
  });
}

export function useConfirmBulkPriceAdjustment() {
  const context = useProductMasterContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (preview: BulkPriceAdjustmentPreview) =>
      services.catalog.prices.confirmBulkAdjustment(preview, context.scope),
    onSuccess: () => invalidateProductMaster(queryClient),
  });
}

export type {
  ActivityLog,
  AttributeDefinition,
  Brand,
  Category,
  HSNCode,
  PriceEntry,
  PriceList,
  Product,
  TaxRate,
  Unit,
  Variant,
};
