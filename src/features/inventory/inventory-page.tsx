"use client";
import { useMemo } from "react";
import { columns, moneyColumn } from "@/components/shared/columns";
import { DataTable } from "@/components/shared/data-table";
import { ModuleScreen, listPage } from "@/components/shared/module-screen";
import { StatCard, StatGrid } from "@/components/shared/stat-card";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";
import { useStockBalances, useStockLedger } from "@/hooks/use-inventory";
import { usePermission } from "@/components/shared/can";
import { useEffectiveDemoUser } from "@/hooks/use-org-context";
import { countWhere, sumBy } from "@/lib/collections";
import { formatINR, formatQty } from "@/lib/formatters";
import type { StockBalance, StockMovement } from "@/types/inventory";

type InventoryRow = StockBalance & {
  sku: string;
  name: string;
  location: string;
};
type Mode = "overview" | "ledger" | "alerts" | "reports";
const titles: Record<Mode, string> = {
  overview: "Stock overview",
  ledger: "Stock ledger",
  alerts: "Low-stock alerts",
  reports: "Stock reports",
};

const stockStatus = (onHand: number) =>
  onHand <= 0 ? "out-of-stock" : onHand < 30 ? "low" : "in-stock";
const balanceColumns = columns<InventoryRow>(
  ["sku", "SKU"],
  ["name", "Product"],
  ["location", "Location"],
  {
    accessorKey: "onHand",
    header: "On hand",
    cell: ({ row }) => formatQty(row.original.onHand, "base"),
  },
  {
    id: "status",
    header: "Status",
    accessorFn: (row) => stockStatus(row.onHand),
  },
);
const valueColumn = moneyColumn<InventoryRow>("valueAtCost", "Value at cost");

function Overview() {
  const balances = useStockBalances({
    pageSize: 5000,
    filters: { includeZero: true },
  });
  const canViewValue = usePermission("stock:viewValue");
  const rows = useMemo<InventoryRow[]>(
    () =>
      (balances.data?.rows ?? []).map((balance) => ({
        ...balance,
        sku: balance.sku ?? balance.variantId,
        name: balance.productName ?? "Unknown variant",
        location: balance.locationId,
      })),
    [balances.data?.rows],
  );
  const shown = useMemo(
    () =>
      canViewValue
        ? [...balanceColumns.slice(0, -1), valueColumn, balanceColumns.at(-1)!]
        : balanceColumns,
    [canViewValue],
  );
  const inStock = countWhere(rows, (row) => row.onHand > 0);
  const lowStock = countWhere(rows, (row) => row.onHand > 0 && row.onHand < 30);
  return (
    <ModuleScreen
      title={titles.overview}
      description="Derived stock balances across your scoped locations."
      query={balances}
    >
      <StatGrid>
        <StatCard
          label="Total stock value"
          value={
            canViewValue
              ? formatINR(sumBy(rows, (row) => row.valueAtCost))
              : "Restricted"
          }
          delta="Ledger derived"
          detail="Current scope"
          icon="CircleDollarSign"
          featured={canViewValue}
        />
        <StatCard
          label="SKUs in stock"
          value={String(inStock)}
          delta="Available"
          detail="Variant × location"
          icon="Boxes"
        />
        <StatCard
          label="Low-stock items"
          value={String(lowStock)}
          delta="Needs attention"
          detail="Below purchase threshold"
          icon="AlertTriangle"
          tone="warning"
        />
        <StatCard
          label="Out-of-stock items"
          value={String(rows.length - inStock)}
          delta="Zero on hand"
          detail="Current scope"
          icon="Package"
          tone="neutral"
        />
      </StatGrid>
      <Card>
        <CardHeader>
          <CardTitle>Inventory balances</CardTitle>
        </CardHeader>
        <CardContent>
          {/* Every balance is on the client for the totals above: page it
              here, and long pages render only the rows in view. */}
          <DataTable
            columns={shown}
            data={rows}
            getRowId={(row) => `${row.variantId}-${row.locationId}`}
            initialPageSize={100}
          />
        </CardContent>
      </Card>
    </ModuleScreen>
  );
}

const Ledger = listPage({
  title: titles.ledger,
  description: "Append-only stock movement history.",
  useRows: useStockLedger,
  columns: columns<StockMovement>(
    ["movementNo", "Movement"],
    ["movementType", "Type"],
    ["variantId", "Variant"],
    ["enteredQuantity", "Entered qty"],
    ["enteredUnit", "Unit"],
    ["quantityBase", "Base qty"],
    moneyColumn("unitCost", "Unit cost", "stock:viewValue"),
    ["createdAt", "Created"],
  ),
});

function Alerts() {
  const balances = useStockBalances({ pageSize: 5000 });
  const rows = useMemo<InventoryRow[]>(
    () =>
      (balances.data?.rows ?? [])
        .filter((balance) => balance.onHand < 30)
        .map((balance) => ({
          ...balance,
          sku: balance.sku ?? balance.variantId,
          name: balance.productName ?? "Unknown variant",
          location: balance.locationId,
        })),
    [balances.data?.rows],
  );
  return (
    <ModuleScreen
      title={titles.alerts}
      description="Items at or below their purchase threshold need a purchase order."
      query={balances}
    >
      <Card>
        <CardHeader>
          <CardTitle>Low and out-of-stock items</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={balanceColumns}
            data={rows}
            getRowId={(row) => `${row.variantId}-${row.locationId}`}
            initialPageSize={100}
          />
        </CardContent>
      </Card>
    </ModuleScreen>
  );
}

function Reports() {
  const query = useStockBalances({ pageSize: 5000 });
  const canViewValue = usePermission("stock:viewValue");
  return (
    <ModuleScreen
      title={titles.reports}
      description="Lightweight valuation and ageing views for inventory operations."
      query={query}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {canViewValue ? (
          <Card>
            <CardHeader>
              <CardTitle>Valuation</CardTitle>
            </CardHeader>
            <CardContent>
              {formatINR(
                sumBy(query.data?.rows ?? [], (row) => row.valueAtCost),
              )}
            </CardContent>
          </Card>
        ) : null}
        <Card>
          <CardHeader>
            <CardTitle>Ageing</CardTitle>
          </CardHeader>
          <CardContent>0–30 / 31–90 / 90+ days</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Damage and breakage</CardTitle>
          </CardHeader>
          <CardContent>Ledger-derived report</CardContent>
        </Card>
      </div>
    </ModuleScreen>
  );
}

export function InventoryPage({ mode = "overview" }: { mode?: Mode }) {
  const { user } = useEffectiveDemoUser();
  if (!user) return null;
  if (mode === "overview") return <Overview />;
  if (mode === "ledger") return <Ledger />;
  if (mode === "alerts") return <Alerts />;
  return <Reports />;
}
