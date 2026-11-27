"use client";
import { useMemo } from "react";
import {
  columns,
  computedMoneyColumn,
  moneyColumn,
} from "@/components/shared/columns";
import {
  ListScreen,
  ModuleScreen,
  listPage,
  useServerTable,
} from "@/components/shared/module-screen";
import {
  AttentionCard,
  StatCard,
  StatGrid,
} from "@/components/shared/stat-card";
import { Button, Card, CardContent } from "@/components/ui/primitives";
import {
  useGoodsReceipts,
  usePurchaseOrders,
  usePurchaseReturns,
  useRequisitions,
  useSupplierBills,
  useSuppliers,
} from "@/hooks/use-purchasing";
import { usePermission } from "@/components/shared/can";
import { messages } from "@/lib/messages";
import { countWhere, sumBy } from "@/lib/collections";
import { formatINR } from "@/lib/formatters";
import type {
  GoodsReceipt,
  PurchaseOrder,
  PurchaseReturn,
  PurchaseRequisition,
  Supplier,
  SupplierBill,
} from "@/types/purchasing";
type Mode =
  | "purchase"
  | "suppliers"
  | "requisitions"
  | "purchase-orders"
  | "goods-receipt"
  | "supplier-bills"
  | "purchase-returns"
  | "supplier-prices"
  | "reorder";
const titles: Record<Mode, string> = {
  purchase: "Purchase overview",
  suppliers: "Suppliers",
  requisitions: "Purchase requisitions",
  "purchase-orders": "Purchase orders",
  "goods-receipt": "Goods receipt",
  "supplier-bills": "Supplier bills",
  "purchase-returns": "Purchase returns",
  "supplier-prices": "Supplier price lists",
  reorder: "Reorder assistant",
};
function Overview() {
  const orders = usePurchaseOrders({ pageSize: 1000 });
  const bills = useSupplierBills({ pageSize: 1000 });
  const canCost = usePermission("purchase:viewCost");
  const orderRows = orders.data?.rows ?? [];
  const billRows = bills.data?.rows ?? [];
  const openValue = sumBy(
    orderRows.filter(
      (order) => !["closed", "cancelled", "received"].includes(order.status),
    ),
    orderValue,
  );
  const billTotalWhere = (test: (bill: SupplierBill) => boolean) =>
    sumBy(billRows.filter(test), (bill) => bill.totals.grandTotal);
  return (
    <ModuleScreen
      title={titles.purchase}
      description="Open purchasing commitments, receipts and supplier bills."
      query={orders}
    >
      <StatGrid>
        <StatCard
          label="Open PO value"
          value={canCost ? formatINR(openValue) : messages.common.restricted}
          delta="Open commitments"
          detail="Current scope"
          icon="ShoppingCart"
          featured={canCost}
        />
        <StatCard
          label="Pending deliveries"
          value={String(
            countWhere(
              orderRows,
              (order) =>
                order.status === "sent" ||
                order.status === "partially-received",
            ),
          )}
          delta="In progress"
          detail="Purchase orders"
          icon="Truck"
        />
        <StatCard
          label="Bills due this week"
          value={formatINR(
            billTotalWhere(
              (bill) =>
                bill.paymentStatus === "unpaid" ||
                bill.paymentStatus === "overdue",
            ),
          )}
          delta="Unpaid"
          detail="Supplier bills"
          icon="Receipt"
          tone="warning"
        />
        <StatCard
          label="Overdue payables"
          value={formatINR(
            billTotalWhere((bill) => bill.paymentStatus === "overdue"),
          )}
          delta="Attention"
          detail="Phase 6 ledger extends this"
          icon="AlertTriangle"
          tone="neutral"
        />
      </StatGrid>
      <AttentionCard
        items={[
          {
            label: "Price variances",
            value: countWhere(
              billRows,
              (bill) => bill.matchStatus === "price-variance",
            ),
          },
          {
            label: "Pending approvals",
            value: countWhere(
              orderRows,
              (order) => order.status === "pending-approval",
            ),
          },
          {
            label: "Unbilled receipts",
            value: countWhere(
              orderRows,
              (order) => order.status === "partially-received",
            ),
          },
        ]}
      />
    </ModuleScreen>
  );
}
const Suppliers = listPage({
  title: titles.suppliers,
  description:
    "Supplier master, indicative rating and price-list relationships.",
  action: { label: "New supplier", permission: "suppliers:edit" },
  useRows: useSuppliers,
  columns: columns<Supplier>(
    ["code", "Code"],
    ["name", "Supplier"],
    ["type", "Type"],
    ["state", "State"],
    ["paymentTerms", "Terms"],
    ["leadTimeDays", "Lead time"],
    ["rating", "Indicative rating"],
    ["status", "Status"],
  ),
});
const Requisitions = listPage({
  title: titles.requisitions,
  description: "Manual and reorder-alert requisitions. Approval is a stub.",
  action: { label: "New requisition", permission: "requisitions:create" },
  useRows: useRequisitions,
  columns: columns<PurchaseRequisition>(
    ["prNo", "PR"],
    ["source", "Source"],
    ["requestedBy", "Requested by"],
    ["status", "Status"],
  ),
});
const orderValue = (order: PurchaseOrder) =>
  sumBy(order.lines, (line) => line.orderedQty * line.rate);
