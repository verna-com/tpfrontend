"use client";

import { useMemo, useState, type ReactNode } from "react";
import type { ColumnDef, SortingState } from "@tanstack/react-table";
import { DataTable } from "@/components/shared/data-table";
import { renderCellValue } from "@/components/shared/cell-value";
import { PageHeader } from "@/components/shared/page-header";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import type { ListOptions } from "@/hooks/use-query-scope";
import { formatINR } from "@/lib/formatters";
import { icons } from "@/lib/icons";
import { messages } from "@/lib/messages";
import { useEffectiveDemoUser } from "@/hooks/use-org-context";
import { hasPermission } from "@/lib/permissions";
import type { ListResult, Permission } from "@/types/domain";
import {
  Card,
  CardContent,
  Skeleton,
  Button,
} from "@/components/ui/primitives";

/** The parts of a TanStack query a screen reads. */
export interface QueryState<T = unknown> {
  data?: T;
  isLoading: boolean;
  isError: boolean;
  refetch: () => unknown;
}

/** The page's primary "create" button. */
export function AddButton({
  label,
  onClick,
}: {
  label: string;
  onClick?: () => void;
}) {
  return (
    <Button onClick={onClick}>
      <icons.Plus className="size-4" aria-hidden="true" />
      {label}
    </Button>
  );
}

export interface PrimaryAction {
  label: string;
  permission: Permission;
  onClick?: () => void;
}

