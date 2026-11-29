"use client";
import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";

import {
  columns,
  computedMoneyColumn,
  moneyColumn,
} from "@/components/shared/columns";
import { ListScreen, useServerTable } from "@/components/shared/module-screen";
import { PageHeader } from "@/components/shared/page-header";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Separator,
} from "@/components/ui/primitives";
import { usePermission } from "@/components/shared/can";
import { sumBy } from "@/lib/collections";
import { downloadGstInvoicePdf } from "@/lib/export-utils";
import { formatINR } from "@/lib/formatters";
import { useBatches } from "@/hooks/use-inventory";
import {
  useBranch,
  useCompany,
  useEffectiveDemoUser,
} from "@/hooks/use-org-context";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import {
  usePriceEntries,
  usePriceLists,
  useProducts,
  useTaxRates,
  useUnits,
  useVariants,
} from "@/hooks/use-product-master";
import { useQueryScope } from "@/hooks/use-query-scope";
import {
  useCreateCounterSale,
  useCustomers,
  useInvoices,
  useSalesSettings,
} from "@/hooks/use-sales";
import {
  calculateDocument,
  calculateLine,
  determineSupplyType,
} from "@/services/sales-tax";
import type { Variant } from "@/types/product-master";
import type { StockBatch } from "@/types/inventory";
import type { Paise } from "@/types/money";
import type {
  CounterPaymentMode,
  SalesInvoice,
  SalesLine,
} from "@/types/sales";
import {
  InvoiceConfirmDialog,
  InvoiceCreateDialog,
} from "@/features/sales/invoice-workflows";

type Mode = "invoices" | "counter";
const titles: Record<Mode, string> = {
  invoices: "Invoices",
  counter: "Counter billing",
};

const invoiceColumns = columns<SalesInvoice>(
  ["invoiceNo", "Invoice"],
  ["customerId", "Customer"],
  ["invoiceType", "Type"],
  ["status", "Status"],
  ["paymentStatus", "Payment"],
  ["supplyType", "Supply"],
  moneyColumn("totals.grandTotal", "Total"),
);
const marginColumn = computedMoneyColumn<SalesInvoice>(
  "margin",
  "Margin",
  (invoice) => sumBy(invoice.lines, (line) => line.marginValue ?? 0),
);
function Invoices() {
  const table = useServerTable();
  const query = useInvoices(table.options);
  const customersQuery = useCustomers({ pageSize: 500 });
  const { company } = useCompany();
  const { accessibleBranches } = useBranch();
  const canCost = usePermission("sales:viewCost");
  const canPost = usePermission("invoices:post");
  const [createOpen, setCreateOpen] = useState(false);
  const [selected, setSelected] = useState<SalesInvoice | null>(null);
  const customerMap = useMemo(
    () =>
      new Map((customersQuery.data?.rows ?? []).map((item) => [item.id, item])),
    [customersQuery.data],
  );
  const confirmColumn = useMemo<ColumnDef<SalesInvoice>>(
    () => ({
      id: "actions",
      header: "Actions",
      enableSorting: false,
      cell: ({ row }) => {
        const inv = row.original;
        if (inv.status === "draft") {
          return canPost ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setSelected(inv)}
            >
              Confirm
            </Button>
          ) : (
            <span className="text-muted-foreground">—</span>
          );
        }
        if (inv.status === "posted") {
          const br = accessibleBranches.find((b) => b.id === inv.branchId);
          const cus = customerMap.get(inv.customerId);
          return (
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                void downloadGstInvoicePdf(inv, {
                  companyName: company?.name ?? "TP Group",
                  companyGstin: company?.gstin ?? "32AAAAA0000A1Z5",
                  branchName: br?.name ?? inv.branchId,
                  branchAddress: br?.address ?? "",
                  customerName: cus?.name ?? inv.customerId,
                  customerGstin: cus?.gstin,
                })
              }
            >
              GST PDF
            </Button>
          );
        }
        return <span className="text-muted-foreground">—</span>;
      },
    }),
    [accessibleBranches, canPost, company, customerMap],
  );
  const shown = useMemo(
    () => [
      ...invoiceColumns,
      ...(canCost ? [marginColumn] : []),
      confirmColumn,
    ],
    [canCost, confirmColumn],
  );
  return (
    <>
      <ListScreen
        title={titles.invoices}
        description="Tax invoices, bill of supply and cash memos. Posted invoices are locked."
        action={{
          label: "New invoice",
          permission: "invoices:create",
          onClick: () => setCreateOpen(true),
        }}
        query={query}
        table={table}
        columns={shown}
      />
      <InvoiceCreateDialog open={createOpen} onOpenChange={setCreateOpen} />
      {selected ? (
        <InvoiceConfirmDialog
          key={selected.id}
          invoice={selected}
          onClose={() => setSelected(null)}
        />
      ) : null}
    </>
  );
}

