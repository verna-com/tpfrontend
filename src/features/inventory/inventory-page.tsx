"use client";
import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { columns, moneyColumn } from "@/components/shared/columns";
import { DataTable } from "@/components/shared/data-table";
import { ModuleScreen, listPage } from "@/components/shared/module-screen";
import { StatCard, StatGrid } from "@/components/shared/stat-card";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";
import {
  StockAdjustmentDialog,
  ThresholdEditDialog,
} from "@/features/inventory/stock-workflows";
import {
  useLocations,
  useStockBalances,
  useStockLedger,
} from "@/hooks/use-inventory";
import { usePermission } from "@/components/shared/can";
import { useEffectiveDemoUser } from "@/hooks/use-org-context";
import { countWhere, sumBy } from "@/lib/collections";
import { formatCount, formatDate, formatINR } from "@/lib/formatters";
import type { StockBalance, StockMovement } from "@/types/inventory";

type StockStatus = "in-stock" | "low" | "out-of-stock";
const statusMeta: Record<
  StockStatus,
  { label: string; variant: "success" | "warning" | "danger" }
> = {
  "in-stock": { label: "In", variant: "success" },
  low: { label: "Low", variant: "warning" },
  "out-of-stock": { label: "Out", variant: "danger" },
};

type InventoryRow = StockBalance & {
  sku: string;
  name: string;
  location: string;
  status: StockStatus;
};
type Mode = "overview" | "ledger" | "alerts" | "reports";
const titles: Record<Mode, string> = {
  overview: "Stock overview",
  ledger: "Stock ledger",
  alerts: "Low-stock alerts",
  reports: "Stock reports",
};

/** PDF 2 §4: the purchase threshold drives the status — In / Low / Out. */
const stockStatus = (
  onHand: number,
  purchaseThreshold?: number,
): StockStatus =>
  onHand <= 0
    ? "out-of-stock"
    : purchaseThreshold !== undefined && onHand <= purchaseThreshold
      ? "low"
      : "in-stock";

/** Only sellable locations (main store) — damaged/transit bays stay in the ledger. */
function sellableLocationIds(
  rows: { id: string; isSellable: boolean }[],
): Set<string> {
  return new Set(rows.filter((item) => item.isSellable).map((item) => item.id));
}

/**
 * PDF 2 §4 simplified balances: sellable locations only, one row per variant ×
 * location with In qty / Out qty / purchase threshold / last updated and the
 * derived In/Low/Out status. Current stock = In − Out.
 */
function useSimplifiedBalances() {
  const balances = useStockBalances({
    pageSize: 5000,
    filters: { includeZero: true },
  });
  const locations = useLocations({ pageSize: 500 });
  const sellable = sellableLocationIds(locations.data?.rows ?? []);
  const locationName = new Map(
    (locations.data?.rows ?? []).map((item) => [item.id, item.name]),
  );
  const rows: InventoryRow[] = (balances.data?.rows ?? [])
    .filter(
      (balance) => Boolean(locations.data) && sellable.has(balance.locationId),
    )
    .map((balance) => ({
      ...balance,
      sku: balance.sku ?? balance.variantId,
      name: balance.productName ?? "Unknown variant",
      location: locationName.get(balance.locationId) ?? balance.locationId,
      status: stockStatus(balance.onHand, balance.purchaseThreshold),
    }));
  return { balances, rows };
}

const balanceColumns = columns<InventoryRow>(
  ["sku", "SKU"],
  ["name", "Product"],
  ["location", "Location"],
  {
    accessorKey: "inQty",
    header: "In qty",
    cell: ({ row }) => formatCount(row.original.inQty),
  },
  {
    accessorKey: "outQty",
    header: "Out qty",
    cell: ({ row }) => formatCount(row.original.outQty),
  },
  {
    accessorKey: "onHand",
    header: "Current stock",
    cell: ({ row }) => formatCount(row.original.onHand),
  },
  {
    accessorKey: "purchaseThreshold",
    header: "Purchase threshold",
    cell: ({ row }) =>
      row.original.purchaseThreshold === undefined
        ? "—"
        : formatCount(row.original.purchaseThreshold),
  },
  {
    accessorKey: "lastMovementAt",
    header: "Last updated",
    cell: ({ row }) =>
      row.original.lastMovementAt
        ? formatDate(row.original.lastMovementAt)
        : "—",
  },
  {
    id: "status",
    header: "Status",
    accessorFn: (row) => row.status,
    cell: ({ row }) => {
      const meta = statusMeta[row.original.status];
      return <Badge variant={meta.variant}>{meta.label}</Badge>;
    },
  },
);

function Overview() {
  const { balances, rows } = useSimplifiedBalances();
  const canViewValue = usePermission("stock:viewValue");
  const canAdjust = usePermission("stock:adjust");
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [thresholdTarget, setThresholdTarget] = useState<{
    variantId: string;
    locationId: string;
    name: string;
    currentThreshold?: number;
  } | null>(null);

  const inStock = countWhere(rows, (row) => row.onHand > 0);
  const lowStock = countWhere(rows, (row) => row.status === "low");
  const outOfStock = countWhere(rows, (row) => row.status === "out-of-stock");

  const tableColumns: ColumnDef<InventoryRow>[] = canAdjust
    ? [
        ...balanceColumns,
        {
          id: "actions",
          header: "Threshold",
          enableSorting: false,
          cell: ({ row }) => (
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                setThresholdTarget({
                  variantId: row.original.variantId,
                  locationId: row.original.locationId,
                  name: row.original.name,
                  currentThreshold: row.original.purchaseThreshold,
                })
              }
            >
              Set threshold
            </Button>
          ),
        },
      ]
    : balanceColumns;

  return (
    <ModuleScreen
      title={titles.overview}
      description="Current stock = In − Out. Status follows the purchase threshold: In / Low / Out."
      query={balances}
      action={
        canAdjust
          ? {
              label: "Post stock entry",
              permission: "stock:adjust",
              onClick: () => setAdjustOpen(true),
            }
          : undefined
      }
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
          detail="Sellable locations"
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
          detail="At or below purchase threshold"
          icon="AlertTriangle"
          tone="warning"
        />
        <StatCard
          label="Out-of-stock items"
          value={String(outOfStock)}
          delta="Zero on hand"
          detail="Sellable locations"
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
            columns={tableColumns}
            data={rows}
            getRowId={(row) => `${row.variantId}-${row.locationId}`}
            initialPageSize={100}
          />
        </CardContent>
      </Card>
      <StockAdjustmentDialog open={adjustOpen} onOpenChange={setAdjustOpen} />
      {thresholdTarget ? (
        <ThresholdEditDialog
          key={`${thresholdTarget.variantId}-${thresholdTarget.locationId}`}
          target={thresholdTarget}
          onClose={() => setThresholdTarget(null)}
        />
      ) : null}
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
  const { balances, rows } = useSimplifiedBalances();
  const alerts = rows.filter((row) => row.status !== "in-stock");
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
            data={alerts}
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