export function ModuleScreen({
  title,
  description,
  query,
  loading = query?.isLoading,
  error = query?.isError,
  onRetry = query ? () => void query.refetch() : undefined,
  action,
  actions,
  children,
  small,
}: {
  title: string;
  description?: string;
  query?: QueryState;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  action?: PrimaryAction;
  actions?: ReactNode;
  children: ReactNode;
  /** Show the screen as a compact content panel rather than a full page. */
  small?: boolean;
}) {
  const { user } = useEffectiveDemoUser();
  const showAction = action && hasPermission(user, action.permission);
  if (small) {
    return (
      <Card className="w-full max-w-2xl">
        <CardContent className="p-5">
          <div className="space-y-4">
            <PageHeader
              title={title}
              description={description}
              actions={
                showAction || actions ? (
                  <>
                    {actions}
                    {showAction ? (
                      <AddButton
                        label={action.label}
                        onClick={action.onClick}
                      />
                    ) : null}
                  </>
                ) : null
              }
              small
            />
            {error ? (
              <Card role="alert">
                <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5 text-sm">
                  <span className="min-w-0">{messages.errors.loadView}</span>
                  {onRetry ? (
                    <Button variant="outline" size="sm" onClick={onRetry}>
                      {messages.errors.retry}
                    </Button>
                  ) : null}
                </CardContent>
              </Card>
            ) : loading ? (
              <Skeleton className="h-56 w-full" />
            ) : (
              children
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        actions={
          showAction || actions ? (
            <>
              {actions}
              {showAction ? (
                <AddButton label={action.label} onClick={action.onClick} />
              ) : null}
            </>
          ) : null
        }
      />
      {error ? (
        <Card role="alert">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5 text-sm">
            <span className="min-w-0">{messages.errors.loadView}</span>
            {onRetry ? (
              <Button variant="outline" size="sm" onClick={onRetry}>
                {messages.errors.retry}
              </Button>
            ) : null}
          </CardContent>
        </Card>
      ) : loading ? (
        <Card>
          <CardContent className="p-6">
            <Skeleton className="h-56 w-full" />
          </CardContent>
        </Card>
      ) : (
        children
      )}
    </div>
  );
}

/**
 * Paging, search and sort for a list the server pages: one page is fetched
 * at a time, so a list of any size stays fast.
 */
export function useServerTable(initialPageSize = 25) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [search, setSearch] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const settledSearch = useDebouncedValue(search.trim());
  const sort = sorting[0];
  const options: ListOptions = {
    page,
    pageSize,
    ...(settledSearch ? { search: settledSearch } : {}),
    ...(sort ? { sort: { id: sort.id, desc: sort.desc } } : {}),
  };
  return {
    options,
    tableProps: {
      manualPagination: true,
      manualSorting: true,
      manualFiltering: true,
      page,
      pageSize,
      onPageChange: (next: number, size: number) => {
        setPage(size === pageSize ? next : 1);
        setPageSize(size);
      },
      globalFilter: search,
      onGlobalFilterChange: (value: string) => {
        setSearch(value);
        setPage(1);
      },
      sorting,
      onSortingChange: (value: SortingState) => {
        setSorting(value);
        setPage(1);
      },
    },
  };
}
export type ServerTable = ReturnType<typeof useServerTable>;

export interface ListScreenProps<T> {
  title: string;
  description?: string;
  action?: PrimaryAction;
  actions?: ReactNode;
  query: QueryState<ListResult<T>>;
  table: ServerTable;
  columns: ColumnDef<T>[];
  /** Shown above the table, e.g. stat cards. */
  children?: ReactNode;
}

/** A page header and a server-paged table: the standard list page. */
export function ListScreen<T>({
  query,
  table,
  columns,
  children,
  ...header
}: ListScreenProps<T>) {
  const { user } = useEffectiveDemoUser();
  const shown = useMemo(
    () =>
      columns.filter(
        (column) =>
          !column.meta?.permission ||
          hasPermission(user, column.meta.permission),
      ),
    [columns, user],
  );
  return (
    <ModuleScreen
      {...header}
      error={query.isError}
      onRetry={() => void query.refetch()}
    >
      {children}
      <DataTable
        columns={shown}
        data={query.data?.rows ?? []}
        total={query.data?.total ?? 0}
        isLoading={query.isLoading}
        {...table.tableProps}
      />
    </ModuleScreen>
  );
}

/**
 * A list page component from its spec, for lists that need nothing more than
 * a header, a primary action and their columns.
 */
export function listPage<T>({
  useRows,
  ...spec
}: Omit<ListScreenProps<T>, "query" | "table" | "children"> & {
  useRows: (options: ListOptions) => QueryState<ListResult<T>>;
}) {
  return function ListPage() {
    const table = useServerTable();
    return (
      <ListScreen {...spec} query={useRows(table.options)} table={table} />
    );
  };
}

export type ResourceColumn = {
  key: string;
  label: string;
  render?: (value: unknown, row: Record<string, unknown>) => ReactNode;
};
export function ResourceTable({
  rows,
  columns,
  moneyKeys = [],
  loading,
  total,
  emptyTitle = "No records found",
  emptyDescription = "Try changing your filters.",
}: {
  rows: Record<string, unknown>[];
  columns?: ResourceColumn[];
  /** Keys holding paise amounts: shown as currency, sorted as numbers. */
  moneyKeys?: string[];
  loading?: boolean;
  total?: number;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const resolvedColumns: ResourceColumn[] = (
    columns ??
    Object.keys(rows[0] ?? {}).map((key): ResourceColumn => ({
      key,
      label: key,
    }))
  ).map((column) =>
    moneyKeys.includes(column.key) && !column.render
      ? { ...column, render: (value: unknown) => formatINR(Number(value ?? 0)) }
      : column,
  );
  const defs: ColumnDef<Record<string, unknown>, unknown>[] =
    resolvedColumns.map((column) => ({
      accessorKey: column.key,
      header: column.label,
      ...(moneyKeys.includes(column.key) ? { meta: { money: true } } : {}),
      cell: ({ row }) =>
        column.render
          ? column.render(row.original[column.key], row.original)
          : renderCellValue(column.key, row.original[column.key]),
    }));
  return (
    <DataTable
      columns={defs}
      data={rows}
      total={total ?? rows.length}
      isLoading={loading}
      manualPagination={false}
      initialPageSize={50}
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
    />
  );
}
