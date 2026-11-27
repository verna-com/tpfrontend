import type { Scope } from "../common/scope";
import {
  globalScopeAllowed,
  rowInScope,
  selectedBranchIsAllowed,
  selectedCompanyIsAllowed,
} from "../common/list";
import type { CatalogContext } from "./catalog-context";
import { str } from "./catalog-context";

/**
 * Scope, search and lookup functions ported 1:1 from the frontend mock
 * services (src/services/product-master/*), so list/get parity holds.
 */

type Row = Record<string, unknown>;

// ── product scope (query.ts productInScope) ─────────────────────────────────

export function productInScope(product: Row, scope: Scope): boolean {
  if (!selectedCompanyIsAllowed(scope) || !selectedBranchIsAllowed(scope))
    return false;
  if (scope.divisionId && product.divisionId !== scope.divisionId) return false;
  if (product.catalogScope === "company") {
    if (!product.ownerCompanyId) return false;
    if (scope.companyId && product.ownerCompanyId !== scope.companyId)
      return false;
    if (
      scope.allowedCompanyIds.length &&
      !scope.allowedCompanyIds.includes(str(product.ownerCompanyId))
    ) {
      return false;
    }
  }
  const available = product.availableBranchIds as string[] | undefined;
  if (available && available.length > 0) {
    if (scope.branchId && !available.includes(scope.branchId)) return false;
    if (
      scope.allowedBranchIds.length &&
      !available.some((id) => scope.allowedBranchIds.includes(id))
    ) {
      return false;
    }
  }
  return true;
}

export async function variantInScope(
  variant: Row,
  scope: Scope,
  ctx: CatalogContext,
): Promise<boolean> {
  const products = await ctx.products();
  const product = products.find((item) => item.id === variant.productId);
  return product ? productInScope(product, scope) : false;
}

// ── division entities (query.ts divisionEntityInScope) ──────────────────────

export function divisionEntityInScope(entity: Row, scope: Scope): boolean {
  if (!selectedCompanyIsAllowed(scope) || !selectedBranchIsAllowed(scope))
    return false;
  if (!scope.divisionId) return true;
  if ("divisionId" in entity) return entity.divisionId === scope.divisionId;
  const ids = entity.divisionIds as string[] | undefined;
  return (ids ?? []).includes(scope.divisionId);
}

export function divisionInScope(division: Row, scope: Scope): boolean {
  if (!selectedCompanyIsAllowed(scope) || !selectedBranchIsAllowed(scope))
    return false;
  if (scope.divisionId && scope.divisionId !== division.id) return false;
  if (!division.sharedAcrossGroup && division.companyId) {
    if (scope.companyId && division.companyId !== scope.companyId) return false;
    if (
      scope.allowedCompanyIds.length &&
      !scope.allowedCompanyIds.includes(str(division.companyId))
    ) {
      return false;
    }
  }
  const branchIds = division.branchIds as string[] | undefined;
  if (branchIds && branchIds.length > 0) {
    if (scope.branchId && !branchIds.includes(scope.branchId)) return false;
    if (
      scope.allowedBranchIds.length &&
      !branchIds.some((id) => scope.allowedBranchIds.includes(id))
    ) {
      return false;
    }
  }
  return true;
}

// ── search / lookup ports ───────────────────────────────────────────────────

async function productHasPrice(
  productId: string,
  ctx: CatalogContext,
  priceListId?: string,
): Promise<boolean> {
  const variants = await ctx.variants();
  const priceEntries = await ctx.priceEntries();
  const variantIds = variants
    .filter((variant) => variant.productId === productId)
    .map((variant) => str(variant.id));
  return priceEntries.some(
    (entry) =>
      variantIds.includes(str(entry.variantId)) &&
      (!priceListId || entry.priceListId === priceListId),
  );
}

