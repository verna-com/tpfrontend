/** Sum of `value` over `rows`, e.g. paise totals. */
export function sumBy<T>(
  rows: readonly T[],
  value: (row: T) => number,
): number {
  return rows.reduce((sum, row) => sum + value(row), 0);
}

/** How many rows match. */
export function countWhere<T>(
  rows: readonly T[],
  test: (row: T) => boolean,
): number {
  return rows.reduce((count, row) => count + (test(row) ? 1 : 0), 0);
}

/** id → name, for showing names where rows only carry ids. */
export function namesById(
  rows: readonly { id: string; name: string }[] = [],
): Map<string, string> {
  return new Map(rows.map((row) => [row.id, row.name]));
}
