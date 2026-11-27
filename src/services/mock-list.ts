import type { ListParams, ListResult } from "@/types/domain";

export type MockListParams = Partial<ListParams>;

const clone = <T>(value: T): T => structuredClone(value);

/**
 * Rows outside the selected or permitted company and branch never leave the
 * mock server, as a real server would enforce from the session.
 */
export function rowInScope(row: object, params: MockListParams): boolean {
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
    if (params.allowedBranchIds && !params.allowedBranchIds.includes(branchId))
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

/** A field by key, or by path: "totals.grandTotal", or "totals_grandTotal" as table column ids spell it. */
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

/** Search, status filter, sort and pagination, as a list endpoint would apply them. */
export function pageOf<T extends object>(
  rows: T[],
  params: MockListParams,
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
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.max(1, params.pageSize ?? 50);
  const start = (page - 1) * pageSize;
  return {
    rows: clone(filtered.slice(start, start + pageSize)),
    page,
    pageSize,
    total: filtered.length,
  };
}

/** Scope first, then {@link pageOf}: shared by the simple list services. */
export function scopedPage<T extends object>(
  rows: T[],
  params: MockListParams,
): ListResult<T> {
  return pageOf(
    rows.filter((row) => rowInScope(row, params)),
    params,
  );
}
