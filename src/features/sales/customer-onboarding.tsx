"use client";

import { useMemo, useState } from "react";

import { usePermission } from "@/components/shared/can";
import { PageHeader } from "@/components/shared/page-header";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Separator,
} from "@/components/ui/primitives";
import {
  useCreateCustomer,
  useCustomers as useAccountCustomers,
} from "@/hooks/use-accounts";
import { useBatches } from "@/hooks/use-inventory";
import {
  useBranch,
  useCompany,
  useEffectiveDemoUser,
} from "@/hooks/use-org-context";
import {
  useHsnCodes,
  usePriceEntries,
  usePriceLists,
  useProducts,
  useTaxRates,
  useUnits,
  useVariants,
} from "@/hooks/use-product-master";
import { useQueryScope } from "@/hooks/use-query-scope";
import { useCreateCounterSale } from "@/hooks/use-sales";
import { downloadGstInvoicePdf } from "@/lib/export-utils";
import { formatINR } from "@/lib/formatters";
import { icons } from "@/lib/icons";
import {
  calculateDocument,
  calculateLine,
  determineSupplyType,
} from "@/services/sales-tax";
import { discountPercentForHsn } from "@/services/hsn-discount-engine";
import { BillsList } from "@/features/sales/bill-list";
import type { Customer } from "@/types/accounts";
import type { Paise } from "@/types/money";
import type { SalesInvoice, SalesLine } from "@/types/sales";

/**
 * TP One - Sales Management (inputs PDF), customer onboarding: one add button
 * opens a single screen with three accordions - Billed by & customer details,
 * Billing, Billing address. The last step creates the invoice.
 */
const steps = [
  "Billed by & Customer details",
  "Billing",
  "Billing address",
] as const;

interface BillRow {
  key: number;
  productId: string;
  quantity: string;
}

const selectClass =
  "border-border bg-background focus-visible:ring-brand h-10 w-full rounded-full border px-3 text-sm outline-none focus-visible:ring-2";

const areaClass =
  "border-border bg-background focus-visible:ring-brand w-full rounded-2xl border px-3 py-2 text-sm outline-none focus-visible:ring-2";

const phoneKey = (value: string) => value.replace(/\D/g, "").slice(-10);

/** Temporary code for a customer created while billing. */
const newCustomerCode = () => `CUS-${Date.now()}`;

function AutoField({
  id,
  label,
  value,
}: {
  id: string;
  label: string;
  value: string;
}) {
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={value} readOnly disabled />
    </div>
  );
}

function Total({
  label,
  value,
  strong,
}: {
  label: string;
  value: Paise;
  strong?: boolean;
}) {
  return (
    <p
      className={`flex justify-between text-sm ${strong ? "font-semibold" : ""}`}
    >
      <span className={strong ? "" : "text-muted-foreground"}>{label}</span>
      <span className="tabular-nums">{formatINR(value)}</span>
    </p>
  );
}

