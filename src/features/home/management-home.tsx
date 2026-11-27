"use client";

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
import { icons } from "@/lib/icons";
import { formatINR } from "@/lib/formatters";
import { messages } from "@/lib/messages";
import { useLocaleSettings } from "@/hooks/use-locale-settings";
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

/** Owner, company manager and branch manager: business health for the selected scope. */
export function ManagementHome() {
  const localeSettings = useLocaleSettings();
  const money = (value: number, compact = false) =>
    formatINR(value, compact, localeSettings);
  const { company, isGroupView } = useCompany();
  const { branch } = useBranch();
  const { division } = useDivision();
  const snapshot = useDashboardSnapshot(
    company?.id ?? null,
    branch?.id ?? null,
    division?.id ?? null,
  );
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
          <span className="bg-success-soft text-success inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold">
            <span
              className="bg-success size-1.5 rounded-full"
              aria-hidden="true"
            />
            {messages.dashboard.systemsReady}
          </span>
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

      {data &&
      can("stock:view") &&
      (data.lowStock > 0 || data.outOfStock > 0) ? (
        <Card
          role="alert"
          className="border-warning/40 bg-warning/5 mt-4 flex flex-wrap items-center justify-between gap-3 p-4"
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
    </div>
  );
}
