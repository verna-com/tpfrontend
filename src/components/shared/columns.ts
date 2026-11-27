import type { ColumnDef, DeepKeys } from "@tanstack/react-table";
import type { Permission } from "@/types/domain";

type Key<T> = Extract<DeepKeys<T>, string>;

/** `[key, header]` for a plain column, or a full definition when it needs more. */
export type ColumnSpec<T> =
  readonly [key: Key<T>, header: string] | ColumnDef<T>;

const isPair = <T>(
  spec: ColumnSpec<T>,
): spec is readonly [key: Key<T>, header: string] => Array.isArray(spec);

/**
 * Table columns from short specs. Plain columns get the table's default cell:
 * statuses as pills, dates and numbers formatted, empty values as a dash.
 */
export function columns<T>(...specs: ColumnSpec<T>[]): ColumnDef<T>[] {
  return specs.map((spec) =>
    isPair(spec) ? { accessorKey: spec[0], header: spec[1] } : spec,
  );
}

/** A paise amount: shown and exported as rupees, sorted as a number. */
export function moneyColumn<T>(
  key: Key<T>,
  header: string,
  /** Hides the column from users without it, e.g. cost columns. */
  permission?: Permission,
): ColumnDef<T> {
  return {
    accessorKey: key,
    header,
    meta: { money: true, ...(permission ? { permission } : {}) },
  };
}

/** An amount derived from the row, e.g. a sum of its lines. A server cannot sort by it. */
export function computedMoneyColumn<T>(
  id: string,
  header: string,
  amount: (row: T) => number,
  permission?: Permission,
): ColumnDef<T> {
  return {
    id,
    header,
    accessorFn: amount,
    enableSorting: false,
    meta: { money: true, ...(permission ? { permission } : {}) },
  };
}
