"use client";
import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";

import {
  columns,
  computedMoneyColumn,
  moneyColumn,
} from "@/components/shared/columns";
import { ListScreen, useServerTable } from "@/components/shared/module-screen";
import { StatusPill } from "@/components/shared/status-pill";
import { Button } from "@/components/ui/primitives";
import { usePermission } from "@/components/shared/can";
import { sumBy } from "@/lib/collections";
import { downloadGstInvoicePdf } from "@/lib/export-utils";
import { useBranch, useCompany } from "@/hooks/use-org-context";
import { useCustomers, useInvoices } from "@/hooks/use-sales";
import type { SalesInvoice } from "@/types/sales";
import {
  InvoiceConfirmDialog,
  InvoiceCreateDialog,
} from "@/features/sales/invoice-workflows";

const title = "Invoices";

/** Cancelled invoices have no receivable: Payment shows a dash, not a pill. */
const paymentColumn: ColumnDef<SalesInvoice> = {
  id: "paymentStatus",
  header: "Payment",
  cell: ({ row }) =>
    row.original.status === "cancelled" ? (
      <span className="text-muted-foreground">—</span>
    ) : (
      <StatusPill value={row.original.paymentStatus} />
    ),
};
const invoiceColumns = columns<SalesInvoice>(
  ["invoiceNo", "Invoice"],
  ["customerId", "Customer"],
  ["invoiceType", "Type"],
  ["status", "Status"],
  paymentColumn,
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
        title={title}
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

export function SalesPage() {
  return <Invoices />;
}