export function CustomerOnboarding() {
  const { user } = useEffectiveDemoUser();
  const { company } = useCompany();
  const { branchId, accessibleBranches } = useBranch();
  const { scope } = useQueryScope();
  const canBill = usePermission("invoices:create");
  const maxDiscountPct = user?.maxDiscountPct;

  // "All branches" bills at the user's first accessible branch.
  const effectiveBranchId = branchId ?? accessibleBranches[0]?.id ?? null;
  const branch = accessibleBranches.find(
    (item) => item.id === effectiveBranchId,
  );

  const [started, setStarted] = useState(false);
  const [step, setStep] = useState(0);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [rows, setRows] = useState<BillRow[]>([
    { key: 1, productId: "", quantity: "1" },
  ]);
  const [lastInvoice, setLastInvoice] = useState<SalesInvoice | null>(null);

  const productsQuery = useProducts({ pageSize: 5000 });
  const variantsQuery = useVariants({ pageSize: 5000 });
  const priceEntriesQuery = usePriceEntries({ pageSize: 5000 });
  const priceListsQuery = usePriceLists({ pageSize: 50 });
  const taxRatesQuery = useTaxRates({ pageSize: 50 });
  const hsnCodesQuery = useHsnCodes({ pageSize: 100 });
  const unitsQuery = useUnits({ pageSize: 20 });
  const batchesQuery = useBatches({ pageSize: 5000 });
  const customersQuery = useAccountCustomers({ pageSize: 2000 });

  const createCustomer = useCreateCustomer();
  const createSale = useCreateCounterSale((invoice) => {
    setLastInvoice(invoice);
  });

  const products = useMemo(
    () =>
      (productsQuery.data?.rows ?? []).filter(
        (item) => item.status === "active",
      ),
    [productsQuery.data],
  );
  const variants = useMemo(
    () => variantsQuery.data?.rows ?? [],
    [variantsQuery.data],
  );
  const priceEntries = useMemo(
    () => priceEntriesQuery.data?.rows ?? [],
    [priceEntriesQuery.data],
  );
  const priceLists = useMemo(
    () => priceListsQuery.data?.rows ?? [],
    [priceListsQuery.data],
  );
  const taxRates = useMemo(
    () => taxRatesQuery.data?.rows ?? [],
    [taxRatesQuery.data],
  );
  const hsnCodes = useMemo(
    () => hsnCodesQuery.data?.rows ?? [],
    [hsnCodesQuery.data],
  );
  const units = useMemo(() => unitsQuery.data?.rows ?? [], [unitsQuery.data]);
  const batches = useMemo(
    () => batchesQuery.data?.rows ?? [],
    [batchesQuery.data],
  );
  const accountsCustomers = useMemo(
    () => customersQuery.data?.rows ?? [],
    [customersQuery.data],
  );

  const existingCustomer = useMemo(() => {
    if (!phoneKey(phone)) return undefined;
    return accountsCustomers.find(
      (item) =>
        item.status === "active" && phoneKey(item.phone) === phoneKey(phone),
    );
  }, [accountsCustomers, phone]);

  const defaultPriceList = useMemo(
    () => priceLists.find((item) => item.isDefault) ?? priceLists[0] ?? null,
    [priceLists],
  );
  // Existing customers keep their price list, like the posted bill does.
  const effectivePriceList = useMemo(
    () =>
      priceLists.find((item) => item.id === existingCustomer?.priceListId) ??
      defaultPriceList,
    [defaultPriceList, existingCustomer, priceLists],
  );
  const taxInclusive = effectivePriceList?.taxInclusive ?? false;

  const companyStateCode = company?.gstin?.slice(0, 2) ?? "32";
  const supplyType = determineSupplyType(
    companyStateCode,
    existingCustomer?.stateCode ?? companyStateCode,
  );

  const resolvedRows = rows.map((row) => {
    const product = products.find((item) => item.id === row.productId);
    const variant = product
      ? variants.find(
          (item) => item.productId === product.id && item.status === "active",
        )
      : undefined;
    const priceEntry = priceEntries.find(
      (item) =>
        item.variantId === variant?.id &&
        item.priceListId === effectivePriceList?.id,
    );
    // GST is calculated from the HSN master, not from the product row.
    const hsn = hsnCodes.find((item) => item.code === product?.hsnCode);
    const tax = taxRates.find(
      (item) => item.id === (hsn?.defaultTaxId ?? product?.taxId),
    );
    const batch =
      product?.trackBatch && variant
        ? batches.find((item) => item.variantId === variant.id)
        : undefined;
    const quantity = Number(row.quantity);
    const discountPct = product ? discountPercentForHsn(product.hsnCode) : 0;
    const unitSymbol =
      units.find((item) => item.id === product?.saleUnit)?.symbol ??
      product?.saleUnit ??
      "";
    let line: SalesLine | null = null;
    if (
      product &&
      variant &&
      tax &&
      priceEntry &&
      effectivePriceList &&
      Number.isFinite(quantity) &&
      quantity > 0
    ) {
      line = calculateLine(
        {
          variantId: variant.id,
          description: product.name,
          hsnCode: product.hsnCode,
          quantity,
          unit: product.saleUnit,
          rate: priceEntry.price,
          priceListSource: effectivePriceList.id,
          discountType: "percent",
          discountValue: discountPct,
          taxRate: tax,
          taxInclusive,
          taxId: tax.id,
        },
        supplyType,
      );
    }
    return {
      row,
      product,
      variant,
      priceEntry,
      tax,
      batch,
      quantity,
      unitSymbol,
      discountPct,
      line,
    };
  });

  const lines = resolvedRows
    .map((item) => item.line)
    .filter((line): line is SalesLine => Boolean(line));
  const billable =
    resolvedRows.length > 0 &&
    lines.length === resolvedRows.length &&
    Boolean(effectivePriceList);
  const totals = billable ? calculateDocument(lines) : null;

  const phoneValid = phone.replace(/\D/g, "").length >= 10;
  const emailValid =
    email.trim() === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const discountAllowed = resolvedRows.every(
    (item) =>
      maxDiscountPct === undefined || item.discountPct <= maxDiscountPct,
  );
  const busy = createCustomer.isPending || createSale.isPending;

  const employeeAddress = [
    branch?.name,
    branch?.address,
    branch?.district,
    branch?.pincode,
  ]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
    .reduce<string[]>((parts, part) => {
      const seen = parts.join(" ").toLowerCase().includes(part.toLowerCase());
      return seen ? parts : [...parts, part];
    }, [])
    .join(", ");

  const stepValid = [
    Boolean(user) && customerName.trim().length > 1 && phoneValid && emailValid,
    Boolean(canBill && effectiveBranchId && totals && discountAllowed),
    Boolean(effectiveBranchId && customerAddress.trim().length > 3 && !busy),
  ];

  function addRow() {
    setRows((current) => [
      ...current,
      {
        key: Math.max(...current.map((item) => item.key)) + 1,
        productId: "",
        quantity: "1",
      },
    ]);
  }

  function removeRow(key: number) {
    setRows((current) => current.filter((item) => item.key !== key));
  }

  function updateRow(key: number, patch: Partial<BillRow>) {
    setRows((current) =>
      current.map((item) => (item.key === key ? { ...item, ...patch } : item)),
    );
  }

  function handleNext() {
    if (busy || !stepValid[step]) return;
    if (step < steps.length - 1) {
      // Carry an existing customer's saved billing address into the last step.
      if (step === 1 && !customerAddress.trim()) {
        setCustomerAddress(existingCustomer?.billingAddress ?? "");
      }
      setStep(step + 1);
      return;
    }
    void confirmInvoice();
  }

  async function confirmInvoice() {
    if (!totals || !effectiveBranchId || !billable) return;
    let customerId = existingCustomer?.id;
    try {
      if (!customerId) {
        const created = await createCustomer.mutateAsync({
          code: newCustomerCode(),
          name: customerName.trim(),
          legalName: customerName.trim(),
          type: "retail",
          phone: phone.trim(),
          ...(email.trim() ? { email: email.trim() } : {}),
          billingAddress: customerAddress.trim(),
          shippingAddresses: shippingAddress.trim()
            ? [shippingAddress.trim()]
            : [],
          state: branch?.state ?? "Kerala",
          stateCode: companyStateCode,
          priceListId: defaultPriceList?.id ?? "",
          creditLimit: 0,
          creditDays: 0,
          creditHold: false,
          riskRating: "low",
          tags: [],
          status: "active",
          companyId: scope.companyId ?? "",
          branchId: effectiveBranchId,
        } satisfies Omit<Customer, "id">);
        customerId = created.id;
      }
      createSale.mutate(
        {
          customerId,
          lines: resolvedRows.map((item) => ({
            variantId: item.variant!.id,
            ...(item.batch ? { batchId: item.batch.id } : {}),
            quantity: item.quantity,
            unit: item.product!.saleUnit,
          })),
          paymentMode: "cash",
          amountReceived: totals.grandTotal,
          ...(shippingAddress.trim()
            ? { notes: `Ship to: ${shippingAddress.trim()}` }
            : {}),
        },
        { ...scope, branchId: effectiveBranchId },
      );
    } catch {
      // The mutation state carries the error message.
    }
  }

  function newBill() {
    setLastInvoice(null);
    setStarted(true);
    setStep(0);
    setCustomerName("");
    setPhone("");
    setEmail("");
    setCustomerAddress("");
    setShippingAddress("");
    setRows([{ key: 1, productId: "", quantity: "1" }]);
  }

  if (lastInvoice) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Customer onboarding"
          description="Billed by & customer details, billing, then billing address. The last step creates the invoice."
        />
        <Card>
          <CardHeader>
            <CardTitle>Invoice created</CardTitle>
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
            <p className="text-muted-foreground text-sm">
              Inventory has been updated and the dashboard will refresh with
              this bill.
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
                    customerName: existingCustomer?.name ?? customerName.trim(),
                    customerGstin: existingCustomer?.gstin,
                  })
                }
              >
                Download GST Invoice PDF
              </Button>
              <Button onClick={newBill}>New bill</Button>
            </div>
          </CardContent>
        </Card>
        <BillsList />
      </div>
    );
  }

  const summaries = [
    user
      ? `${user.name} · ${customerName.trim() || "—"} · ${phone.trim() || "—"}`
      : "",
    totals
      ? `${resolvedRows.length} product${resolvedRows.length === 1 ? "" : "s"} · ${formatINR(totals.grandTotal)}`
      : "",
    `${customerAddress.trim() || "—"}`,
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customer onboarding"
        description={`One New bill button opens billed by & customer details, billing, then billing address. · ${branch?.name ?? ""} · discount ${
          maxDiscountPct === undefined
            ? "unlimited (admin)"
            : `capped at ${maxDiscountPct}%`
        }`}
      />

      {!started ? (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-4 py-6">
            <p className="text-muted-foreground max-w-xl text-sm">
              Raise a bill in three steps: billed by & customer details,
              billing, then the billing address. Inventory and dashboard data
              update when the invoice is created.
            </p>
            <Button onClick={newBill} disabled={!canBill || !effectiveBranchId}>
              <icons.Plus className="mr-2 size-4" aria-hidden="true" />
              New bill
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            {steps.map((title, index) => {
              const open = step === index;
              const complete = step > index;
              return (
                <section
                  key={title}
                  className="border-b last:border-b-0"
                  aria-labelledby={`onboarding-step-${index}`}
                >
                  <button
                    type="button"
                    id={`onboarding-step-${index}`}
                    aria-expanded={open}
                    aria-controls={`onboarding-panel-${index}`}
                    onClick={() => setStep(index)}
                    className="hover:bg-muted/40 flex w-full items-center justify-between gap-3 px-4 py-4 text-left transition-colors sm:px-6"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                          complete
                            ? "bg-success-soft text-success"
                            : open
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-muted-foreground"
                        }`}
                        aria-hidden="true"
                      >
                        {complete ? (
                          <icons.Check className="size-4" />
                        ) : (
                          index + 1
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold">
                          {title}
                        </span>
                        {complete && summaries[index] ? (
                          <span className="text-muted-foreground block truncate text-xs">
                            {summaries[index]}
                          </span>
                        ) : null}
                      </span>
                    </span>
                    <span className="text-muted-foreground flex shrink-0 items-center gap-1 text-xs">
                      {open ? "Open" : complete ? "Done" : "Pending"}
                      <icons.ChevronDown
                        className={`size-4 transition-transform ${
                          open ? "rotate-180" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </span>
                  </button>

                  {open ? (
                    <div
                      id={`onboarding-panel-${index}`}
                      role="region"
                      aria-labelledby={`onboarding-step-${index}`}
                      className="px-4 pb-5 sm:px-6"
                    >
                      {index === 0 ? (
                        <div className="space-y-4">
                          <div className="space-y-3">
                            <p className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                              Billed by
                            </p>
                            <div className="grid gap-3 sm:grid-cols-3">
                              <AutoField
                                id="billed-employee-id"
                                label="Employee ID"
                                value={user?.id ?? ""}
                              />
                              <AutoField
                                id="billed-employee-name"
                                label="Employee name"
                                value={user?.name ?? ""}
                              />
                              <AutoField
                                id="billed-location"
                                label="Location (branch)"
                                value={branch?.name ?? ""}
                              />
                            </div>
                            <p className="text-muted-foreground text-xs">
                              Auto from the logged-in user and their branch.
                            </p>
                          </div>

                          <Separator />

                          <div className="space-y-3">
                            <p className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                              Customer details
                            </p>
                            <div className="grid gap-3 sm:grid-cols-2">
                              <div>
                                <Label htmlFor="onboarding-customer-name">
                                  Customer name *
                                </Label>
                                <Input
                                  id="onboarding-customer-name"
                                  value={customerName}
                                  onChange={(event) =>
                                    setCustomerName(event.target.value)
                                  }
                                  autoComplete="name"
                                  required
                                />
                              </div>
                              <div>
                                <Label htmlFor="onboarding-phone">
                                  Phone number *
                                </Label>
                                <Input
                                  id="onboarding-phone"
                                  value={phone}
                                  onChange={(event) =>
                                    setPhone(event.target.value)
                                  }
                                  inputMode="tel"
                                  autoComplete="tel"
                                  required
                                />
                              </div>
                              <div className="sm:col-span-2">
                                <Label htmlFor="onboarding-email">
                                  Email (optional)
                                </Label>
                                <Input
                                  id="onboarding-email"
                                  type="email"
                                  value={email}
                                  onChange={(event) =>
                                    setEmail(event.target.value)
                                  }
                                  autoComplete="email"
                                />
                              </div>
                            </div>
                            {existingCustomer ? (
                              <p className="text-muted-foreground text-xs">
                                Existing customer found for this phone:{" "}
                                {existingCustomer.name} ({existingCustomer.code}
                                ). The bill will use that record.
                              </p>
                            ) : null}
                            {!phoneValid && phone ? (
                              <p className="text-destructive text-xs">
                                Enter a phone number with at least 10 digits.
                              </p>
                            ) : null}
                            {!emailValid ? (
                              <p className="text-destructive text-xs">
                                Enter a valid email address or leave it blank.
                              </p>
                            ) : null}
                          </div>
                        </div>
                      ) : null}

                      {index === 1 ? (
                        <div className="space-y-4">
                          {resolvedRows.map((item, position) => (
                            <div
                              key={item.row.key}
                              className="space-y-3 rounded-2xl border p-3"
                            >
                              <div className="flex items-center justify-between">
                                <p className="text-sm font-medium">
                                  Product {position + 1}
                                </p>
                                {rows.length > 1 ? (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => removeRow(item.row.key)}
                                  >
                                    <icons.Trash2
                                      className="mr-1 size-4"
                                      aria-hidden="true"
                                    />
                                    Remove
                                  </Button>
                                ) : null}
                              </div>
                              <div>
                                <Label
                                  htmlFor={`onboarding-product-${item.row.key}`}
                                >
                                  Product name *
                                </Label>
                                <select
                                  id={`onboarding-product-${item.row.key}`}
                                  className={selectClass}
                                  value={item.row.productId}
                                  required
                                  onChange={(event) =>
                                    updateRow(item.row.key, {
                                      productId: event.target.value,
                                    })
                                  }
                                >
                                  <option value="">Select product</option>
                                  {products.map((product) => (
                                    <option key={product.id} value={product.id}>
                                      {product.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                <AutoField
                                  id={`onboarding-type-${item.row.key}`}
                                  label="Type"
                                  value={item.product?.productType ?? "—"}
                                />
                                <div>
                                  <Label
                                    htmlFor={`onboarding-quantity-${item.row.key}`}
                                  >
                                    Quantity *{" "}
                                    {item.unitSymbol
                                      ? `(${item.unitSymbol})`
                                      : ""}
                                  </Label>
                                  <Input
                                    id={`onboarding-quantity-${item.row.key}`}
                                    type="number"
                                    min="0.01"
                                    step="any"
                                    value={item.row.quantity}
                                    onChange={(event) =>
                                      updateRow(item.row.key, {
                                        quantity: event.target.value,
                                      })
                                    }
                                    required
                                  />
                                </div>
                                <AutoField
                                  id={`onboarding-price-${item.row.key}`}
                                  label="Price"
                                  value={
                                    item.priceEntry
                                      ? formatINR(item.priceEntry.price)
                                      : "—"
                                  }
                                />
                                <AutoField
                                  id={`onboarding-hsn-${item.row.key}`}
                                  label="HSN number"
                                  value={item.product?.hsnCode ?? "—"}
                                />
                                <AutoField
                                  id={`onboarding-gst-${item.row.key}`}
                                  label="GST"
                                  value={
                                    item.tax
                                      ? `${item.tax.gstPercent}% ${taxInclusive ? "(included)" : "(extra)"}`
                                      : "—"
                                  }
                                />
                                <AutoField
                                  id={`onboarding-discount-${item.row.key}`}
                                  label="Discount"
                                  value={`${item.discountPct}%`}
                                />
                                <AutoField
                                  id={`onboarding-total-${item.row.key}`}
                                  label="Line total"
                                  value={
                                    item.line
                                      ? formatINR(item.line.lineTotal)
                                      : "—"
                                  }
                                />
                              </div>
                              {item.product && !item.priceEntry ? (
                                <p className="text-destructive text-xs">
                                  No price entry in the price list for this
                                  product.
                                </p>
                              ) : null}
                              {item.product?.trackBatch && !item.batch ? (
                                <p className="text-destructive text-xs">
                                  No shade lot is available for this product.
                                </p>
                              ) : null}
                            </div>
                          ))}

                          <Button variant="outline" onClick={addRow}>
                            <icons.Plus
                              className="mr-2 size-4"
                              aria-hidden="true"
                            />
                            Add product
                          </Button>

                          {!discountAllowed ? (
                            <p className="text-destructive text-sm">
                              A product discount exceeds your {maxDiscountPct}%
                              limit.
                            </p>
                          ) : null}

                          {totals ? (
                            <div className="rounded-2xl border p-4">
                              <Total label="Subtotal" value={totals.subtotal} />
                              <Total
                                label="Discount"
                                value={-totals.discount}
                              />
                              <Total
                                label="Taxable value"
                                value={totals.taxableValue}
                              />
                              {supplyType === "intra-state" ? (
                                <>
                                  <Total label="CGST" value={totals.cgst} />
                                  <Total label="SGST" value={totals.sgst} />
                                </>
                              ) : (
                                <Total label="IGST" value={totals.igst} />
                              )}
                              <Total
                                label="GST total"
                                value={
                                  totals.cgst +
                                  totals.sgst +
                                  totals.igst +
                                  totals.cess
                                }
                              />
                              <Total
                                label="Round off"
                                value={totals.roundOff}
                              />
                              <Separator className="my-2" />
                              <Total
                                label="Total"
                                value={totals.grandTotal}
                                strong
                              />
                              <p className="text-muted-foreground mt-1 text-xs">
                                {totals.amountInWords}
                              </p>
                            </div>
                          ) : null}

                          {createCustomer.error ? (
                            <p className="text-destructive text-sm">
                              {createCustomer.error instanceof Error
                                ? createCustomer.error.message
                                : "The customer could not be saved."}
                            </p>
                          ) : null}
                          {createSale.error ? (
                            <p className="text-destructive text-sm">
                              {createSale.error instanceof Error
                                ? createSale.error.message
                                : "The invoice could not be created."}
                            </p>
                          ) : null}
                        </div>
                      ) : null}

                      {index === 2 ? (
                        <div className="space-y-4">
                          <div>
                            <Label htmlFor="onboarding-employee-address">
                              Employee billing address
                            </Label>
                            <textarea
                              id="onboarding-employee-address"
                              rows={3}
                              readOnly
                              disabled
                              value={employeeAddress || "—"}
                              className="border-border bg-muted/40 w-full rounded-2xl border px-3 py-2 text-sm outline-none"
                            />
                            <p className="text-muted-foreground mt-1 text-xs">
                              Auto from the branch of the logged-in user.
                            </p>
                          </div>
                          <div>
                            <Label htmlFor="onboarding-customer-address">
                              Customer billing address *
                            </Label>
                            <textarea
                              id="onboarding-customer-address"
                              rows={3}
                              required
                              value={customerAddress}
                              placeholder="Door no, street, city, state, PIN"
                              onChange={(event) =>
                                setCustomerAddress(event.target.value)
                              }
                              className={areaClass}
                            />
                            {customerAddress.trim().length <= 3 ? (
                              <p className="text-destructive mt-1 text-xs">
                                Enter the billing address of the customer to
                                print on the invoice.
                              </p>
                            ) : null}
                          </div>
                          <div>
                            <Label htmlFor="onboarding-shipping-address">
                              Shipping address (optional)
                            </Label>
                            <textarea
                              id="onboarding-shipping-address"
                              rows={3}
                              value={shippingAddress}
                              placeholder="Left blank, the invoice ships to the billing address"
                              onChange={(event) =>
                                setShippingAddress(event.target.value)
                              }
                              className={areaClass}
                            />
                          </div>
                        </div>
                      ) : null}

                      <div className="mt-4 flex items-center justify-end gap-3">
                        <Button
                          onClick={handleNext}
                          disabled={busy || !stepValid[step]}
                        >
                          {busy
                            ? "Saving…"
                            : index === steps.length - 1
                              ? "Create invoice"
                              : "Next"}
                        </Button>
                      </div>
                      {index === steps.length - 1 ? (
                        <p className="text-muted-foreground mt-2 text-right text-xs">
                          Create invoice confirms the bill: inventory is updated
                          and dashboard data is refreshed.
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </section>
              );
            })}
          </CardContent>
        </Card>
      )}

      <BillsList />
    </div>
  );
}
