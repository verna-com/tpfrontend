"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { HomeHeader, TabbedPanel } from "@/features/home/home-widgets";
import { LatestInvoicesList } from "@/features/home/management-panels";
import { StatCard } from "@/components/shared/stat-card";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Progress,
  Skeleton,
} from "@/components/ui/primitives";
import { ChartContainer } from "@/components/ui/chart";
import { useCan } from "@/components/shared/can";
import { useBranch, useCompany, useDivision } from "@/hooks/use-org-context";
import { useDashboardSnapshot } from "@/hooks/use-erp-queries";
import { usePurchaseOrders, useSupplierBills } from "@/hooks/use-purchasing";
import { useInvoices } from "@/hooks/use-sales";
import { icons } from "@/lib/icons";
import { messages } from "@/lib/messages";
import { useLocaleSettings, useMoney } from "@/hooks/use-locale-settings";
import type { Permission } from "@/types/domain";

// Recharts is the largest library in the app: load it with the chart.
const IncomeExpenseChart = dynamic(
  () =>
    import("@/features/home/income-expense-chart").then(
      (m) => m.IncomeExpenseChart,
    ),
  { ssr: false, loading: () => <Skeleton className="h-full w-full" /> },
);

// Demo amounts in paise.
const ageingBuckets = [
  { label: messages.dashboard.ageingCurrent, value: 64200000 },
  { label: messages.dashboard.ageingWatch, value: 14600000 },
  { label: messages.dashboard.ageingOverdue, value: 8800000 },
];
const monthlyCollected = 184000000;
const monthlyTarget = 255000000;
const monthNames = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const filterClass =
  "border-border bg-background h-9 rounded-full border px-3 text-xs font-medium";

