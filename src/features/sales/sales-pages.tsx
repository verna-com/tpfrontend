"use client";
import { useMemo, useState } from "react";
import {
  columns,
  computedMoneyColumn,
  moneyColumn,
} from "@/components/shared/columns";
import { ListScreen, useServerTable } from "@/components/shared/module-screen";
import { PageHeader } from "@/components/shared/page-header";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui/primitives";
import { useInvoices } from "@/hooks/use-sales";
import { usePermission } from "@/components/shared/can";
import { sumBy } from "@/lib/collections";
import type { SalesInvoice } from "@/types/sales";

type Mode = "invoices" | "counter";
const titles: Record<Mode, string> = {
  invoices: "Invoices",
  counter: "Counter billing",
};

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
  if (mode === "invoices") return <Invoices />;
  return <Counter />;
}
