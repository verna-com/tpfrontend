"use client";
import { useState, type ComponentProps } from "react";
import Link from "next/link";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Skeleton,
} from "@/components/ui/primitives";
import { usePermission } from "@/components/shared/can";
import { ModuleScreen, ResourceTable } from "@/components/shared/module-screen";
import { StatCard } from "@/components/shared/stat-card";
import { formatINR } from "@/lib/formatters";
import {
  useAccountsSettings,
  useBankAccounts,
  useCustomers,
  useOpenItems,
  usePaymentModes,
  usePayments,
  usePaymentTerms,
  useReceipts,
} from "@/hooks/use-accounts";
import { CustomerFormDialog } from "@/features/accounts/customer-workflows";
import {
  BankAccountDialog,
  PaymentModeDialog,
  PaymentTermDialog,
} from "@/features/accounts/payment-master-workflows";
import {
  ReceiptRecordDialog,
  SupplierPaymentRecordDialog,
} from "@/features/accounts/payment-recording-workflows";
import type {
  BankAccount,
  Customer,
  PaymentModeMaster,
  PaymentTerm,
} from "@/types/accounts";

type Mode =
  | "receivables"
  | "customers"
  | "receipts"
  | "payments"
  | "payment-masters"
  | "settings";
const titles: Record<Mode, string> = {
  receivables: "Receivables overview",
  customers: "Customers",
  receipts: "Customer receipts",
  payments: "Supplier payments",
  "payment-masters": "Payment masters",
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
  if (mode === "payment-masters") return <PaymentMasters />;
  if (mode === "settings") return <Settings />;
  return <Overview />;
}

function Customers() {
  const q = useCustomers({ pageSize: 100 });
  const canCreate = usePermission("customers:create");
  const canEdit = usePermission("customers:edit");
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);

  return (
    <Screen
      mode="customers"
      query={q}
      action={
        canCreate
          ? {
              label: "New customer",
              permission: "customers:create",
              onClick: () => setCreateOpen(true),
            }
          : undefined
      }
    >
      <Card>
        <CardHeader>
          <CardTitle>
            Customer master · {q.data?.total ?? "…"} records
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResourceTable
            rows={(q.data?.rows ?? []).map((x) => ({
              id: x.id,
              code: x.code,
              customer: x.name,
              type: x.type,
              phone: x.phone,
              credit: x.creditHold ? "On hold" : formatINR(x.creditLimit),
              status: x.status,
              _raw: x,
            }))}
            columns={[
              { key: "code", label: "Code" },
              {
                key: "customer",
                label: "Customer",
                render: (v, row) => (
                  <Link
                    href={`/customers/${String(row.id)}`}
                    className="text-brand-ink font-medium hover:underline"
                  >
                    {String(v)}
                  </Link>
                ),
              },
              { key: "type", label: "Type" },
              { key: "phone", label: "Phone" },
              { key: "credit", label: "Credit" },
              { key: "status", label: "Status" },
              ...(canEdit
                ? [
                    {
                      key: "_actions",
                      label: "Actions",
                      render: (_: unknown, row: Record<string, unknown>) => (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setEditing(row._raw as Customer)}
                        >
                          Edit
                        </Button>
                      ),
                    },
                  ]
                : []),
            ]}
            total={q.data?.total}
          />
        </CardContent>
      </Card>
      {createOpen ? (
        <CustomerFormDialog open={createOpen} onOpenChange={setCreateOpen} />
      ) : null}
      {editing ? (
        <CustomerFormDialog
          key={editing.id}
          open={Boolean(editing)}
          onOpenChange={(open) => !open && setEditing(null)}
          customer={editing}
        />
      ) : null}
    </Screen>
  );
}

function Receipts() {
  const q = useReceipts({ pageSize: 100 });
  const canCreate = usePermission("receipts:create");
  const [recordOpen, setRecordOpen] = useState(false);

  return (
    <Screen
      mode="receipts"
      query={q}
      action={
        canCreate
          ? {
              label: "Record receipt",
              permission: "receipts:create",
              onClick: () => setRecordOpen(true),
            }
          : undefined
      }
    >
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
              date: r.date,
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
              { key: "date", label: "Date" },
            ]}
            total={q.data?.total}
          />
        </CardContent>
      </Card>
      <ReceiptRecordDialog open={recordOpen} onOpenChange={setRecordOpen} />
    </Screen>
  );
}

function Payments() {
  const q = usePayments({ pageSize: 100 });
  const canCreate = usePermission("supplierPayments:create");
  const [recordOpen, setRecordOpen] = useState(false);

  return (
    <Screen
      mode="payments"
      query={q}
      action={
        canCreate
          ? {
              label: "Record payment",
              permission: "supplierPayments:create",
              onClick: () => setRecordOpen(true),
            }
          : undefined
      }
    >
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
              date: r.date,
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
              { key: "date", label: "Date" },
            ]}
            total={q.data?.total}
          />
        </CardContent>
      </Card>
      <SupplierPaymentRecordDialog
        open={recordOpen}
        onOpenChange={setRecordOpen}
      />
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

