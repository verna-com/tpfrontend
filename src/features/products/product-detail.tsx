"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { PermissionGate } from "@/components/shared/permission-gate";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Skeleton,
} from "@/components/ui/primitives";
import {
  useActivityLogs,
  useCategories,
  useBrands,
  usePriceEntries,
  usePriceLists,
  useProduct,
  useUpdateProduct,
  useVariants,
} from "@/hooks/use-product-master";
import { useProductCategories } from "@/hooks/use-product-tax-master";
import { useEffectiveDemoUser, useDivision } from "@/hooks/use-org-context";
import { useLocaleSettings } from "@/hooks/use-locale-settings";
import { useStockBalances } from "@/hooks/use-inventory";
import { formatDate, formatINR, formatQty } from "@/lib/formatters";
import { hasPermission } from "@/lib/permissions";
import { icons } from "@/lib/icons";
import { messages } from "@/lib/messages";
import { useAppStore } from "@/store/use-app-store";
import type { ProductStatus } from "@/types/product-master";

const tabs = [
  "overview",
  "variants",
  "pricing",
  "units",
  "stock",
  "documents",
  "activity",
] as const;
type ProductTab = (typeof tabs)[number];

export function ProductDetail({ productId }: { productId: string }) {
  const searchParams = useSearchParams();
  const { user } = useEffectiveDemoUser();
  // Stock quantities belong to roles with stock access (not viewers).
  const visibleTabs = tabs.filter(
    (item) => item !== "stock" || hasPermission(user, "stock:view"),
  );
  const initialTab = (
    visibleTabs.includes(searchParams.get("tab") as ProductTab)
      ? searchParams.get("tab")
      : "overview"
  ) as ProductTab;
  const [tab, setTab] = useState<ProductTab>(initialTab);
  const openProductForm = useAppStore((state) => state.openProductForm);
  const canEdit = hasPermission(user, "products:edit");
  const canViewCost = hasPermission(user, "products:viewCost");
  const canEditInventory = hasPermission(
    user,
    "products:editInventorySettings",
  );
  const localeSettings = useLocaleSettings();
  const { accessibleDivisions } = useDivision();
  const productQuery = useProduct(productId);
  const product = productQuery.data;
  const variantsQuery = useVariants({
    page: 1,
    pageSize: 1000,
    filters: { productId },
  });
  const pricesQuery = usePriceEntries({
    page: 1,
    pageSize: 5000,
    filters: { productId },
  });
  const priceListsQuery = usePriceLists({ page: 1, pageSize: 100 });
  const activityQuery = useActivityLogs({
    page: 1,
    pageSize: 100,
    filters: { productId },
  });
  const stockQuery = useStockBalances({ page: 1, pageSize: 5000 });
  const categoriesQuery = useCategories({ page: 1, pageSize: 300 });
  const brandsQuery = useBrands({ page: 1, pageSize: 300 });
  const updateProduct = useUpdateProduct();
  const [inventoryDraftState, setInventoryDraftState] = useState<{
    trackBatch: boolean;
    trackSerial: boolean;
    warrantyMonths: number;
  } | null>(null);

  const masterCategories = useProductCategories();
  const categoryName = product
    ? (categoriesQuery.data?.rows.find((item) => item.id === product.categoryId)
        ?.name ??
      masterCategories.data?.find((item) => item.id === product.categoryId)
        ?.name ??
      messages.common.unavailable)
    : messages.common.unavailable;
  const brandName = product
    ? (brandsQuery.data?.rows.find((item) => item.id === product.brandId)
        ?.name ?? messages.common.unavailable)
    : messages.common.unavailable;
  const divisionName = product
    ? (accessibleDivisions.find((item) => item.id === product.divisionId)
        ?.name ?? messages.common.unavailable)
    : messages.common.unavailable;
  const variants = variantsQuery.data?.rows ?? [];
  const prices = pricesQuery.data?.rows ?? [];
  const priceListMap = useMemo(
    () =>
      new Map(
        (priceListsQuery.data?.rows ?? []).map((item) => [item.id, item.name]),
      ),
    [priceListsQuery.data?.rows],
  );
  const averagePrice = prices.length
    ? prices.reduce((total, entry) => total + entry.price, 0) / prices.length
    : null;
  const latestUpdate = product
    ? formatDate(product.updatedAt, undefined, localeSettings)
    : messages.common.unavailable;

  if (productQuery.isLoading)
    return (
      <div className="space-y-5">
        <Skeleton className="rounded-card h-32" />
        <Skeleton className="rounded-card h-12" />
        <Skeleton className="rounded-card h-80" />
      </div>
    );
  if (productQuery.isError)
    return (
      <Card
        className="flex flex-wrap items-center justify-between gap-3 p-6"
        role="alert"
      >
        <p className="text-destructive text-sm">
          {messages.productMaster.errorLoading}
        </p>
        <Button variant="outline" onClick={() => void productQuery.refetch()}>
          {messages.productMaster.retry}
        </Button>
      </Card>
    );
  if (!product)
    return (
      <Card className="p-6" role="status">
        <p className="font-semibold">Product not found</p>
        <p className="text-muted-foreground mt-1 text-sm">
          {messages.common.tryFilters}
        </p>
      </Card>
    );

  const inventoryDraft = inventoryDraftState ?? {
    trackBatch: product.trackBatch,
    trackSerial: product.trackSerial,
    warrantyMonths: product.warrantyMonths,
  };
  const setInventoryDraft = (value: typeof inventoryDraft) =>
    setInventoryDraftState(value);
  const saveInventory = () =>
    void updateProduct.mutateAsync({ id: product.id, patch: inventoryDraft });
  const setStatus = (status: ProductStatus) =>
    void updateProduct.mutateAsync({ id: product.id, patch: { status } });

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[
          { label: messages.productMaster.title, href: "/products" },
          { label: product.name },
        ]}
        title={product.name}
        description={messages.productMaster.details}
        actions={
          <>
            <StatusBadge status={product.status} />
            {canEdit ? (
              <>
                <Button
                  variant="outline"
                  onClick={() => openProductForm(product.id)}
                >
                  <icons.FilePen className="size-4" aria-hidden="true" />
                  {messages.productMaster.editProduct}
                </Button>
                <Button
                  onClick={() =>
                    setStatus(
                      product.status === "active" ? "discontinued" : "active",
                    )
                  }
                >
                  <icons.CircleDashed className="size-4" aria-hidden="true" />
                  {product.status === "active"
                    ? messages.productMaster.deactivateProduct
                    : messages.productMaster.activateProduct}
                </Button>
              </>
            ) : null}
          </>
        }
      />
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="bg-muted grid size-24 shrink-0 place-items-center rounded-2xl">
            <icons.Package
              className="text-muted-foreground size-10"
              aria-hidden="true"
            />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap gap-2">
              <span className="bg-muted rounded-full px-3 py-1 text-xs font-medium">
                {brandName}
              </span>
              <span className="bg-muted rounded-full px-3 py-1 text-xs font-medium">
                {divisionName}
              </span>
              <span className="bg-muted rounded-full px-3 py-1 text-xs font-medium">
                {categoryName}
              </span>
            </div>
            <p className="text-muted-foreground mt-3 text-sm">
              {product.description || messages.common.unavailable}
            </p>
            <p className="text-muted-foreground mt-2 text-xs">
              {messages.productMaster.effectiveFrom}: {latestUpdate}
            </p>
          </div>
        </div>
      </Card>
      <div className="overflow-x-auto">
        <div
          className="bg-muted inline-flex min-w-max gap-1 rounded-full p-1"
          role="tablist"
          aria-label={messages.productMaster.details}
        >
          {visibleTabs.map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={tab === item}
              onClick={() => setTab(item)}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === item ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              {messages.productMaster.tabs[item]}
            </button>
          ))}
        </div>
      </div>
      {tab === "overview" ? (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>{messages.productMaster.basicInfo}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Info
                label={messages.productMaster.productName}
                value={product.name}
              />
              <Info
                label={messages.productMaster.productType}
                value={product.productType}
              />
              <Info
                label={messages.productMaster.catalogScope}
                value={product.catalogScope}
              />
              <Info
                label={messages.productMaster.taxCode}
                value={product.hsnCode || messages.common.unavailable}
              />
              <Info
                label={messages.productMaster.tags}
                value={product.tags.join(", ") || messages.common.unavailable}
              />
              <Info
                label={messages.productMaster.variants}
                value={String(variants.length)}
              />
            </CardContent>
          </Card>
          <InventoryEditor
            canEdit={canEditInventory}
            draft={inventoryDraft}
            setDraft={setInventoryDraft}
            onSave={saveInventory}
            saving={updateProduct.isPending}
          />
        </div>
      ) : null}
      {tab === "variants" ? (
        <Card>
          <CardHeader>
            <CardTitle>{messages.productMaster.variants}</CardTitle>
            <CardDescription>
              {messages.productMaster.description}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-muted text-muted-foreground text-xs">
                  <tr>
                    <th className="px-3 py-3">{messages.productMaster.sku}</th>
                    <th className="px-3 py-3">
                      {messages.productMaster.barcode}
                    </th>
                    <th className="px-3 py-3">
                      {messages.productMaster.columns.status}
                    </th>
                    {canViewCost ? (
                      <th className="px-3 py-3 text-right">
                        {messages.productMaster.costPrice}
                      </th>
                    ) : null}
                  </tr>
                </thead>
                <tbody>
                  {variants.map((variant) => (
                    <tr key={variant.id} className="border-border/60 border-b">
                      <td className="px-3 py-3 font-medium">{variant.sku}</td>
                      <td className="px-3 py-3">
                        {variant.barcode || messages.common.unavailable}
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge
                          status={
                            variant.status === "inactive"
                              ? "inactive"
                              : variant.status
                          }
                        />
                      </td>
                      {canViewCost ? (
                        <td className="px-3 py-3 text-right tabular-nums">
                          {formatINR(variant.costPrice, false, localeSettings)}
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
              {!variants.length ? (
                <p className="text-muted-foreground py-8 text-center text-sm">
                  {messages.common.noRecords}
                </p>
              ) : null}
            </div>
          </CardContent>
        </Card>
      ) : null}
      {tab === "pricing" ? (
        <Card>
          <CardHeader>
            <CardTitle>{messages.productMaster.tabs.pricing}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {prices.map((entry) => (
                <div
                  key={`${entry.variantId}-${entry.priceListId}`}
                  className="bg-muted/60 rounded-2xl p-4"
                >
                  <p className="text-muted-foreground text-xs">
                    {priceListMap.get(entry.priceListId) ??
                      messages.common.unavailable}
                  </p>
                  <p className="mt-2 text-xl font-semibold tabular-nums">
                    {formatINR(entry.price, false, localeSettings)}
                  </p>
                  <p className="text-muted-foreground mt-1 text-xs">
                    {entry.unit} ·{" "}
                    {formatDate(entry.effectiveFrom, undefined, localeSettings)}
                  </p>
                </div>
              ))}
            </div>
            {averagePrice !== null ? (
              <p className="text-muted-foreground mt-4 text-sm">
                {messages.productMaster.priceRange}:{" "}
                {formatINR(averagePrice, false, localeSettings)}
              </p>
            ) : null}
            {!prices.length ? (
              <p className="text-muted-foreground py-8 text-center text-sm">
                {messages.common.noRecords}
              </p>
            ) : null}
          </CardContent>
        </Card>
      ) : null}
      {tab === "units" ? (
        <Card>
          <CardHeader>
            <CardTitle>{messages.productMaster.unitsAndConversions}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <Info
              label={messages.productMaster.saleUnit}
              value={product.saleUnit}
            />
            <Info
              label={messages.productMaster.purchaseUnit}
              value={product.purchaseUnit}
            />
            <Info
              label={messages.productMaster.stockUnit}
              value={product.stockUnit}
            />
            <Info
              label={messages.productMaster.baseUnit}
              value={product.unitConversions[0]?.baseUnit ?? product.stockUnit}
            />
          </CardContent>
        </Card>
      ) : null}
      {tab === "stock" && visibleTabs.includes("stock") ? (
        <Card>
          <CardHeader>
            <CardTitle>Stock by location</CardTitle>
            <CardDescription>
              Derived from the append-only inventory ledger.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {stockQuery.isLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left">
                      <th className="px-3 py-2">Variant</th>
                      <th className="px-3 py-2">Location</th>
                      <th className="px-3 py-2">On hand</th>
                      <th className="px-3 py-2">Reserved</th>
                      <th className="px-3 py-2">Available</th>
                      <th className="px-3 py-2">Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(stockQuery.data?.rows ?? [])
                      .filter((row) =>
                        variants.some(
                          (variant) => variant.id === row.variantId,
                        ),
                      )
                      .map((row) => (
                        <tr
                          key={`${row.variantId}-${row.locationId}`}
                          className="border-b"
                        >
                          <td className="px-3 py-2">
                            {variants.find(
                              (variant) => variant.id === row.variantId,
                            )?.sku ?? row.variantId}
                          </td>
                          <td className="px-3 py-2">{row.locationId}</td>
                          <td className="px-3 py-2">
                            {formatQty(row.onHand, product.stockUnit)}
                          </td>
                          <td className="px-3 py-2">
                            {formatQty(row.reserved, product.stockUnit)}
                          </td>
                          <td className="px-3 py-2">
                            {formatQty(row.available, product.stockUnit)}
                          </td>
                          <td className="px-3 py-2">
                            {canViewCost ? formatINR(row.valueAtCost) : "—"}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}
      {tab === "documents" ? (
        <Card>
          <CardHeader>
            <CardTitle>{messages.productMaster.productDocuments}</CardTitle>
          </CardHeader>
          <CardContent>
            {product.documents.length ? (
              <ul className="space-y-2">
                {product.documents.map((document) => (
                  <li
                    key={document.id}
                    className="bg-muted/60 rounded-2xl px-4 py-3 text-sm"
                  >
                    {document.name}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground text-sm">
                {messages.common.noRecords}
              </p>
            )}
          </CardContent>
        </Card>
      ) : null}
      {tab === "activity" ? (
        <Card>
          <CardHeader>
            <CardTitle>{messages.productMaster.tabs.activity}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(activityQuery.data?.rows ?? []).map((log) => (
                <div key={log.id} className="bg-muted/60 rounded-2xl p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">{log.action}</span>
                    <span className="text-muted-foreground text-xs">
                      {formatDate(log.timestamp, undefined, localeSettings)}
                    </span>
                  </div>
                  <p className="text-muted-foreground mt-1 text-sm">
                    {log.details} · {log.actor}
                  </p>
                </div>
              ))}
              {!activityQuery.data?.rows.length ? (
                <p className="text-muted-foreground py-8 text-center text-sm">
                  {messages.common.noRecords}
                </p>
              ) : null}
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="mt-1 text-sm font-medium">
        {value || messages.common.unavailable}
      </p>
    </div>
  );
}

function InventoryEditor({
  canEdit,
  draft,
  setDraft,
  onSave,
  saving,
}: {
  canEdit: boolean;
  draft: { trackBatch: boolean; trackSerial: boolean; warrantyMonths: number };
  setDraft: (value: {
    trackBatch: boolean;
    trackSerial: boolean;
    warrantyMonths: number;
  }) => void;
  onSave: () => void;
  saving: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{messages.productMaster.inventorySettings}</CardTitle>
        <CardDescription>{messages.productMaster.description}</CardDescription>
      </CardHeader>
      <CardContent>
        {canEdit ? (
          <div className="space-y-4">
            <label className="flex min-w-0 items-center justify-between gap-4 text-sm">
              <span className="min-w-0">
                {messages.productMaster.trackBatch}
              </span>
              <input
                className="shrink-0"
                aria-label={messages.productMaster.trackBatch}
                type="checkbox"
                checked={draft.trackBatch}
                onChange={(event) =>
                  setDraft({ ...draft, trackBatch: event.target.checked })
                }
              />
            </label>
            <label className="flex min-w-0 items-center justify-between gap-4 text-sm">
              <span className="min-w-0">
                {messages.productMaster.trackSerial}
              </span>
              <input
                className="shrink-0"
                aria-label={messages.productMaster.trackSerial}
                type="checkbox"
                checked={draft.trackSerial}
                onChange={(event) =>
                  setDraft({ ...draft, trackSerial: event.target.checked })
                }
              />
            </label>
            <label className="space-y-1.5 text-sm">
              <span className="font-medium">
                {messages.productMaster.warrantyMonths}
              </span>
              <Input
                min={0}
                type="number"
                value={draft.warrantyMonths}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    warrantyMonths: Math.max(
                      0,
                      Number(event.target.value) || 0,
                    ),
                  })
                }
              />
            </label>
            <Button disabled={saving} onClick={onSave}>
              {messages.productMaster.saveChanges}
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-3">
            <Info
              label={messages.productMaster.trackBatch}
              value={
                draft.trackBatch
                  ? messages.status.active
                  : messages.status.inactive
              }
            />
            <Info
              label={messages.productMaster.trackSerial}
              value={
                draft.trackSerial
                  ? messages.status.active
                  : messages.status.inactive
              }
            />
            <Info
              label={messages.productMaster.warrantyMonths}
              value={formatQty(draft.warrantyMonths, messages.common.unit)}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function ProductDetailPage({ productId }: { productId: string }) {
  return (
    <PermissionGate permission="products:view">
      <ProductDetail productId={productId} />
    </PermissionGate>
  );
}
