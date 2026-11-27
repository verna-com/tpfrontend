"use client";
import { useMemo } from "react";
import {
  columns,
  computedMoneyColumn,
  moneyColumn,
} from "@/components/shared/columns";
import {
  ListScreen,
  listPage,
  useServerTable,
} from "@/components/shared/module-screen";
import {
  useGoodsReceipts,
  usePurchaseOrders,
  usePurchaseReturns,
  useSupplierBills,
  useSuppliers,
} from "@/hooks/use-purchasing";
import { usePermission } from "@/components/shared/can";
import { sumBy } from "@/lib/collections";
import type {
  GoodsReceipt,
  PurchaseOrder,
  PurchaseReturn,
  Supplier,
  SupplierBill,
} from "@/types/purchasing";
type Mode =
  | "suppliers"
  | "purchase-orders"
  | "goods-receipt"
  | "supplier-bills"
  | "purchase-returns";
const titles: Record<Mode, string> = {
  suppliers: "Suppliers",
  "purchase-orders": "Purchase orders",
  "goods-receipt": "Goods receipt",
  "supplier-bills": "Supplier bills",
  "purchase-returns": "Purchase returns",
};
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
export function PurchasingPage({ mode }: { mode: Mode }) {
  if (mode === "suppliers") return <Suppliers />;
  if (mode === "purchase-orders") return <PurchaseOrders />;
  if (mode === "goods-receipt") return <GoodsReceipts />;
  if (mode === "supplier-bills") return <SupplierBills />;
  return <Returns />;
}