interface CartRow {
  key: string;
  variantId: string;
  productId: string;
  name: string;
  sku: string;
  trackBatch: boolean;
  batchId?: string;
  unit: string;
  unitSymbol: string;
  rate: Paise;
  quantity: string;
  discountValue: string;
}

const paymentModes: Array<{ value: CounterPaymentMode; label: string }> = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "card", label: "Card" },
  { value: "credit", label: "Credit (customer account)" },
];

const selectClass =
  "border-border bg-background focus-visible:ring-brand h-10 w-full rounded-full border px-3 text-sm outline-none focus-visible:ring-2";

/** PDF 2 §5 counter billing: walk-in or customer, GST auto, discount hard-capped at the user's maxDiscount% (PDF 1 §3). */
function Counter() {
  const { user } = useEffectiveDemoUser();
  const { company } = useCompany();
  const { branchId, accessibleBranches } = useBranch();
  const { scope } = useQueryScope();
  const canBill = usePermission("invoices:create");
  const maxDiscountPct = user?.maxDiscountPct; // undefined = unlimited (admin)

  const effectiveBranchId =
    branchId ??
    (accessibleBranches.length === 1 ? accessibleBranches[0]!.id : null);
  const branch = accessibleBranches.find(
    (item) => item.id === effectiveBranchId,
  );

  const [cart, setCart] = useState<CartRow[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [search, setSearch] = useState("");
  const settledSearch = useDebouncedValue(search, 250);
  const [paymentMode, setPaymentMode] = useState<CounterPaymentMode>("cash");
  const [reference, setReference] = useState("");
  const [received, setReceived] = useState("");
  const [notes, setNotes] = useState("");
  const [lastInvoice, setLastInvoice] = useState<SalesInvoice | null>(null);

  const customersQuery = useCustomers({ pageSize: 500 });
  const productsQuery = useProducts({ pageSize: 5000 });
  const priceEntriesQuery = usePriceEntries({ pageSize: 5000 });
  const taxRatesQuery = useTaxRates({ pageSize: 50 });
  const priceListsQuery = usePriceLists({ pageSize: 50 });
  const unitsQuery = useUnits({ pageSize: 20 });
  const batchesQuery = useBatches({ pageSize: 5000 });
  const variantsQuery = useVariants({
    search: settledSearch || undefined,
    pageSize: 25,
  });
  const settingsQuery = useSalesSettings();
  const outstandingQuery = useInvoices({
    pageSize: 5000,
    filters: { customerId: customerId || "__none__" },
  });

  const productMap = useMemo(
    () =>
      new Map((productsQuery.data?.rows ?? []).map((item) => [item.id, item])),
    [productsQuery.data],
  );
  const taxMap = useMemo(
    () =>
      new Map((taxRatesQuery.data?.rows ?? []).map((item) => [item.id, item])),
    [taxRatesQuery.data],
  );
  const unitSymbols = useMemo(
    () =>
      new Map(
        (unitsQuery.data?.rows ?? []).map((item) => [item.id, item.symbol]),
      ),
    [unitsQuery.data],
  );
  const priceMap = useMemo(() => {
    const map = new Map<string, Paise>();
    for (const entry of priceEntriesQuery.data?.rows ?? [])
      map.set(`${entry.variantId}|${entry.priceListId}`, entry.price);
    return map;
  }, [priceEntriesQuery.data]);
  const batchesByVariant = useMemo(() => {
    const map = new Map<string, StockBatch[]>();
    for (const batch of batchesQuery.data?.rows ?? []) {
      const rows = map.get(batch.variantId) ?? [];
      rows.push(batch);
      map.set(batch.variantId, rows);
    }
    return map;
  }, [batchesQuery.data]);

  const priceLists = useMemo(
    () => priceListsQuery.data?.rows ?? [],
    [priceListsQuery.data],
  );
  const defaultListId =
    priceLists.find((list) => list.isDefault)?.id ?? priceLists[0]?.id ?? "";
  const customers = (customersQuery.data?.rows ?? []).filter(
    (item) => item.status === "active",
  );
  const customer = customers.find((item) => item.id === customerId) ?? null;
  const priceListId = customer?.priceListId ?? defaultListId;
  const supplyType = determineSupplyType("32", customer?.stateCode ?? "32");

  // Derived bill preview; the React Compiler memoizes this block.
  const priceList = priceLists.find((list) => list.id === priceListId) ?? null;
  const linesByKey = new Map<string, SalesLine>();
  for (const row of cart) {
    const quantity = Number(row.quantity);
    if (!quantity || quantity <= 0) continue;
    const product = productMap.get(row.productId);
    const tax = product ? taxMap.get(product.taxId) : undefined;
    if (!product || !tax) continue;
    linesByKey.set(
      row.key,
      calculateLine(
        {
          variantId: row.variantId,
          description: row.name,
          hsnCode: product.hsnCode,
          quantity,
          unit: row.unit,
          rate: row.rate,
          priceListSource: priceListId,
          discountType: "percent",
          discountValue: Number(row.discountValue) || 0,
          taxRate: tax,
          taxInclusive: priceList?.taxInclusive ?? false,
          taxId: product.taxId,
        },
        supplyType,
      ),
    );
  }
  const totals = calculateDocument([...linesByKey.values()]);

  const outstanding = useMemo(
    () =>
      sumBy(
        outstandingQuery.data?.rows ?? [],
        (invoice) => invoice.balanceAmount,
      ),
    [outstandingQuery.data],
  );
  const creditLimit = customer?.creditLimit ?? 0;
  const exceedsCredit =
    Boolean(customerId) &&
    creditLimit > 0 &&
    outstanding + totals.grandTotal > creditLimit;
  const creditPolicy = settingsQuery.data?.creditLimitPolicy ?? "warn";

  const receivedPaise = Math.max(0, Math.round(Number(received) * 100) || 0);
  const due = totals.grandTotal - receivedPaise;
  const change = receivedPaise - totals.grandTotal;

  function addToCart(variant: Variant) {
    const product = productMap.get(variant.productId);
    if (!product) return;
    const rate =
      priceMap.get(`${variant.id}|${priceListId}`) ??
      priceMap.get(`${variant.id}|${defaultListId}`);
    const firstBatch = batchesByVariant.get(variant.id)?.[0];
    setCart((rows) => [
      ...rows,
      {
        key: `${variant.id}-${Date.now()}`,
        variantId: variant.id,
        productId: product.id,
        name: product.name,
        sku: variant.sku,
        trackBatch: product.trackBatch,
        ...(product.trackBatch && firstBatch ? { batchId: firstBatch.id } : {}),
        unit: product.saleUnit,
        unitSymbol: unitSymbols.get(product.saleUnit) ?? product.saleUnit,
        rate: rate ?? 0,
        quantity: "1",
        discountValue: "0",
      },
    ]);
    setSearch("");
  }

  function updateRow(key: string, patch: Partial<CartRow>) {
    setCart((rows) =>
      rows.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    );
  }

  const createSale = useCreateCounterSale((invoice) => {
    setLastInvoice(invoice);
    setCart([]);
    setReceived("");
    setReference("");
    setNotes("");
  });

  const needsReference =
    (paymentMode === "upi" || paymentMode === "card") &&
    receivedPaise > 0 &&
    !reference.trim();
  const valid =
    canBill &&
    effectiveBranchId !== null &&
    cart.length > 0 &&
    cart.every((row) => Number(row.quantity) > 0) &&
    !needsReference &&
    change <= 0 &&
    !(paymentMode === "credit" && receivedPaise !== 0) &&
    !(paymentMode === "credit" && !customerId) &&
    !(!customerId && due !== 0) &&
    !createSale.isPending;

  function confirm() {
    createSale.mutate(
      {
        ...(customerId ? { customerId } : {}),
        lines: cart.map((row) => ({
          variantId: row.variantId,
          ...(row.batchId ? { batchId: row.batchId } : {}),
          quantity: Number(row.quantity),
          unit: row.unit,
          discountType: "percent",
          discountValue: Number(row.discountValue) || 0,
        })),
        paymentMode,
        ...(reference.trim() ? { reference: reference.trim() } : {}),
        amountReceived: receivedPaise,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      },
      { ...scope, branchId: effectiveBranchId },
    );
  }

  if (!effectiveBranchId) {
    return (
      <div className="space-y-6">
        <PageHeader
          title={titles.counter}
          description="Fast counter billing with GST auto-calculation."
        />
        <Card>
          <CardContent className="text-muted-foreground text-sm">
            {accessibleBranches.length
              ? "Select a branch in the top bar to bill at the counter."
              : "Your account has no branch access for billing."}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={titles.counter}
        description={`Counter billing · ${branch?.name ?? ""} · discount ${
          maxDiscountPct === undefined
            ? "unlimited (admin)"
            : `capped at ${maxDiscountPct}%`
        }`}
      />
      {lastInvoice ? (
        <Card>
          <CardHeader>
            <CardTitle>Sale posted</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p>
              Invoice{" "}
              <span className="font-semibold">{lastInvoice.invoiceNo}</span> ·{" "}
              {formatINR(lastInvoice.totals.grandTotal)}
            </p>
            <p className="text-muted-foreground text-sm">
              {lastInvoice.paymentStatus === "paid"
                ? "Paid in full."
                : lastInvoice.paymentStatus === "partial"
                  ? `Partially paid; balance ${formatINR(lastInvoice.balanceAmount)}.`
                  : `On credit; balance ${formatINR(lastInvoice.balanceAmount)}.`}
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() =>
                  void downloadGstInvoicePdf(lastInvoice, {
                    companyName: company?.name ?? "TP Group",
                    companyGstin: company?.gstin ?? "32AAAAA0000A1Z5",
                    branchName: branch?.name ?? lastInvoice.branchId,
                    branchAddress: branch?.address ?? "",
                    customerName: customer?.name ?? "Walk-in Customer",
                    customerGstin: customer?.gstin,
                  })
                }
              >
                Download GST Invoice PDF
              </Button>
              <Button onClick={() => setLastInvoice(null)}>New bill</Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Customer</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <select
                  aria-label="Customer"
                  className={selectClass}
                  value={customerId}
                  onChange={(event) => setCustomerId(event.target.value)}
                >
                  <option value="">Walk-in Customer (cash memo)</option>
                  {customers.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.code} — {item.name}
                    </option>
                  ))}
                </select>
                {customer ? (
                  <p className="text-muted-foreground text-sm">
                    Outstanding {formatINR(outstanding)} · credit limit{" "}
                    {formatINR(creditLimit)} ·{" "}
                    {supplyType === "intra-state"
                      ? "intra-state"
                      : "inter-state"}{" "}
                    GST
                  </p>
                ) : (
                  <p className="text-muted-foreground text-sm">
                    Walk-in sales are cash memos and must be paid in full.
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Products</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Input
                  autoFocus
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by SKU, barcode or product name"
                  aria-label="Search products"
                />
                {settledSearch ? (
                  <div className="space-y-2">
                    {(variantsQuery.data?.rows ?? []).map((variant) => {
                      const product = productMap.get(variant.productId);
                      const rate =
                        priceMap.get(`${variant.id}|${priceListId}`) ??
                        priceMap.get(`${variant.id}|${defaultListId}`);
                      return (
                        <div
                          key={variant.id}
                          className="bg-muted flex flex-wrap items-center justify-between gap-2 rounded-2xl p-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">
                              {product?.name ?? variant.sku}
                            </p>
                            <p className="text-muted-foreground text-xs">
                              {variant.sku} ·{" "}
                              {Object.values(variant.attributeValues).join(
                                " · ",
                              )}
                              {rate === undefined
                                ? " · no price entry"
                                : ` · ${formatINR(rate)}`}
                            </p>
                          </div>
                          <Button
                            variant="secondary"
                            onClick={() => addToCart(variant)}
                            disabled={!product || rate === undefined}
                          >
                            Add
                          </Button>
                        </div>
                      );
                    })}
                    {!variantsQuery.isPending &&
                      !(variantsQuery.data?.rows.length ?? 0) && (
                        <p className="text-muted-foreground text-sm">
                          No products match this search.
                        </p>
                      )}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-sm">
                    Type to search the catalogue, then add lines to the bill.
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Bill ({cart.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {cart.length ? (
                  <div className="space-y-3">
                    {cart.map((row) => {
                      const line = linesByKey.get(row.key);
                      const shades = batchesByVariant.get(row.variantId) ?? [];
                      return (
                        <div key={row.key} className="rounded-2xl border p-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">
                                {row.name}
                              </p>
                              <p className="text-muted-foreground text-xs">
                                {row.sku} · {row.unitSymbol} @{" "}
                                {formatINR(row.rate)}
                              </p>
                            </div>
                            <Button
                              variant="secondary"
                              onClick={() =>
                                setCart((rows) =>
                                  rows.filter((item) => item.key !== row.key),
                                )
                              }
                            >
                              Remove
                            </Button>
                          </div>
                          <div className="mt-3 grid gap-3 sm:grid-cols-[120px_1fr_auto]">
                            <div>
                              <Label>Quantity ({row.unitSymbol})</Label>
                              <Input
                                type="number"
                                min={1}
                                value={row.quantity}
                                onChange={(event) =>
                                  updateRow(row.key, {
                                    quantity: event.target.value,
                                  })
                                }
                                aria-label={`Quantity for ${row.name}`}
                              />
                            </div>
                            <div>
                              <Label>
                                Discount %{" "}
                                {maxDiscountPct === undefined
                                  ? ""
                                  : `(max ${maxDiscountPct})`}
                              </Label>
                              <Input
                                type="number"
                                min={0}
                                max={maxDiscountPct ?? 100}
                                step={0.5}
                                value={row.discountValue}
                                disabled={maxDiscountPct === 0}
                                onChange={(event) =>
                                  updateRow(row.key, {
                                    discountValue: String(
                                      Math.min(
                                        Number(event.target.value) || 0,
                                        maxDiscountPct ?? 100,
                                      ),
                                    ),
                                  })
                                }
                                aria-label={`Discount for ${row.name}`}
                              />
                            </div>
                            <div className="self-end text-right">
                              <p className="text-sm font-semibold">
                                {line ? formatINR(line.lineTotal) : "—"}
                              </p>
                            </div>
                          </div>
                          {row.trackBatch && (
                            <div className="mt-3">
                              <Label>Shade lot</Label>
                              <select
                                aria-label={`Shade lot for ${row.name}`}
                                className={selectClass}
                                value={row.batchId ?? ""}
                                onChange={(event) =>
                                  updateRow(row.key, {
                                    batchId: event.target.value || undefined,
                                  })
                                }
                              >
                                {shades.map((batch) => (
                                  <option key={batch.id} value={batch.id}>
                                    {batch.shadeCode ?? batch.batchNo} ·{" "}
                                    {batch.batchNo}
                                  </option>
                                ))}
                              </select>
                              {!shades.length && (
                                <p className="text-muted-foreground text-xs">
                                  No shade lot seeded for this product.
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-sm">
                    The bill is empty. Search above to add products.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Totals</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 text-sm">
                <Row label="Subtotal" value={totals.subtotal} />
                <Row label="Discount" value={-totals.discount} />
                <Row label="Taxable" value={totals.taxableValue} />
                <Row label="CGST" value={totals.cgst} />
                <Row label="SGST" value={totals.sgst} />
                <Row label="IGST" value={totals.igst} />
                <Row label="Round off" value={totals.roundOff} />
                <Separator className="my-2" />
                <p className="flex justify-between font-semibold">
                  <span>Total</span>
                  <span>{formatINR(totals.grandTotal)}</span>
                </p>
                <p className="text-muted-foreground text-xs">
                  {totals.amountInWords}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Payment</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <Label>Mode</Label>
                  <select
                    aria-label="Payment mode"
                    className={selectClass}
                    value={paymentMode}
                    onChange={(event) =>
                      setPaymentMode(event.target.value as CounterPaymentMode)
                    }
                  >
                    {paymentModes.map((mode) => (
                      <option
                        key={mode.value}
                        value={mode.value}
                        disabled={mode.value === "credit" && !customerId}
                      >
                        {mode.label}
                      </option>
                    ))}
                  </select>
                </div>
                {(paymentMode === "upi" || paymentMode === "card") && (
                  <div>
                    <Label>Reference (UTR / approval no.)</Label>
                    <Input
                      value={reference}
                      onChange={(event) => setReference(event.target.value)}
                      placeholder="Required for this mode"
                      aria-label="Payment reference"
                    />
                  </div>
                )}
                <div>
                  <Label>Amount received (₹)</Label>
                  <div className="flex gap-2">
                    <Input
                      value={received}
                      onChange={(event) => setReceived(event.target.value)}
                      inputMode="decimal"
                      disabled={paymentMode === "credit"}
                      aria-label="Amount received"
                    />
                    <Button
                      variant="secondary"
                      onClick={() =>
                        setReceived(String(totals.grandTotal / 100))
                      }
                      disabled={paymentMode === "credit"}
                    >
                      Exact
                    </Button>
                  </div>
                  {paymentMode === "credit" ? (
                    <p className="text-muted-foreground text-xs">
                      Sale goes to the customer account{""} and is due in{" "}
                      {customer?.creditDays ?? 0} days.
                    </p>
                  ) : due > 0 ? (
                    <p className="text-muted-foreground text-xs">
                      Balance due {formatINR(due)} — goes to credit.
                    </p>
                  ) : (
                    <p className="text-muted-foreground text-xs">
                      Paid in full.
                    </p>
                  )}
                </div>
                <div>
                  <Label>Notes</Label>
                  <Input
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    aria-label="Bill notes"
                  />
                </div>
                {exceedsCredit && (
                  <Badge>Credit limit exceeded — policy: {creditPolicy}</Badge>
                )}
                {createSale.error && (
                  <p className="text-destructive text-sm">
                    {createSale.error instanceof Error
                      ? createSale.error.message
                      : "The sale could not be posted."}
                  </p>
                )}
                <Button className="w-full" onClick={confirm} disabled={!valid}>
                  Confirm sale
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: Paise }) {
  return (
    <p className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span>{formatINR(value)}</span>
    </p>
  );
}

export function SalesPage({ mode }: { mode: Mode }) {
  if (mode === "invoices") return <Invoices />;
  return <Counter />;
}
