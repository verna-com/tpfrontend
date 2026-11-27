import type { ColumnDef, DeepKeys } from "@tanstack/react-table";
import { messages } from "@/lib/messages";
import { StatusBadge } from "@/components/shared/status-badge";
import { statusFor } from "@/features/masters/master-schemas";
import type { CatalogStatus } from "@/types/product-master";

type Key<T> = Extract<DeepKeys<T>, string>;

/** A yes/no flag, shown as Active or Inactive. */
export function flagColumn<T>(key: Key<T>, header: string): ColumnDef<T> {
  return {
    accessorKey: key,
    header,
    cell: ({ getValue }) =>
      getValue() ? messages.status.active : messages.status.inactive,
  };
}

/** A catalog status, or an active flag, as a status badge. */
export function statusColumn<T>(key: Key<T>, header: string): ColumnDef<T> {
  return {
    accessorKey: key,
    header,
    cell: ({ getValue }) => (
      <StatusBadge status={statusFor(getValue() as CatalogStatus | boolean)} />
    ),
  };
}
