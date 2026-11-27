"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { DataTable } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { PermissionGate } from "@/components/shared/permission-gate";
import { Button, Card } from "@/components/ui/primitives";
import { useProductColumns } from "@/features/products/list/product-columns";
import {
  DivisionChips,
  ProductFilterBar,
  ProductStatusTabs,
  type ProductView,
} from "@/features/products/list/product-filters";
import { ProductGrid } from "@/features/products/list/product-grid";
import { ProductMetrics } from "@/features/products/list/product-metrics";
import { ProductQuickView } from "@/features/products/list/product-quick-view";
import {
  exportRows,
  type ProductRow,
} from "@/features/products/list/product-rows";
import { useProductListData } from "@/features/products/list/use-product-list-data";
import { useProductListFilters } from "@/features/products/list/use-product-list-filters";
import type { ImportProductDraft } from "@/features/products/product-import-dialog";
import { useEffectiveDemoUser } from "@/hooks/use-org-context";
import { useCreateProduct } from "@/hooks/use-product-master";
import { hasPermission } from "@/lib/permissions";
import { icons } from "@/lib/icons";
import { messages } from "@/lib/messages";

// The import wizard and the CSV parser it pulls in load on first open.
const ProductImportDialog = dynamic(() =>
  import("@/features/products/product-import-dialog").then(
    (m) => m.ProductImportDialog,
  ),
);

function ProductBulkActions({
  rows,
  canEdit,
  canManagePricing,
  canViewCost,
}: {
  rows: ProductRow[];
  canEdit: boolean;
  canManagePricing: boolean;
  canViewCost: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant="outline" disabled={!canEdit}>
        {messages.productMaster.changeCategory}
      </Button>
      <Button size="sm" variant="outline" disabled={!canEdit}>
        {messages.productMaster.changeStatus}
      </Button>
      <Button size="sm" variant="outline" disabled={!canManagePricing}>
        {messages.productMaster.updatePrice}
      </Button>
      <Button
        size="sm"
        variant="outline"
        onClick={() => exportRows(rows, canViewCost)}
      >
        {messages.productMaster.export}
      </Button>
    </div>
  );
}

export function ProductList() {
  const { user } = useEffectiveDemoUser();
  const canCreate = hasPermission(user, "products:create");
  const canEdit = hasPermission(user, "products:edit");
  const canImport = hasPermission(user, "products:import");
  const canManagePricing = hasPermission(user, "products:managePricing");
  const canViewCost = hasPermission(user, "products:viewCost");
  const searchInputRef = useRef<HTMLInputElement>(null);
  // productSearchHref asks for the search box (also when already on this page).
  const searchParams = useSearchParams();
  useEffect(() => {
    if (searchParams.get("focus") === "search") searchInputRef.current?.focus();
  }, [searchParams]);
  const [view, setView] = useState<ProductView>("list");
  const [importOpen, setImportOpen] = useState(false);
  // Stays mounted after the first open so the dialog can animate closed.
  const [importLoaded, setImportLoaded] = useState(false);
  const [quickViewProductId, setQuickViewProductId] = useState<string | null>(
    null,
  );

  const filters = useProductListFilters();
  const data = useProductListData(filters.query, canViewCost);
  const { result, rows } = data;
  const createProduct = useCreateProduct();
  const columns = useProductColumns({
    priceHeader:
      data.defaultPriceList?.name ?? messages.productMaster.columns.price,
    canCreate,
    canEdit,
    canViewCost,
    onQuickView: setQuickViewProductId,
  });

  const openImport = () => {
    setImportLoaded(true);
    setImportOpen(true);
  };
  const onImportRows = (drafts: ImportProductDraft[]) => {
    void Promise.all(drafts.map((draft) => createProduct.mutateAsync(draft)));
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={messages.productMaster.title}
        description={messages.productMaster.description}
        actions={
          <>
            {/* Inline actions hide when not permitted; PermissionGate would redirect the whole page to /403. */}
            {canCreate ? (
              <Button asChild>
                <Link href="/products/new">
                  <icons.Plus className="size-4" aria-hidden="true" />
                  {messages.productMaster.newProduct}
                </Link>
              </Button>
            ) : null}
            {canImport ? (
              <Button variant="outline" onClick={openImport}>
                <icons.Upload className="size-4" aria-hidden="true" />
                {messages.productMaster.import}
              </Button>
            ) : null}
            <Button
              variant="outline"
              onClick={() => exportRows(rows, canViewCost)}
            >
              <icons.Download className="size-4" aria-hidden="true" />
              {messages.productMaster.export}
            </Button>
          </>
        }
      />
      <ProductMetrics counts={data.counts} loading={data.metricsLoading} />
      <ProductStatusTabs filters={filters} counts={data.counts} />
      <DivisionChips filters={filters} divisions={data.accessibleDivisions} />
      <ProductFilterBar
        filters={filters}
        categories={data.categories}
        brands={data.brands}
        priceLists={data.priceLists}
        view={view}
        onViewChange={setView}
      />
      {result.isError ? (
        <Card
          className="flex flex-wrap items-center justify-between gap-3 p-5"
          role="alert"
        >
          <p className="text-destructive text-sm">
            {messages.productMaster.errorLoading}
          </p>
          <Button variant="outline" onClick={() => void result.refetch()}>
            {messages.productMaster.retry}
          </Button>
        </Card>
      ) : null}
      {view === "grid" ? (
        <ProductGrid rows={rows} loading={result.isLoading && !result.data} />
      ) : (
        <DataTable
          columns={columns}
          data={rows}
          getRowId={(row) => row.id}
          page={filters.page}
          pageSize={filters.pageSize}
          total={result.data?.total ?? 0}
          onPageChange={filters.onPageChange}
          manualPagination
          manualSorting
          manualFiltering
          isLoading={result.isLoading}
          globalFilter={filters.search}
          onGlobalFilterChange={filters.setSearch}
          sorting={filters.sorting}
          onSortingChange={filters.setSorting}
          searchInputRef={searchInputRef}
          searchPlaceholder={messages.productMaster.searchProducts}
          searchAriaLabel={messages.productMaster.searchProducts}
          savedViewsSlot={
            <Button variant="outline" size="sm">
              {messages.showcase.savedViews}
            </Button>
          }
          onExport={(selectedRows) => exportRows(selectedRows, canViewCost)}
          bulkActionSlot={(selectedRows) => (
            <ProductBulkActions
              rows={selectedRows}
              canEdit={canEdit}
              canManagePricing={canManagePricing}
              canViewCost={canViewCost}
            />
          )}
        />
      )}
      {importLoaded ? (
        <ProductImportDialog
          open={importOpen && canImport}
          onOpenChange={setImportOpen}
          onValidRows={onImportRows}
          divisions={data.accessibleDivisions}
          categories={data.categories}
          brands={data.brands}
        />
      ) : null}
      {quickViewProductId ? (
        <ProductQuickView
          row={rows.find((row) => row.id === quickViewProductId)}
          onClose={() => setQuickViewProductId(null)}
        />
      ) : null}
    </div>
  );
}

export function ProductListPage() {
  return (
    <PermissionGate permission="products:view">
      <ProductList />
    </PermissionGate>
  );
}
