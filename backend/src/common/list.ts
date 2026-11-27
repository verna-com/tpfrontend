import { BadRequestException } from "@nestjs/common";
import type { Request } from "express";
import type { Scope } from "./scope";

/**
 * List semantics ported 1:1 from the frontend mock (src/services/mock-list.ts
 * and src/services/product-master/query.ts) so the backend answers exactly
 * what the in-memory adapter answers.
 */

export interface ListQueryParsed {
  page: number;
  pageSize: number;
  search?: string;
  sort?: { id: string; desc: boolean };
  filters?: Record<string, unknown>;
  locationId?: string;
}

export function parseListQuery(request: Request): ListQueryParsed {
  const query = request.query as Record<string, unknown>;
  const page = Math.max(1, Number(query.page ?? 1) || 1);
  const pageSize = Math.max(1, Number(query.pageSize ?? 50) || 50);
  const search =
    typeof query.search === "string" && query.search ? query.search : undefined;
  let sort: ListQueryParsed["sort"];
  if (typeof query.sort === "string" && query.sort) {
    const desc = query.sort.startsWith("-");
    sort = { id: desc ? query.sort.slice(1) : query.sort, desc };
  }
  let filters: ListQueryParsed["filters"];
  if (typeof query.filter === "string" && query.filter) {
    try {
      filters = JSON.parse(query.filter) as Record<string, unknown>;
    } catch {
      throw new BadRequestException("Invalid filter JSON");
    }
  }
  const locationId =
    typeof query.locationId === "string" ? query.locationId : undefined;
  return { page, pageSize, search, sort, filters, locationId };
}

export interface ListResult<T> {
  rows: T[];
  page: number;
  pageSize: number;
  total: number;
}

function fieldValue(row: object, id: string): unknown {
  if (id in row) return (row as Record<string, unknown>)[id];
  return id
    .split(/[._]/)
    .reduce<unknown>(
      (value, key) =>
        value && typeof value === "object"
          ? (value as Record<string, unknown>)[key]
          : undefined,
      row,
    );
}

function compare(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === undefined || a === null) return 1;
  if (b === undefined || b === null) return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b), "en", { numeric: true });
}

/** mock-list.ts pageOf: JSON substring search, exact status filter, sort, page. */
export function pageOf<T extends object>(
  rows: T[],
  params: ListQueryParsed,
): ListResult<T> {
  const query = params.search?.trim().toLowerCase();
  const status = params.filters?.status;
  const filtered = rows.filter(
    (row) =>
      (!query || JSON.stringify(row).toLowerCase().includes(query)) &&
      (!status || (row as { status?: unknown }).status === status),
  );
  const sort = params.sort;
  if (sort) {
    const direction = sort.desc ? -1 : 1;
    filtered.sort(
      (a, b) =>
        direction * compare(fieldValue(a, sort.id), fieldValue(b, sort.id)),
    );
  }
  const page = Math.max(1, params.page);
  const pageSize = Math.max(1, params.pageSize);
  const start = (page - 1) * pageSize;
  return {
    rows: filtered.slice(start, start + pageSize),
    page,
    pageSize,
    total: filtered.length,
  };
}

/** mock-list.ts rowInScope. */
export function rowInScope(
  row: object,
  params: Pick<ListQueryParsed, never> & Partial<Scope>,
): boolean {
  const { companyId, branchId, divisionId } = row as {
    companyId?: string;
    branchId?: string;
    divisionId?: string;
  };
  if (companyId !== undefined) {
    if (params.companyId && companyId !== params.companyId) return false;
    if (
      params.allowedCompanyIds &&
      !params.allowedCompanyIds.includes(companyId)
    )
      return false;
  }
  if (branchId !== undefined) {
    if (params.branchId && branchId !== params.branchId) return false;
    if (
      params.allowedBranchIds &&
      !params.allowedBranchIds.includes(branchId)
    )
      return false;
  }
  if (
    divisionId !== undefined &&
    params.divisionId &&
    divisionId !== params.divisionId
  )
    return false;
  return true;
}

/** Scope first, then pageOf — shared by the simple list services. */
export function scopedPage<T extends object>(
  rows: T[],
  params: ListQueryParsed & Partial<Scope>,
): ListResult<T> {
  return pageOf(
    rows.filter((row) => rowInScope(row, params)),
    params,
  );
}

// ── product-master/query.ts ports ───────────────────────────────────────────

function normalize(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

type FilterValue = string | number | boolean | undefined;

function valuesEqual(actual: unknown, expected: FilterValue): boolean {
  if (expected === undefined) return true;
  if (Array.isArray(actual)) {
    return actual.some((item) => valuesEqual(item, expected));
  }
  if (typeof actual === "boolean") {
    return typeof expected === "boolean"
      ? actual === expected
      : actual === (normalize(expected) === "true" || normalize(expected) === "1");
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
  filters: Record<string, unknown> | undefined,
  lookup: (key: string) => unknown,
): boolean {
  if (!filters) return true;
  return Object.entries(filters).every(([key, expected]) => {
    if (expected === undefined) return true;
    return valuesEqual(lookup(key), expected as FilterValue);
  });
}

type SortValue = string | number | boolean | null | undefined;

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

/** product-master/query.ts listResult. */
export function listResult<T>(
  items: T[],
  params: ListQueryParsed,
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
    rows: rows.slice(offset, offset + pageSize),
    page,
    pageSize,
    total: rows.length,
  };
}

// ── product-master scope helpers (query.ts) ─────────────────────────────────

export function selectedCompanyIsAllowed(scope: Partial<Scope>): boolean {
  if (scope.allowedCompanyIds && scope.allowedCompanyIds.length === 0)
    return false;
  if (
    scope.companyId &&
    scope.allowedCompanyIds &&
    scope.allowedCompanyIds.length &&
    !scope.allowedCompanyIds.includes(scope.companyId)
  ) {
    return false;
  }
  return true;
}

export function selectedBranchIsAllowed(scope: Partial<Scope>): boolean {
  if (scope.allowedBranchIds && scope.allowedBranchIds.length === 0)
    return false;
  if (
    scope.branchId &&
    scope.allowedBranchIds &&
    scope.allowedBranchIds.length &&
    !scope.allowedBranchIds.includes(scope.branchId)
  ) {
    return false;
  }
  return true;
}

export function globalScopeAllowed(scope: Partial<Scope>): boolean {
  return selectedCompanyIsAllowed(scope) && selectedBranchIsAllowed(scope);
}
