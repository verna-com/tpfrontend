import type { Division, ListParams, ListResult } from "@/types/domain";
import type {
  AttributeDefinition,
  Brand,
  Category,
  Product,
} from "@/types/product-master";
import type { ServiceScope } from "@/services/contracts";
import { clone } from "@/services/product-master/store";

type FilterValue = string | number | boolean | undefined;
type Readable = Record<string, unknown>;
type SortValue = string | number | boolean | null | undefined;

type DivisionEntity = Category | Brand | AttributeDefinition;

function normalize(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

export function asReadable(value: unknown): Readable {
  return value as Readable;
}

function valuesEqual(actual: unknown, expected: FilterValue): boolean {
  if (expected === undefined) return true;
  if (Array.isArray(actual)) {
    return actual.some((item) => valuesEqual(item, expected));
  }
  if (typeof actual === "boolean") {
    return typeof expected === "boolean"
      ? actual === expected
      : actual ===
          (normalize(expected) === "true" || normalize(expected) === "1");
  }
  if (typeof actual === "number") {
    const expectedNumber =
      typeof expected === "number" ? expected : Number(expected);
    return Number.isFinite(expectedNumber) && actual === expectedNumber;
  }
  if (typeof actual === "string") {
    const candidates = actual === "" ? [""] : String(expected).split(",");
    return candidates.some(
      (candidate) => normalize(actual) === normalize(candidate),
    );
  }
  return normalize(actual) === normalize(expected);
}

function matchesGenericFilters<T>(
  item: T,
  filters: ListParams["filters"],
  lookup: (key: string) => unknown,
): boolean {
  if (!filters) return true;
  return Object.entries(filters).every(([key, expected]) => {
    if (expected === undefined) return true;
    return valuesEqual(lookup(key), expected);
  });
}

function sortValue<T>(
  item: T,
  id: string,
  lookup: (key: string) => unknown,
): SortValue {
  const value = lookup(id);
  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean" ||
    value === null ||
    value === undefined
  ) {
    return value;
  }
  return String(value);
}

function compareValues(first: SortValue, second: SortValue): number {
  if (typeof first === "number" && typeof second === "number")
    return first - second;
  return normalize(first).localeCompare(normalize(second));
}

export function listResult<T>(
  items: T[],
  params: ListParams,
  searchable: (item: T) => string,
  lookup: (item: T, key: string) => unknown,
): ListResult<T> {
  const query = params.search?.trim().toLowerCase();
  let rows = query
    ? items.filter((item) => searchable(item).toLowerCase().includes(query))
    : items;
  rows = rows.filter((item) =>
    matchesGenericFilters(item, params.filters, (key) => lookup(item, key)),
  );
  if (params.sort) {
    const { id, desc } = params.sort;
    rows = [...rows].sort((first, second) => {
      const comparison = compareValues(
        sortValue(first, id, (key) => lookup(first, key)),
        sortValue(second, id, (key) => lookup(second, key)),
      );
      return desc ? -comparison : comparison;
    });
  }
  const page = Math.max(1, params.page);
  const pageSize = Math.max(1, params.pageSize);
  const offset = (page - 1) * pageSize;
  return {
    rows: rows.slice(offset, offset + pageSize).map(clone),
    page,
    pageSize,
    total: rows.length,
  };
}

function selectedCompanyIsAllowed(scope: ServiceScope): boolean {
  if (scope.allowedCompanyIds && scope.allowedCompanyIds.length === 0)
    return false;
  if (
    scope.companyId &&
    scope.allowedCompanyIds &&
    !scope.allowedCompanyIds.includes(scope.companyId)
  ) {
    return false;
  }
  return true;
}

function selectedBranchIsAllowed(scope: ServiceScope): boolean {
  if (scope.allowedBranchIds && scope.allowedBranchIds.length === 0)
    return false;
  if (
    scope.branchId &&
    scope.allowedBranchIds &&
    !scope.allowedBranchIds.includes(scope.branchId)
  ) {
    return false;
  }
  return true;
}

export function globalScopeAllowed(scope: ServiceScope): boolean {
  return selectedCompanyIsAllowed(scope) && selectedBranchIsAllowed(scope);
}

export function productInScope(product: Product, scope: ServiceScope): boolean {
  if (!selectedCompanyIsAllowed(scope) || !selectedBranchIsAllowed(scope))
    return false;
  if (scope.divisionId && product.divisionId !== scope.divisionId) return false;
  if (product.catalogScope === "company") {
    if (!product.ownerCompanyId) return false;
    if (scope.companyId && product.ownerCompanyId !== scope.companyId)
      return false;
    if (
      scope.allowedCompanyIds &&
      !scope.allowedCompanyIds.includes(product.ownerCompanyId)
    ) {
      return false;
    }
  }
  if (product.availableBranchIds.length > 0) {
    if (
      scope.branchId &&
      !product.availableBranchIds.includes(scope.branchId)
    ) {
      return false;
    }
    if (
      scope.allowedBranchIds &&
      !product.availableBranchIds.some((id) =>
        scope.allowedBranchIds?.includes(id),
      )
    ) {
      return false;
    }
  }
  return true;
}

export function divisionEntityInScope(
  entity: DivisionEntity,
  scope: ServiceScope,
): boolean {
  if (!selectedCompanyIsAllowed(scope) || !selectedBranchIsAllowed(scope))
    return false;
  if (!scope.divisionId) return true;
  if ("divisionId" in entity) return entity.divisionId === scope.divisionId;
  return entity.divisionIds.includes(scope.divisionId);
}

export function divisionInScope(
  division: Division,
  scope: ServiceScope,
): boolean {
  if (!selectedCompanyIsAllowed(scope) || !selectedBranchIsAllowed(scope))
    return false;
  if (scope.divisionId && scope.divisionId !== division.id) return false;
  if (!division.sharedAcrossGroup && division.companyId) {
    if (scope.companyId && division.companyId !== scope.companyId) return false;
    if (
      scope.allowedCompanyIds &&
      !scope.allowedCompanyIds.includes(division.companyId)
    ) {
      return false;
    }
  }
  if (division.branchIds.length > 0) {
    if (scope.branchId && !division.branchIds.includes(scope.branchId))
      return false;
    if (
      scope.allowedBranchIds &&
      !division.branchIds.some((id) => scope.allowedBranchIds?.includes(id))
    ) {
      return false;
    }
  }
  return true;
}