const PurchaseOrders = listPage({
  title: titles["purchase-orders"],
  description: "Purchase commitments, approvals stub and receipt progress.",
  action: { label: "New purchase order", permission: "purchaseOrders:create" },
  useRows: usePurchaseOrders,
  columns: columns<PurchaseOrder>(
    ["poNo", "PO"],
    ["supplierId", "Supplier"],
    ["expectedDate", "Expected"],
    ["status", "Status"],
    ["approvalRequired", "Approval stub"],
    computedMoneyColumn("value", "Value", orderValue, "purchase:viewCost"),
  ),
});
const GoodsReceipts = listPage({
  title: titles["goods-receipt"],
  description:
    "Warehouse-friendly receipt capture with batch, shade, serial and landed-cost fields.",
  action: { label: "Receive goods", permission: "grn:create" },
  useRows: useGoodsReceipts,
  columns: columns<GoodsReceipt>(
    ["grnNo", "GRN"],
    ["poId", "PO"],
    ["supplierId", "Supplier"],
    ["receivedAt", "Received"],
    ["status", "Status"],
    ["inspection.status", "Inspection"],
  ),
});
const billColumns = columns<SupplierBill>(
  ["billNo", "Bill"],
  ["supplierInvoiceNo", "Supplier invoice"],
  ["supplierId", "Supplier"],
  ["status", "Status"],
  ["paymentStatus", "Payment"],
  ["matchStatus", "3-way match"],
);
const billTotal = moneyColumn<SupplierBill>("totals.grandTotal", "Total");
function SupplierBills() {
  const table = useServerTable();
  const query = useSupplierBills(table.options);
  const canCost = usePermission("purchase:viewCost");
  const shown = useMemo(
    () => (canCost ? [...billColumns, billTotal] : billColumns),
    [canCost],
  );
  return (
    <ListScreen
      title={titles["supplier-bills"]}
      description="Supplier bills with 3-way match, ITC and minimal payments."
      action={{ label: "New supplier bill", permission: "bills:create" }}
      query={query}
      table={table}
      columns={shown}
    />
  );
}
const Returns = listPage({
  title: titles["purchase-returns"],
  description:
    "Purchase returns and debit notes with controlled stock reversal.",
  action: {
    label: "New purchase return",
    permission: "purchaseReturns:create",
  },
  useRows: usePurchaseReturns,
  columns: columns<PurchaseReturn>(
    ["debitNoteNo", "Debit note"],
    ["supplierId", "Supplier"],
    ["reason", "Reason"],
    ["settlementMode", "Settlement"],
    ["status", "Status"],
  ),
});
function Simple({ mode }: { mode: "supplier-prices" | "reorder" }) {
  return (
    <ModuleScreen
      title={titles[mode]}
      description={
        mode === "reorder"
          ? "Indicative reorder suggestions from inventory rules and recent sales."
          : "Supplier price comparison with effective dates and margin preview."
      }
    >
      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground">
            This purchasing workspace is mock-backed. Apply-to-PO and Phase 6
            payables integrations remain explicit extension points.
          </p>
          <Button className="mt-4">Create purchase order</Button>
        </CardContent>
      </Card>
    </ModuleScreen>
  );
}
export function PurchasingPage({ mode }: { mode: Mode }) {
  if (mode === "purchase") return <Overview />;
  if (mode === "suppliers") return <Suppliers />;
  if (mode === "requisitions") return <Requisitions />;
  if (mode === "purchase-orders") return <PurchaseOrders />;
  if (mode === "goods-receipt") return <GoodsReceipts />;
  if (mode === "supplier-bills") return <SupplierBills />;
  if (mode === "purchase-returns") return <Returns />;
  return <Simple mode={mode as "supplier-prices" | "reorder"} />;
}
