"use client";
import { useMemo, useState } from "react";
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
import { PageHeader } from "@/components/shared/page-header";
import {
  AttentionCard,
  StatCard,
  StatGrid,
} from "@/components/shared/stat-card";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui/primitives";
import {
  useChallans,
  useCreditNotes,
  useCustomers,
  useInvoices,
  useQuotations,
  useSalesOrders,
} from "@/hooks/use-sales";
import { usePermission } from "@/components/shared/can";
import { countWhere, sumBy } from "@/lib/collections";
import { formatINR } from "@/lib/formatters";
import type {
  CustomerLite,
  DeliveryChallan,
  SalesInvoice,
  SalesOrder,
  SalesQuotation,
  SalesReturn,
} from "@/types/sales";

type Mode =
  | "sales"
  | "quotations"
  | "orders"
  | "challans"
  | "invoices"
  | "returns"
  | "customers"
  | "debit-notes"
  | "counter";
const titles: Record<Mode, string> = {
  sales: "Sales overview",
  quotations: "Quotations",
  orders: "Sales orders",
  challans: "Delivery challans",
  invoices: "Invoices",
  returns: "Sales returns and credit notes",
  customers: "Customers (lite)",
  "debit-notes": "Debit notes",
  counter: "Counter billing",
};
function Overview() {
  const invoices = useInvoices({ pageSize: 1000 });
  const quotations = useQuotations({ pageSize: 1000 });
  const orders = useSalesOrders({ pageSize: 1000 });
  const canCost = usePermission("sales:viewCost");
  const invoiceRows = invoices.data?.rows ?? [];
  const quoteRows = quotations.data?.rows ?? [];
  const orderRows = orders.data?.rows ?? [];
  const unpaid = sumBy(
    invoiceRows.filter((invoice) => invoice.paymentStatus !== "paid"),
    (invoice) => invoice.balanceAmount,
  );
  const quoteValue = sumBy(
    quoteRows.filter((quote) => quote.status === "sent"),
    (quote) => sumBy(quote.lines, (line) => line.lineTotal),
  );
  return (
    <ModuleScreen
      title={titles.sales}
      description="Sales activity, open demand and billing attention for the active scope."
      query={invoices}
    >
      <StatGrid>
        <StatCard
          label="Today's sales"
          value={formatINR(
            sumBy(invoiceRows.slice(0, 8), (row) => row.totals.grandTotal),
          )}
          delta="Posted invoices"
          detail="Current scope"
          icon="CircleDollarSign"
          featured
        />
        <StatCard
          label="Open quotations"
          value={formatINR(quoteValue)}
          delta="Sent"
          detail={`${quotations.data?.total ?? 0} quotations`}
          icon="FileText"
        />
        <StatCard
          label="Pending deliveries"
          value={String(
            countWhere(
              orderRows,
              (order) =>
                order.status === "partially-delivered" ||
                order.status === "confirmed",
            ),
          )}
          delta="Needs action"
          detail="Sales orders"
          icon="Truck"
          tone="warning"
        />
        <StatCard
          label="Unpaid invoices"
          value={formatINR(unpaid)}
          delta="Balance"
          detail={canCost ? "Cost/margin available" : "Payment follow-up"}
          icon="Receipt"
          tone="neutral"
        />
      </StatGrid>
      <AttentionCard
        items={[
          {
            label: "Expiring quotations",
            value: countWhere(quoteRows, (quote) => quote.status === "expired"),
          },
          {
            label: "Overdue invoices",
            value: countWhere(
              invoiceRows,
              (invoice) => invoice.paymentStatus === "overdue",
            ),
          },
          {
            label: "Partially delivered orders",
            value: countWhere(
              orderRows,
              (order) => order.status === "partially-delivered",
            ),
          },
        ]}
      />
    </ModuleScreen>
  );
}
const Quotations = listPage({
  title: titles.quotations,
  description: "Quote, revise, send and convert customer demand.",
  action: { label: "New quotation", permission: "quotations:create" },
  useRows: useQuotations,
  columns: columns<SalesQuotation>(
    ["quoteNo", "Quote"],
    ["customerId", "Customer"],
    ["projectName", "Project"],
    ["status", "Status"],
    ["validUntil", "Valid until"],
    ["version", "Version"],
  ),
});
const Orders = listPage({
  title: titles.orders,
  description: "Confirmed orders and staged delivery progress.",
  action: { label: "New sales order", permission: "salesOrders:create" },
  useRows: useSalesOrders,
  columns: columns<SalesOrder>(
    ["orderNo", "Order"],
    ["customerId", "Customer"],
    ["status", "Status"],
    {
      id: "progress",
      header: "Delivery progress",
      cell: ({ row }) => {
        const line = row.original.lines[0];
        return line ? `${line.deliveredQty}/${line.orderedQty}` : "—";
      },
    },
    ["createdAt", "Created"],
  ),
});
const Challans = listPage({
  title: titles.challans,
  description: "Dispatch and delivery proof for sales orders.",
  action: { label: "New challan", permission: "challans:create" },
  useRows: useChallans,
  columns: columns<DeliveryChallan>(
    ["challanNo", "Challan"],
    ["orderId", "Order"],
    ["vehicleNo", "Vehicle"],
    ["driverName", "Driver"],
    ["status", "Status"],
  ),
});
const invoiceColumns = columns<SalesInvoice>(
  ["invoiceNo", "Invoice"],
  ["customerId", "Customer"],
  ["invoiceType", "Type"],
  ["status", "Status"],
  ["paymentStatus", "Payment"],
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
  const canCost = usePermission("sales:viewCost");
  const shown = useMemo(
    () => (canCost ? [...invoiceColumns, marginColumn] : invoiceColumns),
    [canCost],
  );
  return (
    <ListScreen
      title={titles.invoices}
      description="Tax invoices, bill of supply and cash memos. Posted invoices are locked."
      action={{ label: "New invoice", permission: "invoices:create" }}
      query={query}
      table={table}
      columns={shown}
    />
  );
}
const Returns = listPage({
  title: titles.returns,
  description: "Credit notes and controlled stock returns.",
  action: { label: "New return", permission: "returns:create" },
  useRows: useCreditNotes,
  columns: columns<SalesReturn>(
    ["creditNoteNo", "Credit note"],
    ["invoiceId", "Invoice"],
    ["reason", "Reason"],
    ["refundMode", "Refund mode"],
    ["status", "Status"],
  ),
});
const Customers = listPage({
  title: titles.customers,
  description:
    "Minimal customer master for sales. Full 360 view, ledger and receipts arrive in Phase 6.",
  action: { label: "Quick add customer", permission: "customers:edit" },
  useRows: useCustomers,
  columns: columns<CustomerLite>(
    ["code", "Code"],
    ["name", "Customer"],
    ["type", "Type"],
    ["phone", "Phone"],
    ["state", "State"],
    moneyColumn("creditLimit", "Credit limit"),
    ["priceListId", "Price list"],
  ),
});
function Counter() {
  const [barcode, setBarcode] = useState("");
  const [cart, setCart] = useState<string[]>([]);
  return (
    <div className="space-y-6">
      <PageHeader
        title="Counter billing"
        description="Keyboard-first demo POS for fast counter sales."
      />
      <Card>
        <CardHeader>
          <CardTitle>Scan or search</CardTitle>
        </CardHeader>
        <CardContent>
          <Input
            autoFocus
            value={barcode}
            onChange={(event) => setBarcode(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && barcode.trim()) {
                setCart((items) => [...items, barcode.trim()]);
                setBarcode("");
              }
            }}
            placeholder="Scan barcode or type SKU, then press Enter"
            aria-label="Scan barcode or search SKU"
          />
          <div className="mt-6 space-y-2">
            {cart.length ? (
              cart.map((item, index) => (
                <div
                  key={`${item}-${index}`}
                  className="bg-muted flex flex-wrap items-center justify-between gap-2 rounded-2xl p-4"
                >
                  <span className="min-w-0 break-words">{item}</span>
                  <span className="shrink-0">Qty 1</span>
                </div>
              ))
            ) : (
              <p className="text-muted-foreground text-sm">
                Cart is empty. Hold and resume controls are available in the
                payment drawer.
              </p>
            )}
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button>Post and print</Button>
            <Button variant="secondary">Hold bill</Button>
            <Button variant="secondary">Payment drawer</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
export function SalesPage({ mode }: { mode: Mode }) {
  if (mode === "sales") return <Overview />;
  if (mode === "quotations") return <Quotations />;
  if (mode === "orders") return <Orders />;
  if (mode === "challans") return <Challans />;
  if (mode === "invoices") return <Invoices />;
  if (mode === "returns") return <Returns />;
  if (mode === "customers") return <Customers />;
  if (mode === "debit-notes")
    return (
      <ModuleScreen
        title={titles[mode]}
        description="Debit note list stub for rate-difference corrections."
      >
        <Card>
          <CardContent className="p-6">
            Debit notes will be extended with the full accounting workflow in a
            later phase.
          </CardContent>
        </Card>
      </ModuleScreen>
    );
  return <Counter />;
}
