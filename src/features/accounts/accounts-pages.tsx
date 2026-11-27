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
  useCustomers,
  useOpenItems,
  usePayments,
  useReceipts,
} from "@/hooks/use-accounts";
type Mode = "receivables" | "customers" | "receipts" | "payments" | "settings";
const titles: Record<Mode, string> = {
  receivables: "Receivables overview",
  customers: "Customers",
  receipts: "Customer receipts",
  payments: "Supplier payments",
  settings: "Accounts settings",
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
  if (mode === "receipts") return <Receipts />;
  if (mode === "payments") return <Payments />;
  if (mode === "settings") return <Settings />;
  return <Overview />;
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
function Receipts() {
  const q = useReceipts({ pageSize: 100 });
  return (
    <Screen mode="receipts" query={q}>
      <Card>
        <CardHeader>
          <CardTitle>Posted receipts</CardTitle>
        </CardHeader>
        <CardContent>
          <ResourceTable
            moneyKeys={["amount"]}
            rows={(q.data?.rows ?? []).map((r) => ({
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
function Overview() {
  const items = useOpenItems({ pageSize: 500 });
  const receipts = useReceipts({ pageSize: 500 });
  const payments = usePayments({ pageSize: 500 });
  const value =
    items.data?.rows.reduce((s, i) => s + i.outstandingAmount, 0) ?? 0;
  return (
    <Screen
      mode="receivables"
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
          label="Open receivables"
          value={formatINR(value)}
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
          detail="allocation queue"
          icon="ClipboardList"
        />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Outstanding customer items</CardTitle>
        </CardHeader>
        <CardContent>
          <ResourceTable
            moneyKeys={["outstanding"]}
            rows={(items.data?.rows ?? []).slice(0, 100).map((r) => ({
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
            total={items.data?.total}
          />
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
