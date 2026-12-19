"use client";

import {
  useDeferredValue,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnFiltersState,
  type PaginationState,
  type RowData,
  type RowSelectionState,
  type SortingState,
  type Table,
  type Updater,
  type VisibilityState,
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import { renderCellValue } from "@/components/shared/cell-value";
import { downloadCsv, type CsvValue } from "@/lib/csv";
import { formatINR } from "@/lib/formatters";
import { toRupees } from "@/lib/money";
import {
  Button,
  Checkbox,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Skeleton,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/primitives";
import { EmptyState } from "@/components/shared/empty-state";
import { icons } from "@/lib/icons";
import { messages } from "@/lib/messages";
import { useAppStore } from "@/store/use-app-store";
import type { Permission } from "@/types/domain";

export interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  getRowId?: (originalRow: TData, index: number) => string;
  page?: number;
  pageSize?: number;
  total?: number;
  onPageChange?: (page: number, pageSize: number) => void;
  manualPagination?: boolean;
  isLoading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  savedViewsSlot?: ReactNode;
  bulkActionSlot?: (selectedRows: TData[]) => ReactNode;
  onExport?: (rows: TData[]) => void;
  initialPageSize?: number;
  density?: "comfortable" | "compact";
  globalFilter?: string;
  onGlobalFilterChange?: (value: string) => void;
  sorting?: SortingState;
  onSortingChange?: (value: SortingState) => void;
  columnFilters?: ColumnFiltersState;
  onColumnFiltersChange?: (value: ColumnFiltersState) => void;
  manualSorting?: boolean;
  manualFiltering?: boolean;
  searchInputRef?: RefObject<HTMLInputElement | null>;
  searchPlaceholder?: string;
  searchAriaLabel?: string;
  /** Per-row classes, e.g. the attendance 8-hour green/red rule. */
  rowClassName?: (row: TData) => string;
  /** Pages with more rows than this render only the rows in view. */
  virtualizeAfter?: number;
}

const pageSizes = [10, 25, 50, 100, 250];
const rowHeight = { comfortable: 45, compact: 37 } as const;

/** Rows carry an `id` almost everywhere; it keeps selection stable across pages. */
const defaultRowId = (row: unknown, index: number) => {
  const id = (row as { id?: unknown }).id;
  return typeof id === "string" || typeof id === "number"
    ? String(id)
    : String(index);
};

declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    /** The value is paise: CSV gets rupees. */
    money?: boolean;
    /** false keeps the column out of CSV, e.g. when the cell hides it for this role. */
    exportable?: boolean;
    /** List screens drop the column for users without this permission. */
    permission?: Permission;
  }
}

function exportTableCsv<TData>(table: Table<TData>) {
  const columns = table
    .getVisibleLeafColumns()
    .filter(
      (column) =>
        column.id !== "select" &&
        column.accessorFn &&
        column.columnDef.meta?.exportable !== false,
    );
  const headings = columns.map((column) =>
    typeof column.columnDef.header === "string"
      ? column.columnDef.header
      : column.id,
  );
  const values = table.getFilteredRowModel().rows.map((row) =>
    columns.map((column) => {
      const value = row.getValue(column.id);
      if (column.columnDef.meta?.money && typeof value === "number")
        return toRupees(value);
      return typeof value === "object" && value !== null
        ? JSON.stringify(value)
        : (value as CsvValue);
    }),
  );
  downloadCsv("tpgroup-export.csv", [headings, ...values]);
}

