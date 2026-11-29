"use client";
import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Button } from "@/components/ui/primitives";
import {
  columns,
  computedMoneyColumn,
  moneyColumn,
} from "@/components/shared/columns";
import { ListScreen, useServerTable } from "@/components/shared/module-screen";
import {
  useGoodsReceipts,
  usePurchaseOrders,
  usePurchaseReturns,
  useSupplierBills,
  useSuppliers,
} from "@/hooks/use-purchasing";
import { usePermission } from "@/components/shared/can";
import { sumBy } from "@/lib/collections";
import {
  GoodsReceiptConfirmDialog,
  GoodsReceiptCreateDialog,
  SupplierBillConfirmDialog,
  SupplierBillCreateDialog,
} from "@/features/purchasing/purchasing-workflows";
import {
  PurchaseOrderCreateDialog,
  PurchaseReturnCreateDialog,
  SupplierFormDialog,
} from "@/features/purchasing/supplier-workflows";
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

const supplierColumns = columns<Supplier>(
  ["code", "Code"],
  ["name", "Supplier"],
  ["type", "Type"],
  ["state", "State"],
  ["paymentTerms", "Terms"],
  ["leadTimeDays", "Lead time"],
  ["rating", "Indicative rating"],
  ["status", "Status"],
);

function Suppliers() {
  const table = useServerTable();
  const query = useSuppliers(table.options);
  const canEdit = usePermission("suppliers:edit");
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);

  const editCol = useMemo<ColumnDef<Supplier>>(
    () => ({
      id: "actions",
      header: "Actions",
      enableSorting: false,
      cell: ({ row }) => (
        <Button
          size="sm"
          variant="outline"
          onClick={() => setEditing(row.original)}
        >
          Edit
        </Button>
      ),
    }),
    [],
  );

  const shown = useMemo(
    () => (canEdit ? [...supplierColumns, editCol] : supplierColumns),
    [canEdit, editCol],
  );

  return (
    <>
      <ListScreen
        title={titles.suppliers}
        description="Supplier master, indicative rating and price-list relationships."
        action={{
          label: "New supplier",
          permission: "suppliers:edit",
          onClick: () => setCreateOpen(true),
        }}
        query={query}
        table={table}
        columns={shown}
      />
      {createOpen ? (
        <SupplierFormDialog open={createOpen} onOpenChange={setCreateOpen} />
      ) : null}
      {editing ? (
        <SupplierFormDialog
          key={editing.id}
          open={Boolean(editing)}
          onOpenChange={(open) => !open && setEditing(null)}
          supplier={editing}
        />
      ) : null}
    </>
  );
}

const orderValue = (order: PurchaseOrder) =>
  sumBy(order.lines, (line) => line.orderedQty * line.rate);

const poColumns = columns<PurchaseOrder>(
  ["poNo", "PO"],
  ["supplierId", "Supplier"],
  ["expectedDate", "Expected"],
  ["status", "Status"],
  ["approvalRequired", "Approval stub"],
  computedMoneyColumn("value", "Value", orderValue, "purchase:viewCost"),
);

function PurchaseOrders() {
  const table = useServerTable();
  const query = usePurchaseOrders(table.options);
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <>
      <ListScreen
        title={titles["purchase-orders"]}
        description="Purchase commitments, approvals stub and receipt progress."
        action={{
          label: "New purchase order",
          permission: "purchaseOrders:create",
          onClick: () => setCreateOpen(true),
        }}
        query={query}
        table={table}
        columns={poColumns}
      />
      <PurchaseOrderCreateDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
      />
    </>
  );
}

const grnColumns = columns<GoodsReceipt>(
  ["grnNo", "GRN"],
  ["poId", "PO"],
  ["supplierId", "Supplier"],
  ["receivedAt", "Received"],
  ["status", "Status"],
  ["inspection.status", "Inspection"],
);

function GoodsReceipts() {
  const table = useServerTable();
  const query = useGoodsReceipts(table.options);
  const canPost = usePermission("grn:post");
  const [createOpen, setCreateOpen] = useState(false);
  const [selected, setSelected] = useState<GoodsReceipt | null>(null);

  const confirmColumn = useMemo<ColumnDef<GoodsReceipt>>(
    () => ({
      id: "actions",
      header: "Actions",
      enableSorting: false,
      cell: ({ row }) =>
        row.original.status === "draft" ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setSelected(row.original)}
          >
            Confirm
          </Button>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    }),
    [],
  );

  const shown = useMemo(
    () => (canPost ? [...grnColumns, confirmColumn] : grnColumns),
    [canPost, confirmColumn],
  );

  return (
    <>
      <ListScreen
        title={titles["goods-receipt"]}
        description="Warehouse-friendly receipt capture with batch, shade, serial and landed-cost fields."
        action={{
          label: "Receive goods",
          permission: "grn:create",
          onClick: () => setCreateOpen(true),
        }}
        query={query}
        table={table}
        columns={shown}
      />
      <GoodsReceiptCreateDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
      />
      {selected ? (
        <GoodsReceiptConfirmDialog
          key={selected.id}
          receipt={selected}
          onClose={() => setSelected(null)}
        />
      ) : null}
    </>
  );
}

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
  const canPost = usePermission("bills:post");
  const [createOpen, setCreateOpen] = useState(false);
  const [selected, setSelected] = useState<SupplierBill | null>(null);

  const confirmColumn = useMemo<ColumnDef<SupplierBill>>(
    () => ({
      id: "actions",
      header: "Actions",
      enableSorting: false,
      cell: ({ row }) =>
        row.original.status === "draft" ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setSelected(row.original)}
          >
            Confirm
          </Button>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    }),
    [],
  );

  const shown = useMemo(
    () => [
      ...billColumns,
      ...(canCost ? [billTotal] : []),
      ...(canPost ? [confirmColumn] : []),
    ],
    [canCost, canPost, confirmColumn],
  );

  return (
    <>
      <ListScreen
        title={titles["supplier-bills"]}
        description="Supplier bills with 3-way match, ITC and minimal payments."
        action={{
          label: "New supplier bill",
          permission: "bills:create",
          onClick: () => setCreateOpen(true),
        }}
        query={query}
        table={table}
        columns={shown}
      />
      <SupplierBillCreateDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
      />
      {selected ? (
        <SupplierBillConfirmDialog
          key={selected.id}
          bill={selected}
          onClose={() => setSelected(null)}
        />
      ) : null}
    </>
  );
}

const returnColumns = columns<PurchaseReturn>(
  ["debitNoteNo", "Debit note"],
  ["supplierId", "Supplier"],
  ["reason", "Reason"],
  ["settlementMode", "Settlement"],
  ["status", "Status"],
);

function Returns() {
  const table = useServerTable();
  const query = usePurchaseReturns(table.options);
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <>
      <ListScreen
        title={titles["purchase-returns"]}
        description="Purchase returns and debit notes with controlled stock reversal."
        action={{
          label: "New purchase return",
          permission: "purchaseReturns:create",
          onClick: () => setCreateOpen(true),
        }}
        query={query}
        table={table}
        columns={returnColumns}
      />
      <PurchaseReturnCreateDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
      />
    </>
  );
}

export function PurchasingPage({ mode }: { mode: Mode }) {
  if (mode === "suppliers") return <Suppliers />;
  if (mode === "purchase-orders") return <PurchaseOrders />;
  if (mode === "goods-receipt") return <GoodsReceipts />;
  if (mode === "supplier-bills") return <SupplierBills />;
  return <Returns />;
}