/** PDF 1 §13: payment modes with reference rules, terms, and bank/cash accounts. */
function PaymentMasters() {
  const modes = usePaymentModes({ pageSize: 100 });
  const terms = usePaymentTerms({ pageSize: 100 });
  const banks = useBankAccounts({ pageSize: 100 });
  const canManage = usePermission("payments:view");
  const [modeOpen, setModeOpen] = useState(false);
  const [editMode, setEditMode] = useState<PaymentModeMaster | null>(null);
  const [termOpen, setTermOpen] = useState(false);
  const [editTerm, setEditTerm] = useState<PaymentTerm | null>(null);
  const [bankOpen, setBankOpen] = useState(false);
  const [editBank, setEditBank] = useState<BankAccount | null>(null);

  const loading = modes.isLoading || terms.isLoading || banks.isLoading;
  const error = modes.isError || terms.isError || banks.isError;
  return (
    <Screen
      mode="payment-masters"
      loading={loading}
      error={error}
      onRetry={() => {
        void modes.refetch();
        void terms.refetch();
        void banks.refetch();
      }}
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle>Payment modes</CardTitle>
            {canManage ? (
              <Button size="sm" onClick={() => setModeOpen(true)}>
                Add mode
              </Button>
            ) : null}
          </CardHeader>
          <CardContent>
            <ResourceTable
              rows={(modes.data?.rows ?? []).map((mode) => ({
                mode: mode.name,
                code: mode.code,
                reference: mode.requiresReference
                  ? `Required — ${mode.referenceLabel ?? "reference"}`
                  : "Not required",
                bank: mode.affectsBankBalance ? "Updates bank balance" : "—",
                _raw: mode,
              }))}
              columns={[
                { key: "mode", label: "Mode" },
                { key: "code", label: "Code" },
                { key: "reference", label: "Reference" },
                { key: "bank", label: "Bank effect" },
                ...(canManage
                  ? [
                      {
                        key: "_actions",
                        label: "",
                        render: (_: unknown, row: Record<string, unknown>) => (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              setEditMode(row._raw as PaymentModeMaster)
                            }
                          >
                            Edit
                          </Button>
                        ),
                      },
                    ]
                  : []),
              ]}
              total={modes.data?.total}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle>Payment terms</CardTitle>
            {canManage ? (
              <Button size="sm" onClick={() => setTermOpen(true)}>
                Add term
              </Button>
            ) : null}
          </CardHeader>
          <CardContent>
            <ResourceTable
              rows={(terms.data?.rows ?? []).map((term) => ({
                term: term.name,
                code: term.code,
                days:
                  term.days === 0
                    ? "Due immediately"
                    : `${term.days} days credit`,
                _raw: term,
              }))}
              columns={[
                { key: "term", label: "Term" },
                { key: "code", label: "Code" },
                { key: "days", label: "Credit period" },
                ...(canManage
                  ? [
                      {
                        key: "_actions",
                        label: "",
                        render: (_: unknown, row: Record<string, unknown>) => (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setEditTerm(row._raw as PaymentTerm)}
                          >
                            Edit
                          </Button>
                        ),
                      },
                    ]
                  : []),
              ]}
              total={terms.data?.total}
            />
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle>Bank & cash accounts</CardTitle>
          {canManage ? (
            <Button size="sm" onClick={() => setBankOpen(true)}>
              Add account
            </Button>
          ) : null}
        </CardHeader>
        <CardContent>
          <ResourceTable
            rows={(banks.data?.rows ?? []).map((account) => ({
              name: account.name,
              type: account.accountType === "cash" ? "Cash" : "Bank",
              bank: account.bankName,
              account: account.accountNo,
              opening: account.openingBalance,
              current: account.currentBalance,
              _raw: account,
            }))}
            columns={[
              { key: "name", label: "Account" },
              { key: "type", label: "Type" },
              { key: "bank", label: "Bank" },
              { key: "account", label: "Account no." },
              {
                key: "opening",
                label: "Opening balance",
                render: (v) => formatINR(Number(v)),
              },
              {
                key: "current",
                label: "Current balance",
                render: (v) => formatINR(Number(v)),
              },
              ...(canManage
                ? [
                    {
                      key: "_actions",
                      label: "",
                      render: (_: unknown, row: Record<string, unknown>) => (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setEditBank(row._raw as BankAccount)}
                        >
                          Edit
                        </Button>
                      ),
                    },
                  ]
                : []),
            ]}
            total={banks.data?.total}
          />
        </CardContent>
      </Card>

      {modeOpen ? (
        <PaymentModeDialog open={modeOpen} onOpenChange={setModeOpen} />
      ) : null}
      {editMode ? (
        <PaymentModeDialog
          key={editMode.id}
          open={Boolean(editMode)}
          onOpenChange={(open) => !open && setEditMode(null)}
          mode={editMode}
        />
      ) : null}
      {termOpen ? (
        <PaymentTermDialog open={termOpen} onOpenChange={setTermOpen} />
      ) : null}
      {editTerm ? (
        <PaymentTermDialog
          key={editTerm.id}
          open={Boolean(editTerm)}
          onOpenChange={(open) => !open && setEditTerm(null)}
          term={editTerm}
        />
      ) : null}
      {bankOpen ? (
        <BankAccountDialog open={bankOpen} onOpenChange={setBankOpen} />
      ) : null}
      {editBank ? (
        <BankAccountDialog
          key={editBank.id}
          open={Boolean(editBank)}
          onOpenChange={(open) => !open && setEditBank(null)}
          account={editBank}
        />
      ) : null}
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
