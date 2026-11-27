"use client";
import Link from "next/link";
import { useMemo } from "react";
import { columns, moneyColumn } from "@/components/shared/columns";
import { DataTable } from "@/components/shared/data-table";
import { ModuleScreen, listPage } from "@/components/shared/module-screen";
import { StatCard, StatGrid } from "@/components/shared/stat-card";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";
import {
  useBatches,
  useSerials,
  useStockBalances,
  useStockCounts,
  useStockLedger,
  useTransfers,
  useReorderRules,
} from "@/hooks/use-inventory";
import { useCan, useCanOpen, usePermission } from "@/components/shared/can";
import { useEffectiveDemoUser } from "@/hooks/use-org-context";
import { countWhere, sumBy } from "@/lib/collections";
import { formatINR, formatQty } from "@/lib/formatters";
import type {
  StockBalance,
  StockMovement,
  StockBatch,
  StockSerial,
  StockTransfer,
  StockCount,
  ReorderRule,
} from "@/types/inventory";
import type { Permission } from "@/types/domain";

type InventoryRow = StockBalance & {
  sku: string;
  name: string;
  location: string;
};
type Mode =
  | "overview"
  | "ledger"
  | "batches"
  | "serials"
  | "transfers"
  | "adjustments"
  | "counts"
  | "alerts"
  | "reports";
const titles: Record<Mode, string> = {
  overview: "Stock overview",
  ledger: "Stock ledger",
  batches: "Batches and shades",
  serials: "Serials and warranty",
  transfers: "Transfers",
  adjustments: "Adjustments",
  counts: "Stock counts",
  alerts: "Reorder and alerts",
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
  ["reserved", "Reserved"],
  ["available", "Available"],
  ["inTransit", "In transit"],
  {
    id: "status",
    header: "Status",
    accessorFn: (row) => stockStatus(row.onHand),
  },
);
const valueColumn = moneyColumn<InventoryRow>("valueAtCost", "Value at cost");

/** Shown only to roles that can both create the document and open its page. */
const stockActions: { href: string; label: string; permission: Permission }[] =
  [
    {
      href: "/transfers",
      label: "New transfer",
      permission: "transfers:create",
    },
    {
      href: "/adjustments",
      label: "New adjustment",
      permission: "adjustments:create",
    },
    {
      href: "/stock/counts",
      label: "Start count",
      permission: "counts:create",
    },
  ];

function Overview() {
  const balances = useStockBalances({
    pageSize: 5000,
    filters: { includeZero: true },
  });
  const canViewValue = usePermission("stock:viewValue");
  const can = useCan();
  const canOpen = useCanOpen();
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
      actions={stockActions
        .filter((item) => can(item.permission) && canOpen(item.href))
        .map((item, index) => (
          <Button
            key={item.href}
            variant={index === 0 ? "default" : "secondary"}
            asChild
          >
            <Link href={item.href}>{item.label}</Link>
          </Button>
        ))}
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
          detail="Below reorder rule"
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
const Batches = listPage({
  title: titles.batches,
  description: "Batch, shade and expiry controls for traceable stock.",
  useRows: useBatches,
  columns: columns<StockBatch>(
    ["batchNo", "Batch"],
    ["variantId", "Variant"],
    ["shadeCode", "Shade"],
    ["lotNo", "Lot"],
    ["receivedDate", "Received"],
    ["expiryDate", "Expiry"],
    ["status", "Status"],
  ),
});
const Serials = listPage({
  title: titles.serials,
  description: "Serial lookup and warranty tracking.",
  useRows: useSerials,
  columns: columns<StockSerial>(
    ["serialNo", "Serial"],
    ["variantId", "Variant"],
    ["locationId", "Location"],
    ["status", "Status"],
    ["warrantyEnd", "Warranty ends"],
  ),
});
const Transfers = listPage({
  title: titles.transfers,
  description:
    "Branch and inter-company transfer lifecycle. Approval is a Phase 8 stub.",
  action: { label: "New transfer", permission: "transfers:create" },
  useRows: useTransfers,
  columns: columns<StockTransfer>(
    ["transferNo", "Transfer"],
    ["fromLocationId", "From"],
    ["toLocationId", "To"],
    ["isInterCompany", "Inter-company"],
    ["status", "Status"],
  ),
});
function Adjustments() {
  const query = useStockBalances({ pageSize: 1 });
  return (
    <ModuleScreen
      title={titles.adjustments}
      description="Post gains, losses, damage and breakage through the stock ledger."
      query={query}
    >
      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground">
            Create an adjustment to post a ledger movement. Approval required is
            shown as a Phase 8 stub when the configured threshold is exceeded.
          </p>
          <Button className="mt-4">Create adjustment</Button>
        </CardContent>
      </Card>
    </ModuleScreen>
  );
}
const Counts = listPage({
  title: titles.counts,
  description: "Cycle counts with blind/open modes and variance review.",
  action: { label: "Start stock count", permission: "counts:create" },
  useRows: useStockCounts,
  columns: columns<StockCount>(
    ["countNo", "Count"],
    ["locationId", "Location"],
    ["scope", "Scope"],
    ["mode", "Mode"],
    ["status", "Status"],
  ),
});
const Alerts = listPage({
  title: titles.alerts,
  description:
    "Reorder rules and inventory alerts. Purchase orders arrive in Phase 5.",
  useRows: useReorderRules,
  columns: columns<ReorderRule>(
    ["variantId", "Variant"],
    ["locationId", "Location"],
    ["minQty", "Min qty"],
    ["reorderLevel", "Reorder level"],
    ["maxQty", "Max qty"],
    ["leadTimeDays", "Lead time"],
  ),
});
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
  if (mode === "batches") return <Batches />;
  if (mode === "serials") return <Serials />;
  if (mode === "transfers") return <Transfers />;
  if (mode === "adjustments") return <Adjustments />;
  if (mode === "counts") return <Counts />;
  if (mode === "alerts") return <Alerts />;
  return <Reports />;
}
