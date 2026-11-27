"use client";
import type { ComponentProps } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Skeleton,
} from "@/components/ui/primitives";
import { ModuleScreen, ResourceTable } from "@/components/shared/module-screen";
import { StatCard } from "@/components/shared/stat-card";
import { formatINR } from "@/lib/formatters";
import {
  useAccountsSettings,
  useCheques,
  useCustomers,
  useLedger,
  useOpenItems,
  usePayments,
  useReceipts,
} from "@/hooks/use-accounts";
type Mode =
  | "receivables"
  | "customers"
  | "receipts"
  | "advances"
  | "cheques"
  | "credit"
  | "ageing"
  | "collections"
  | "statements"
  | "settlements"
  | "payables"
  | "payments"
  | "books"
  | "settings"
  | "ledger";
const titles: Record<Mode, string> = {
  receivables: "Receivables overview",
  customers: "Customers",
  receipts: "Customer receipts",
  advances: "Customer advances",
  cheques: "Cheque register",
  credit: "Credit control",
  ageing: "Receivables ageing",
  collections: "Collections worklist",
  statements: "Customer statements",
  settlements: "Settlements",
  payables: "Payables overview",
  payments: "Supplier payments",
  books: "Finance books",
  settings: "Accounts settings",
  ledger: "Party ledger",
};
function Screen({
  mode,
  ...state
}: { mode: Mode } & Omit<
  ComponentProps<typeof ModuleScreen>,
  "title" | "description"
>) {
  return (
    <ModuleScreen
      title={titles[mode]}
      description="Demo data is marked for review. Balances use integer paise and active company scope."
      {...state}
    />
  );
}
export function AccountsPage({ mode }: { mode: Mode }) {
  if (mode === "customers") return <Customers />;
  if (mode === "receipts" || mode === "advances")
    return <Receipts advances={mode === "advances"} />;
  if (mode === "payments") return <Payments />;
  if (mode === "cheques") return <Cheques />;
  if (mode === "ledger") return <Ledger />;
  if (["ageing", "credit", "collections"].includes(mode))
    return <Receivables mode={mode as "ageing" | "credit" | "collections"} />;
  if (mode === "settings") return <Settings />;
  return (
    <Overview
      mode={
        mode as
          "receivables" | "payables" | "books" | "statements" | "settlements"
      }
    />
  );
}
function Customers() {
  const q = useCustomers({ pageSize: 100 });
  return (
    <Screen mode="customers" query={q}>
      <Card>
        <CardHeader>
          <CardTitle>
            Customer master · {q.data?.total ?? "…"} records
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResourceTable
            rows={(q.data?.rows ?? []).map((x) => ({
              code: x.code,
              customer: x.name,
              type: x.type,
              credit: x.creditHold ? "On hold" : formatINR(x.creditLimit),
            }))}
            columns={[
              { key: "code", label: "Code" },
              { key: "customer", label: "Customer" },
              { key: "type", label: "Type" },
              { key: "credit", label: "Credit" },
            ]}
            total={q.data?.total}
          />
        </CardContent>
      </Card>
    </Screen>
  );
}
function Receipts({ advances }: { advances: boolean }) {
  const q = useReceipts({ pageSize: 100 });
  return (
    <Screen mode={advances ? "advances" : "receipts"} query={q}>
      <Card>
        <CardHeader>
          <CardTitle>
            {advances ? "Unallocated advances" : "Posted receipts"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResourceTable
            moneyKeys={["amount"]}
            rows={(q.data?.rows ?? [])
              .filter((r) => !advances || r.unallocatedAmount > 0)
              .map((r) => ({
                receipt: r.receiptNo,
                customer: r.customerId,
                amount: r.amount,
                mode: r.mode,
              }))}
            columns={[
              { key: "receipt", label: "Receipt" },
              { key: "customer", label: "Customer" },
              {
                key: "amount",
                label: "Amount",
                render: (v) => formatINR(Number(v)),
              },
              { key: "mode", label: "Mode" },
            ]}
            total={q.data?.total}
          />
        </CardContent>
      </Card>
    </Screen>
  );
}
function Payments() {
  const q = usePayments({ pageSize: 100 });
  return (
    <Screen mode="payments" query={q}>
      <Card>
        <CardHeader>
          <CardTitle>Supplier payment history</CardTitle>
        </CardHeader>
        <CardContent>
          <ResourceTable
            moneyKeys={["amount"]}
            rows={(q.data?.rows ?? []).map((r) => ({
              payment: r.paymentNo,
              supplier: r.supplierId,
              amount: r.amount,
              mode: r.mode,
            }))}
            columns={[
              { key: "payment", label: "Payment" },
              { key: "supplier", label: "Supplier" },
              {
                key: "amount",
                label: "Amount",
                render: (v) => formatINR(Number(v)),
              },
              { key: "mode", label: "Mode" },
            ]}
            total={q.data?.total}
          />
        </CardContent>
      </Card>
    </Screen>
  );
}
function Cheques() {
  const q = useCheques({ pageSize: 100 });
  return (
    <Screen mode="cheques" query={q}>
      <Card>
        <CardHeader>
          <CardTitle>Cheque lifecycle · 60 instruments</CardTitle>
        </CardHeader>
        <CardContent>
          <ResourceTable
            moneyKeys={["amount"]}
            rows={(q.data?.rows ?? []).map((r) => ({
              cheque: r.chequeNo,
              party: r.partyId,
              amount: r.amount,
              status: r.status,
            }))}
            columns={[
              { key: "cheque", label: "Cheque" },
              { key: "party", label: "Party" },
              {
                key: "amount",
                label: "Amount",
                render: (v) => formatINR(Number(v)),
              },
              { key: "status", label: "Status" },
            ]}
            total={q.data?.total}
          />
        </CardContent>
      </Card>
    </Screen>
  );
}
function Ledger() {
  const q = useLedger({ pageSize: 100 });
  return (
    <Screen mode="ledger" query={q}>
      <Card>
        <CardHeader>
          <CardTitle>Append-only party ledger</CardTitle>
        </CardHeader>
        <CardContent>
          <ResourceTable
            moneyKeys={["balance"]}
            rows={(q.data?.rows ?? []).map((r) => ({
              date: r.date,
              party: r.partyId,
              voucher: r.voucherType,
              balance: r.runningBalance,
            }))}
            columns={[
              { key: "date", label: "Date" },
              { key: "party", label: "Party" },
              { key: "voucher", label: "Voucher" },
              {
                key: "balance",
                label: "Balance",
                render: (v) => formatINR(Number(v)),
              },
            ]}
            total={q.data?.total}
          />
        </CardContent>
      </Card>
    </Screen>
  );
}
function Receivables({ mode }: { mode: "ageing" | "credit" | "collections" }) {
  const q = useOpenItems({ pageSize: 250 });
  const rows = q.data?.rows ?? [];
  const total = rows.reduce((s, r) => s + r.outstandingAmount, 0);
  return (
    <Screen mode={mode} query={q}>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Open items"
          value={String(rows.length)}
          delta="Live"
          detail="current scope"
          icon="Receipt"
        />
        <StatCard
          label="Outstanding"
          value={formatINR(total)}
          delta="Open"
          detail="customer balances"
          icon="CircleDollarSign"
        />
        <StatCard
          label="Disputed"
          value={String(rows.filter((r) => r.disputed).length)}
          delta="Review"
          detail="items flagged"
          icon="AlertTriangle"
          tone="warning"
        />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Open customer items</CardTitle>
        </CardHeader>
        <CardContent>
          <ResourceTable
            moneyKeys={["outstanding"]}
            rows={rows.slice(0, 100).map((r) => ({
              document: r.documentNo,
              customer: r.partyId,
              due: r.dueDate,
              outstanding: r.outstandingAmount,
            }))}
            columns={[
              { key: "document", label: "Document" },
              { key: "customer", label: "Customer" },
              { key: "due", label: "Due" },
              {
                key: "outstanding",
                label: "Outstanding",
                render: (v) => formatINR(Number(v)),
              },
            ]}
            total={q.data?.total}
          />
        </CardContent>
      </Card>
    </Screen>
  );
}
function Overview({
  mode,
}: {
  mode: "receivables" | "payables" | "books" | "statements" | "settlements";
}) {
  const items = useOpenItems({ pageSize: 500 });
  const receipts = useReceipts({ pageSize: 500 });
  const payments = usePayments({ pageSize: 500 });
  const value =
    items.data?.rows.reduce((s, i) => s + i.outstandingAmount, 0) ?? 0;
  return (
    <Screen
      mode={mode}
      loading={items.isLoading || receipts.isLoading || payments.isLoading}
      error={items.isError || receipts.isError || payments.isError}
      onRetry={() => {
        void items.refetch();
        void receipts.refetch();
        void payments.refetch();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label={mode === "payables" ? "Supplier payments" : "Open receivables"}
          value={
            mode === "payables"
              ? String(payments.data?.total ?? "…")
              : formatINR(value)
          }
          delta="Live"
          detail="current scope"
          icon="Wallet"
        />
        <StatCard
          label="Receipts posted"
          value={String(receipts.data?.total ?? "…")}
          delta="Posted"
          detail="customer receipts"
          icon="Receipt"
        />
        <StatCard
          label="Open items"
          value={String(items.data?.total ?? "…")}
          delta="Tracked"
          detail="settlement queue"
          icon="ClipboardList"
        />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Phase 6 operating controls</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground text-sm">
          Oldest-first allocation, advances, credit checks, cheque lifecycle,
          ageing, reminders and reconciliation are available in the accounts
          service layer.
        </CardContent>
      </Card>
    </Screen>
  );
}
function Settings() {
  const q = useAccountsSettings();
  return (
    <Screen mode="settings" query={q}>
      <Card>
        <CardHeader>
          <CardTitle>Accounts policy</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 text-sm">
          {q.data ? (
            Object.entries(q.data).map(([key, value]) => (
              <div key={key} className="rounded-lg border p-3">
                <span className="text-muted-foreground">{key}</span>
                <div className="font-medium">{String(value)}</div>
              </div>
            ))
          ) : (
            <Skeleton className="h-40 w-full" />
          )}
        </CardContent>
      </Card>
    </Screen>
  );
}