/** Admin, company manager and branch manager: business health for the selected scope. */
export function ManagementHome() {
  const localeSettings = useLocaleSettings();
  const money = useMoney();
  const { company, isGroupView } = useCompany();
  const { branch, accessibleBranches } = useBranch();
  const { division } = useDivision();
  // TP One Sales Management PDF, Dashboard inputs: View, Period, Month, Year.
  const [salesView, setSalesView] = useState<"sales" | "product">("sales");
  const [period, setPeriod] = useState<"month" | "year">("year");
  const [month, setMonth] = useState(new Date().getMonth());
  const [year, setYear] = useState(new Date().getFullYear());
  const snapshot = useDashboardSnapshot(
    company?.id ?? null,
    branch?.id ?? null,
    division?.id ?? null,
  );
  const posQuery = usePurchaseOrders({ pageSize: 200 });
  const billsQuery = useSupplierBills({ pageSize: 200 });
  const invoicesQuery = useInvoices({ pageSize: 200 });

  const pendingPOs = (posQuery.data?.rows ?? []).filter(
    (p) =>
      p.status !== "closed" &&
      p.status !== "cancelled" &&
      p.status !== "received",
  ).length;
  const unpaidBills = (billsQuery.data?.rows ?? []).filter(
    (b) => b.paymentStatus !== "paid",
  );
  const pendingPayables = unpaidBills.reduce(
    (sum, b) => sum + (b.balanceAmount ?? b.totals.grandTotal),
    0,
  );

  const invoiceRows = useMemo(
    () => invoicesQuery.data?.rows ?? [],
    [invoicesQuery.data],
  );
  const years = useMemo(() => {
    const values = new Set<number>([new Date().getFullYear()]);
    for (const invoice of invoiceRows) {
      if (invoice.postedAt)
        values.add(new Date(invoice.postedAt).getFullYear());
    }
    return [...values].sort((a, b) => b - a);
  }, [invoiceRows]);
  const periodInvoices = useMemo(
    () =>
      invoiceRows.filter((invoice) => {
        if (!invoice.postedAt) return false;
        const posted = new Date(invoice.postedAt);
        if (posted.getFullYear() !== year) return false;
        return period === "year" || posted.getMonth() === month;
      }),
    [invoiceRows, month, period, year],
  );

  const topProducts = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; total: number }>();
    for (const inv of periodInvoices) {
      for (const line of inv.lines) {
        const prev = map.get(line.description) ?? {
          name: line.description,
          qty: 0,
          total: 0,
        };
        prev.qty += line.quantity;
        prev.total += line.lineTotal;
        map.set(line.description, prev);
      }
    }
    return [...map.values()].sort((a, b) => b.total - a.total).slice(0, 4);
  }, [periodInvoices]);

  const latestSales = useMemo(
    () =>
      [...periodInvoices]
        .sort((a, b) => (b.postedAt ?? "").localeCompare(a.postedAt ?? ""))
        .slice(0, 5),
    [periodInvoices],
  );

  const branchSales = useMemo(() => {
    const map = new Map<string, { count: number; total: number }>();
    for (const inv of periodInvoices) {
      const prev = map.get(inv.branchId) ?? { count: 0, total: 0 };
      prev.count += 1;
      prev.total += inv.totals.grandTotal;
      map.set(inv.branchId, prev);
    }
    return accessibleBranches.map((b) => ({
      id: b.id,
      code: b.code,
      name: b.name,
      count: map.get(b.id)?.count ?? 0,
      total: map.get(b.id)?.total ?? 0,
    }));
  }, [accessibleBranches, periodInvoices]);

  const data = snapshot.data;
  const financialState = snapshot.isError ? "—" : undefined;
  const can = useCan();
  // A figure the role has no access to, e.g. payables for a branch manager.
  const figure = (permission: Permission, value: number) =>
    can(permission)
      ? (financialState ?? money(value, true))
      : messages.common.restricted;

  return (
    <div>
      <HomeHeader
        subtitle={
          isGroupView
            ? messages.dashboard.groupOverview
            : messages.dashboard.operationsOverview
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="View"
              className={filterClass}
              value={salesView}
              onChange={(e) =>
                setSalesView(e.target.value as "sales" | "product")
              }
            >
              <option value="sales">Sales-wise</option>
              <option value="product">Product-wise</option>
            </select>
            <select
              aria-label="Period"
              className={filterClass}
              value={period}
              onChange={(e) => setPeriod(e.target.value as "month" | "year")}
            >
              <option value="month">Month</option>
              <option value="year">Year</option>
            </select>
            {period === "month" ? (
              <select
                aria-label="Month"
                className={filterClass}
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
              >
                {monthNames.map((name, index) => (
                  <option key={name} value={index}>
                    {name}
                  </option>
                ))}
              </select>
            ) : null}
            <select
              aria-label="Year"
              className={filterClass}
              value={year}
              required
              onChange={(e) => setYear(Number(e.target.value))}
            >
              {years.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <span className="bg-success-soft text-success inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold">
              <span
                className="bg-success size-1.5 rounded-full"
                aria-hidden="true"
              />
              {messages.dashboard.systemsReady}
            </span>
          </div>
        }
      />

      {snapshot.isError ? (
        <Card
          role="alert"
          className="border-destructive/30 bg-destructive/5 mb-5 flex flex-wrap items-center justify-between gap-3 p-4"
        >
          <p className="text-sm font-medium">
            {messages.service.dashboardError}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void snapshot.refetch()}
          >
            {messages.service.retry}
          </Button>
        </Card>
      ) : null}

      <section
        aria-label={messages.dashboard.businessOverview}
        className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4"
      >
        {snapshot.isLoading && !data ? (
          Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="rounded-card h-40" />
          ))
        ) : (
          <>
            <StatCard
              label={messages.dashboard.todaySales}
              value={figure("sales:view", data?.sales ?? 0)}
              delta="12.8%"
              detail={messages.dashboard.versusLastWeek}
              icon="ArrowUpRight"
              featured
            />
            <StatCard
              label={messages.dashboard.receivables}
              value={figure("receivables:view", data?.receivables ?? 0)}
              delta="6.2%"
              detail={messages.dashboard.versusLastWeek}
              icon="Wallet"
            />
            <StatCard
              label={messages.dashboard.payables}
              value={figure("payables:view", data?.payables ?? 0)}
              delta="3.4%"
              detail={messages.dashboard.versusLastWeek}
              icon="Truck"
            />
            <StatCard
              label={messages.dashboard.stockValue}
              value={figure("stock:viewValue", data?.stockValue ?? 0)}
              delta="8.1%"
              detail={messages.dashboard.versusLastWeek}
              icon="Boxes"
            />
          </>
        )}
      </section>

      {can("stock:view") ? (
        // Keep the alert slot the same height before and after data loads, so
        // the cards below do not move down when the alert appears.
        <div className="mt-4 min-h-14">
          {snapshot.isLoading && !data ? (
            <Skeleton className="h-14 w-full" />
          ) : data && (data.lowStock > 0 || data.outOfStock > 0) ? (
            <Card
              role="alert"
              className="border-warning/40 bg-warning/5 flex flex-wrap items-center justify-between gap-3 p-4"
            >
              <div className="flex items-center gap-2 text-sm font-medium">
                <icons.AlertTriangle
                  className="text-warning size-4 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  {messages.dashboard.lowStockAlert}
                  {": "}
                  <span className="font-semibold tabular-nums">
                    {data.lowStock}
                  </span>{" "}
                  {messages.dashboard.lowStockItems}
                  {data.outOfStock > 0 ? (
                    <>
                      {" · "}
                      <span className="font-semibold tabular-nums">
                        {data.outOfStock}
                      </span>{" "}
                      {messages.dashboard.outOfStockItems}
                    </>
                  ) : null}
                </span>
              </div>
              <Link
                href="/stock/alerts"
                className="bg-primary text-primary-foreground inline-flex items-center rounded-full px-3.5 py-2 text-xs font-semibold transition-colors hover:opacity-90"
              >
                {messages.dashboard.reviewStock}
              </Link>
            </Card>
          ) : null}
        </div>
      ) : null}

      <section className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="surface-lift min-w-0 xl:col-span-2">
          <CardHeader className="gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <CardTitle>{messages.dashboard.incomeExpenses}</CardTitle>
              <CardDescription className="mt-1">
                {messages.dashboard.monthlyMovement} · {localeSettings.currency}
              </CardDescription>
            </div>
            <span className="bg-muted text-muted-foreground w-fit shrink-0 rounded-full px-3 py-1.5 text-xs">
              {messages.dashboard.thisFinancialYear}
            </span>
          </CardHeader>
          <CardContent className="pt-1">
            <ChartContainer
              className="h-[15rem]"
              label={`${messages.dashboard.monthlyChart}, ${localeSettings.currency}`}
            >
              <IncomeExpenseChart data={data?.chart ?? []} />
            </ChartContainer>
          </CardContent>
        </Card>

        <TabbedPanel
          className="min-w-0"
          tabs={[
            {
              id: "invoices",
              label: messages.pages.invoices,
              href: "/invoices",
              content: <LatestInvoicesList />,
            },
            {
              id: "ageing",
              label: messages.pages.ageing,
              href: "/receivables",
              content: (
                <>
                  <div className="flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <p className="text-3xl font-semibold tabular-nums">72%</p>
                      <p className="text-muted-foreground mt-1 text-xs">
                        {messages.dashboard.collectedOnTime}
                      </p>
                    </div>
                    <span className="text-success text-xs font-semibold">
                      {messages.dashboard.collectionMonthChange}
                    </span>
                  </div>
                  <Progress
                    value={72}
                    className="mt-4 h-3"
                    aria-label={`${messages.dashboard.collectedOnTime}: 72%`}
                  />
                  <div className="mt-5 space-y-4">
                    {ageingBuckets.map((item) => (
                      <div
                        key={item.label}
                        className="flex items-center justify-between gap-3 text-sm"
                      >
                        <span className="text-muted-foreground flex min-w-0 items-center gap-2">
                          <span
                            className="bg-accent size-2 rounded-full"
                            aria-hidden="true"
                          />
                          <span className="truncate">{item.label}</span>
                        </span>
                        <span className="shrink-0 font-semibold tabular-nums">
                          {money(item.value, true)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="bg-muted mt-5 rounded-2xl p-3">
                    <p className="text-xs font-medium">
                      {messages.dashboard.monthlyTarget}
                    </p>
                    <div className="text-muted-foreground mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span>
                        {money(monthlyCollected, true)}{" "}
                        {messages.dashboard.collectedAmount}
                      </span>
                      <span>
                        {messages.dashboard.targetAmount}{" "}
                        {money(monthlyTarget, true)}
                      </span>
                    </div>
                    <Progress
                      value={72}
                      className="mt-2 h-2"
                      aria-label={`${messages.dashboard.monthlyTarget}: 72%`}
                    />
                  </div>
                </>
              ),
            },
          ]}
        />
      </section>

      <section className="mt-4 grid gap-4 md:grid-cols-3">
        <Card className="surface-lift">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base">Purchase status</CardTitle>
            {can("purchaseOrders:view") ? (
              <Link
                href="/purchase-orders"
                className="text-brand-ink text-xs font-medium hover:underline"
              >
                View POs
              </Link>
            ) : null}
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Pending POs</span>
              <span className="font-semibold tabular-nums">{pendingPOs}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">
                Unpaid supplier bills
              </span>
              <span className="font-semibold tabular-nums">
                {unpaidBills.length}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Pending payables</span>
              <span className="font-semibold tabular-nums">
                {can("payables:view")
                  ? money(pendingPayables, true)
                  : messages.common.restricted}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="surface-lift">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base">
              {salesView === "product"
                ? "Product-wise sales"
                : "Sales-wise bills"}
            </CardTitle>
            {salesView === "sales" ? (
              can("invoices:view") ? (
                <Link
                  href="/invoices"
                  className="text-brand-ink text-xs font-medium hover:underline"
                >
                  Invoices
                </Link>
              ) : null
            ) : can("products:view") ? (
              <Link
                href="/products"
                className="text-brand-ink text-xs font-medium hover:underline"
              >
                Catalogue
              </Link>
            ) : null}
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            {salesView === "product" ? (
              topProducts.length ? (
                topProducts.map((p) => (
                  <div
                    key={p.name}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="truncate">{p.name}</span>
                    <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
                      {p.qty} · {money(p.total, true)}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-muted-foreground text-xs">
                  No sales lines in the selected period.
                </p>
              )
            ) : latestSales.length ? (
              latestSales.map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="truncate">{inv.invoiceNo}</span>
                  <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
                    {money(inv.totals.grandTotal, true)}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-muted-foreground text-xs">
                No bills in the selected period.
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="surface-lift">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base">Branch comparison</CardTitle>
            {can("reports:view") ? (
              <Link
                href="/reports/sales-register"
                className="text-brand-ink text-xs font-medium hover:underline"
              >
                Sales report
              </Link>
            ) : null}
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            {branchSales.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between gap-2"
              >
                <span className="truncate font-medium">
                  {b.code} · {b.name}
                </span>
                <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
                  {b.count} inv · {money(b.total, true)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