export async function productLookup(
  product: Row,
  key: string,
  ctx: CatalogContext,
): Promise<unknown> {
  const variants = await ctx.variants();
  const priceEntries = await ctx.priceEntries();
  if (key === "missingPrice") return !(await productHasPrice(str(product.id), ctx));
  if (key === "missingPriceOrHSN")
    return !(await productHasPrice(str(product.id), ctx)) ||
      str(product.hsnCode).trim() === "";
  if (key === "missingData")
    return !(await productHasPrice(str(product.id), ctx)) ||
      str(product.hsnCode).trim() === "";
  if (key === "priceList" || key === "priceListId") {
    const variantIds = variants
      .filter((variant) => variant.productId === product.id)
      .map((variant) => str(variant.id));
    return priceEntries
      .filter((entry) => variantIds.includes(str(entry.variantId)))
      .map((entry) => entry.priceListId);
  }
  if (key === "missingHSN" || key === "missingHsn")
    return str(product.hsnCode).trim() === "";
  if (key === "tracking") {
    if (product.trackBatch) return "batch";
    if (product.trackSerial) return "serial";
    return "none";
  }
  if (key === "brand") {
    const brands = await ctx.brands();
    return brands.find((brand) => brand.id === product.brandId)?.name;
  }
  if (key === "category") {
    const categories = await ctx.categories();
    return categories.find((category) => category.id === product.categoryId)
      ?.name;
  }
  return product[key];
}

export async function productSearchText(
  product: Row,
  ctx: CatalogContext,
): Promise<string> {
  const brands = await ctx.brands();
  const categories = await ctx.categories();
  const variants = await ctx.variants();
  const brand = brands.find((item) => item.id === product.brandId)?.name ?? "";
  const category =
    categories.find((item) => item.id === product.categoryId)?.name ?? "";
  const variantText = variants
    .filter((variant) => variant.productId === product.id)
    .flatMap((variant) => [variant.sku, variant.barcode])
    .join(" ");
  return [
    product.name,
    product.description,
    product.hsnCode,
    ((product.tags as string[] | undefined) ?? []).join(" "),
    brand,
    category,
    variantText,
  ].join(" ");
}

export async function variantSearchText(
  variant: Row,
  ctx: CatalogContext,
): Promise<string> {
  const products = await ctx.products();
  const product = products.find((item) => item.id === variant.productId);
  return [
    variant.sku,
    variant.barcode,
    product?.name ?? "",
    product?.hsnCode ?? "",
  ].join(" ");
}

export async function variantLookup(
  variant: Row,
  key: string,
  ctx: CatalogContext,
): Promise<unknown> {
  if (key === "productName") {
    const products = await ctx.products();
    return products.find((item) => item.id === variant.productId)?.name;
  }
  return variant[key];
}

export function categoryLookup(category: Row, key: string): unknown {
  return category[key] ?? (key === "division" ? category.divisionId : undefined);
}

export function brandLookup(brand: Row, key: string): unknown {
  return brand[key] ?? (key === "divisionId" ? brand.divisionIds : undefined);
}

export function divisionLookup(division: Row, key: string): unknown {
  return key === "status" ? (division.status ?? "active") : division[key];
}

export async function priceEntryInScope(
  entry: Row,
  scope: Scope,
  ctx: CatalogContext,
): Promise<boolean> {
  const variants = await ctx.variants();
  const variant = variants.find((item) => item.id === entry.variantId);
  return variant ? variantInScope(variant, scope, ctx) : false;
}

export async function priceEntryLookup(
  entry: Row,
  key: string,
  ctx: CatalogContext,
): Promise<unknown> {
  if (key === "productId" || key === "productName" || key === "sku") {
    const variants = await ctx.variants();
    const products = await ctx.products();
    const variant = variants.find((item) => item.id === entry.variantId);
    const product = variant
      ? products.find((item) => item.id === variant.productId)
      : undefined;
    if (key === "productId") return product?.id;
    if (key === "productName") return product?.name;
    return variant?.sku;
  }
  return entry[key];
}

export async function priceEntrySearchText(
  entry: Row,
  ctx: CatalogContext,
): Promise<string> {
  const variants = await ctx.variants();
  const products = await ctx.products();
  const priceLists = await ctx.priceLists();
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

export async function activityInScope(
  log: Row,
  scope: Scope,
  ctx: CatalogContext,
): Promise<boolean> {
  const products = await ctx.products();
  const product = products.find((item) => item.id === log.productId);
  return product ? productInScope(product, scope) : false;
}

// ── generic simple-list scope (mock-list.ts rowInScope) ─────────────────────

export function simpleScope(row: Row, scope: Scope): boolean {
  return rowInScope(row, scope);
}

export function globalScope(row: Row, scope: Scope): boolean {
  return globalScopeAllowed(scope);
}