export function DataTable<TData, TValue>({
  columns,
  data,
  getRowId = defaultRowId,
  page,
  pageSize,
  total,
  onPageChange,
  manualPagination = false,
  isLoading = false,
  emptyTitle = messages.common.noRecords,
  emptyDescription = messages.common.tryFilters,
  savedViewsSlot,
  bulkActionSlot,
  onExport,
  initialPageSize = 10,
  density,
  globalFilter: controlledGlobalFilter,
  onGlobalFilterChange,
  sorting: controlledSorting,
  onSortingChange,
  columnFilters: controlledColumnFilters,
  onColumnFiltersChange,
  manualSorting = false,
  manualFiltering = false,
  searchInputRef,
  searchPlaceholder = messages.table.searchPlaceholder,
  searchAriaLabel = messages.table.searchAria,
  rowClassName,
  virtualizeAfter = 60,
}: DataTableProps<TData, TValue>) {
  const storedDensity = useAppStore((state) => state.density);
  const activeDensity = density ?? storedDensity;
  const [internalSorting, setInternalSorting] = useState<SortingState>([]);
  const [internalColumnFilters, setInternalColumnFilters] =
    useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [internalGlobalFilter, setInternalGlobalFilter] = useState("");
  const sorting = controlledSorting ?? internalSorting;
  const columnFilters = controlledColumnFilters ?? internalColumnFilters;
  const searchInput = controlledGlobalFilter ?? internalGlobalFilter;
  // Filtering runs at a lower priority so typing in the box stays smooth.
  const deferredSearchInput = useDeferredValue(searchInput);
  const globalFilter = controlledGlobalFilter ?? deferredSearchInput;
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [localPagination, setLocalPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: initialPageSize,
  });
  const pagination: PaginationState = {
    pageIndex:
      page === undefined ? localPagination.pageIndex : Math.max(0, page - 1),
    pageSize: pageSize ?? localPagination.pageSize,
  };
  const tableColumns = useMemo<ColumnDef<TData, TValue>[]>(
    () => [
      {
        id: "select",
        header: ({ table }) => (
          <Checkbox
            aria-label={messages.table.selectAll}
            checked={table.getIsAllPageRowsSelected()}
            onCheckedChange={(value) =>
              table.toggleAllPageRowsSelected(Boolean(value))
            }
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            aria-label={`${messages.table.selectRow} ${row.id}`}
            checked={row.getIsSelected()}
            onCheckedChange={(value) => row.toggleSelected(Boolean(value))}
          />
        ),
        enableSorting: false,
        enableHiding: false,
        size: 42,
      },
      ...columns,
    ],
    [columns],
  );
  const updatePagination = (updater: Updater<PaginationState>) => {
    const next = typeof updater === "function" ? updater(pagination) : updater;
    setLocalPagination(next);
    onPageChange?.(next.pageIndex + 1, next.pageSize);
  };
  const updateSorting = (updater: Updater<SortingState>) => {
    const next = typeof updater === "function" ? updater(sorting) : updater;
    setInternalSorting(next);
    onSortingChange?.(next);
  };
  const updateColumnFilters = (updater: Updater<ColumnFiltersState>) => {
    const next =
      typeof updater === "function" ? updater(columnFilters) : updater;
    setInternalColumnFilters(next);
    onColumnFiltersChange?.(next);
  };
  const updateGlobalFilter = (updater: Updater<string>) => {
    const next =
      typeof updater === "function" ? updater(globalFilter) : updater;
    setInternalGlobalFilter(next);
    onGlobalFilterChange?.(next);
  };
  // TanStack Table returns imperative table APIs; React Compiler correctly skips memoization here.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns: tableColumns,
    defaultColumn: {
      cell: ({ column, getValue }) => {
        const value = getValue();
        return column.columnDef.meta?.money && typeof value === "number"
          ? formatINR(value)
          : renderCellValue(column.id, value);
      },
    },
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
      globalFilter,
      pagination,
    },
    onSortingChange: updateSorting,
    onColumnFiltersChange: updateColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    onGlobalFilterChange: updateGlobalFilter,
    onPaginationChange: updatePagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getRowId,
    manualPagination,
    manualSorting,
    manualFiltering,
    pageCount: manualPagination
      ? Math.ceil((total ?? data.length) / pagination.pageSize)
      : undefined,
    enableRowSelection: true,
  });
  const selectedRows = table
    .getSelectedRowModel()
    .rows.map((row) => row.original);
  const filterableColumns = table
    .getAllLeafColumns()
    .filter((column) => column.id !== "select" && column.getCanFilter());
  const visibleRows = table
    .getFilteredRowModel()
    .rows.map((row) => row.original);
  const rows = table.getRowModel().rows;
  const virtual = !isLoading && rows.length > virtualizeAfter;
  const scrollRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: virtual ? rows.length : 0,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => rowHeight[activeDensity],
    overscan: 10,
    initialRect: { width: 0, height: 640 },
  });
  const items = virtual ? virtualizer.getVirtualItems() : [];
  const shownRows = virtual
    ? items.map((item) => ({ row: rows[item.index]!, index: item.index }))
    : rows.map((row, index) => ({ row, index }));
  const padTop = items[0]?.start ?? 0;
  const padBottom = virtual
    ? virtualizer.getTotalSize() - (items.at(-1)?.end ?? 0)
    : 0;
  const pages = Math.max(1, table.getPageCount());
  const totalRows = total ?? table.getFilteredRowModel().rows.length;
  const shownStart =
    totalRows === 0 ? 0 : pagination.pageIndex * pagination.pageSize + 1;
  const shownEnd = Math.min(
    (pagination.pageIndex + 1) * pagination.pageSize,
    totalRows,
  );

  return (
    <section
      className="space-y-3"
      data-density={activeDensity}
      aria-label={messages.common.rows}
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-48 flex-1 sm:max-w-sm">
          <icons.Search
            className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2"
            aria-hidden="true"
          />
          <Input
            ref={searchInputRef}
            aria-label={searchAriaLabel}
            placeholder={searchPlaceholder}
            value={searchInput}
            onChange={(event) => {
              table.setGlobalFilter(event.target.value);
              table.setPageIndex(0);
            }}
            className="pl-9"
          />
        </div>
        {manualFiltering && !onColumnFiltersChange ? null : (
          <Button
            variant={filtersOpen ? "secondary" : "outline"}
            size="sm"
            onClick={() => setFiltersOpen((open) => !open)}
            aria-expanded={filtersOpen}
          >
            <icons.SlidersHorizontal className="size-4" aria-hidden="true" />
            {messages.common.filters}
          </Button>
        )}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              aria-label={messages.common.showColumns}
            >
              <icons.LayoutGrid className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">
                {messages.common.columns}
              </span>
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-56">
            <p className="text-muted-foreground mb-2 text-xs font-semibold tracking-wider uppercase">
              {messages.common.showColumns}
            </p>
            <div className="space-y-2">
              {table
                .getAllLeafColumns()
                .filter(
                  (column) => column.id !== "select" && column.getCanHide(),
                )
                .map((column) => (
                  <label
                    key={column.id}
                    className="flex cursor-pointer items-center gap-2 text-sm"
                  >
                    <Checkbox
                      checked={column.getIsVisible()}
                      onCheckedChange={(value) =>
                        column.toggleVisibility(Boolean(value))
                      }
                    />
                    {typeof column.columnDef.header === "string"
                      ? column.columnDef.header
                      : column.id}
                  </label>
                ))}
            </div>
          </PopoverContent>
        </Popover>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            onExport ? onExport(visibleRows) : exportTableCsv(table)
          }
        >
          <icons.ArrowUpRight className="size-4" aria-hidden="true" />
          {messages.common.exportCsv}
        </Button>
        {savedViewsSlot}
      </div>

      {filtersOpen && filterableColumns.length ? (
        <div className="bg-muted/70 flex flex-wrap items-center gap-2 rounded-2xl p-3">
          {filterableColumns.map((column) => (
            <Input
              key={column.id}
              aria-label={`${messages.common.filters}: ${column.id}`}
              placeholder={`${messages.table.filterPlaceholder} ${column.id}…`}
              value={(column.getFilterValue() as string | undefined) ?? ""}
              onChange={(event) => column.setFilterValue(event.target.value)}
              className="bg-card h-9 w-40"
            />
          ))}
        </div>
      ) : null}
      {selectedRows.length ? (
        <div className="bg-brand/10 text-brand-ink flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2.5 text-sm">
          <span className="min-w-0">
            {selectedRows.length}{" "}
            {selectedRows.length === 1
              ? messages.table.selectedRow
              : messages.table.selectedRows}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {bulkActionSlot?.(selectedRows)}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => table.resetRowSelection()}
            >
              {messages.common.clearSelection}
            </Button>
          </div>
        </div>
      ) : null}

      <div
        ref={scrollRef}
        className={`bg-card overflow-x-auto rounded-2xl ${virtual ? "max-h-[70vh] overflow-y-auto" : ""}`}
      >
        <table
          className="w-full min-w-[720px] border-collapse text-left text-sm"
          aria-rowcount={virtual ? rows.length + 1 : undefined}
        >
          <thead className="bg-muted text-muted-foreground sticky top-0 z-10 text-xs">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header, index) => (
                  <th
                    key={header.id}
                    scope="col"
                    className={`${activeDensity === "compact" ? "h-9" : "h-11"} px-4 font-medium whitespace-nowrap ${index === 1 ? "bg-muted sticky left-0 z-20" : ""}`}
                  >
                    {header.isPlaceholder ? null : header.column.getCanSort() ? (
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className="hover:text-foreground inline-flex items-center gap-1.5"
                      >
                        {flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                        <span
                          className="text-muted-foreground"
                          aria-label={
                            header.column.getIsSorted() === "asc"
                              ? messages.table.sortAscending
                              : header.column.getIsSorted() === "desc"
                                ? messages.table.sortDescending
                                : messages.table.unsorted
                          }
                        >
                          {header.column.getIsSorted() === "asc"
                            ? "↑"
                            : header.column.getIsSorted() === "desc"
                              ? "↓"
                              : "↕"}
                        </span>
                      </button>
                    ) : (
                      flexRender(
                        header.column.columnDef.header,
                        header.getContext(),
                      )
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-border/70 divide-y">
            {isLoading ? (
              Array.from({ length: 6 }, (_, index) => (
                <tr key={`loading-${index}`} className="table-row">
                  <td
                    colSpan={tableColumns.length}
                    className={`px-4 ${activeDensity === "compact" ? "py-2" : "py-3"}`}
                  >
                    <Skeleton className="h-5 w-full" />
                  </td>
                </tr>
              ))
            ) : rows.length ? (
              <>
                {padTop ? (
                  <tr aria-hidden="true" style={{ height: padTop }} />
                ) : null}
                {shownRows.map(({ row, index: rowIndex }) => (
                  <tr
                    key={row.id}
                    aria-rowindex={virtual ? rowIndex + 2 : undefined}
                    data-state={row.getIsSelected() ? "selected" : undefined}
                    className={`group hover:bg-muted/60 data-[state=selected]:bg-brand/5 table-row transition-colors ${rowClassName?.(row.original) ?? ""}`}
                  >
                    {row.getVisibleCells().map((cell, index) => (
                      <td
                        key={cell.id}
                        className={`px-4 whitespace-nowrap ${activeDensity === "compact" ? "py-2" : "py-3"} ${index === 1 ? "bg-card group-hover:bg-muted sticky left-0 font-medium" : ""}`}
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
                {padBottom ? (
                  <tr aria-hidden="true" style={{ height: padBottom }} />
                ) : null}
              </>
            ) : (
              <tr>
                <td colSpan={tableColumns.length} className="p-4">
                  <EmptyState
                    title={emptyTitle}
                    description={emptyDescription}
                  />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-3 text-xs">
        <span>
          {messages.table.showing}{" "}
          <strong className="text-foreground font-medium">
            {shownStart}–{shownEnd}
          </strong>{" "}
          {messages.table.of}{" "}
          <strong className="text-foreground font-medium">{totalRows}</strong>
        </span>
        <div className="flex items-center gap-2">
          <label htmlFor="table-page-size">{messages.common.rows}</label>
          <select
            id="table-page-size"
            className="border-border bg-card text-foreground h-8 rounded-full border px-3 text-xs"
            value={pagination.pageSize}
            onChange={(event) => table.setPageSize(Number(event.target.value))}
          >
            {pageSizes.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="icon-sm"
                aria-label={messages.common.previousPage}
                disabled={!table.getCanPreviousPage()}
                onClick={() => table.previousPage()}
              >
                <icons.ChevronLeft className="size-4" aria-hidden="true" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{messages.common.previousPage}</TooltipContent>
          </Tooltip>
          <span>
            {messages.common.page} {pagination.pageIndex + 1}{" "}
            {messages.table.of} {pages}
          </span>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="icon-sm"
                aria-label={messages.common.nextPage}
                disabled={!table.getCanNextPage()}
                onClick={() => table.nextPage()}
              >
                <icons.ChevronRight className="size-4" aria-hidden="true" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{messages.common.nextPage}</TooltipContent>
          </Tooltip>
        </div>
      </div>
    </section>
  );
}
