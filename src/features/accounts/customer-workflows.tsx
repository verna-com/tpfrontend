"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";
import { ModuleScreen, ResourceTable } from "@/components/shared/module-screen";
import { StatCard, StatGrid } from "@/components/shared/stat-card";
import {
  WorkflowDialog,
  WorkflowError,
  WorkflowField,
  WorkflowFormActions,
  workflowInputClass,
  workflowSelectClass,
} from "@/components/shared/workflow-form";
import {
  useCreateCustomer,
  useCustomers,
  useOpenItems,
  useReceipts,
  useUpdateCustomer,
} from "@/hooks/use-accounts";
import { usePriceLists } from "@/hooks/use-product-master";
import { useQueryScope } from "@/hooks/use-query-scope";
import { useInvoices } from "@/hooks/use-sales";
import { formatINR } from "@/lib/formatters";
import { toPaise, toRupees } from "@/lib/money";
import { usePermission } from "@/components/shared/can";
import type { Customer } from "@/types/accounts";

const CUSTOMER_TYPES = [
  { value: "retail", label: "Retail" },
  { value: "contractor", label: "Contractor" },
  { value: "dealer", label: "Dealer" },
  { value: "project", label: "Project / Builder" },
  { value: "institution", label: "Institution" },
];

const STATES = [
  { code: "32", name: "Kerala" },
  { code: "33", name: "Tamil Nadu" },
  { code: "29", name: "Karnataka" },
  { code: "27", name: "Maharashtra" },
];

export function CustomerFormDialog({
  open,
  onOpenChange,
  customer,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer?: Customer | null;
}) {
  const { scope } = useQueryScope();
  const priceLists = usePriceLists({ pageSize: 50 });
  const isEdit = Boolean(customer);

  const [code, setCode] = useState(
    () => customer?.code ?? `CUS-${String(Date.now()).slice(-4)}`,
  );
  const [name, setName] = useState(customer?.name ?? "");
  const [type, setType] = useState(customer?.type ?? "retail");
  const [phone, setPhone] = useState(customer?.phone ?? "");
  const [email, setEmail] = useState(customer?.email ?? "");
  const [gstin, setGstin] = useState(customer?.gstin ?? "");
  const [billingAddress, setBillingAddress] = useState(
    customer?.billingAddress ?? "",
  );
  const [stateCode, setStateCode] = useState(customer?.stateCode ?? "32");
  const [priceListId, setPriceListId] = useState(
    customer?.priceListId ?? priceLists.data?.rows[0]?.id ?? "pl-retail",
  );
  const [creditLimit, setCreditLimit] = useState(
    customer ? String(toRupees(customer.creditLimit)) : "50000",
  );
  const [creditDays, setCreditDays] = useState(
    customer ? String(customer.creditDays) : "15",
  );
  const [creditHold, setCreditHold] = useState(customer?.creditHold ?? false);
  const [status, setStatus] = useState<"active" | "inactive">(
    customer?.status ?? "active",
  );

  const create = useCreateCustomer(() => {
    toast.success("Customer created");
    onOpenChange(false);
  });
  const update = useUpdateCustomer(() => {
    toast.success("Customer updated");
    onOpenChange(false);
  });

  const pending = create.isPending || update.isPending;
  const error = create.error ?? update.error;

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const stateObj = STATES.find((s) => s.code === stateCode) ?? STATES[0]!;
    const payload: Omit<Customer, "id"> = {
      code: code.trim(),
      name: name.trim(),
      legalName: name.trim(),
      type,
      phone: phone.trim(),
      ...(email.trim() ? { email: email.trim() } : {}),
      ...(gstin.trim() ? { gstin: gstin.trim().toUpperCase() } : {}),
      billingAddress: billingAddress.trim(),
      shippingAddresses: [billingAddress.trim()],
      state: stateObj.name,
      stateCode: stateObj.code,
      priceListId: priceListId || priceLists.data?.rows[0]?.id || "pl-retail",
      creditLimit: toPaise(Number(creditLimit) || 0),
      creditDays: Number(creditDays) || 0,
      creditHold,
      riskRating: "low",
      tags: [],
      status,
      companyId: customer?.companyId ?? scope.companyId ?? "company-tp",
      branchId: customer?.branchId ?? scope.branchId ?? "branch-klp",
    };

    if (isEdit && customer) {
      update.mutate({ id: customer.id, patch: payload });
    } else {
      create.mutate(payload);
    }
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? `Edit ${customer?.name}` : "New customer"}
      description="Customer master details, GST state, price list and credit limits."
    >
      <form className="space-y-4" onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-3">
          <WorkflowField label="Customer code" htmlFor="cus-code">
            <input
              id="cus-code"
              className={workflowInputClass}
              value={code}
              required
              onChange={(e) => setCode(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Customer name" htmlFor="cus-name">
            <input
              id="cus-name"
              className={workflowInputClass}
              value={name}
              required
              onChange={(e) => setName(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Customer type" htmlFor="cus-type">
            <select
              id="cus-type"
              className={workflowSelectClass}
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              {CUSTOMER_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </WorkflowField>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <WorkflowField label="Phone / WhatsApp" htmlFor="cus-phone">
            <input
              id="cus-phone"
              className={workflowInputClass}
              value={phone}
              required
              onChange={(e) => setPhone(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Email" htmlFor="cus-email">
            <input
              id="cus-email"
              type="email"
              className={workflowInputClass}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="GSTIN" htmlFor="cus-gstin">
            <input
              id="cus-gstin"
              className={workflowInputClass}
              value={gstin}
              maxLength={15}
              placeholder="Optional 15-char GSTIN"
              onChange={(e) => setGstin(e.target.value)}
            />
          </WorkflowField>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Billing & delivery address" htmlFor="cus-addr">
            <input
              id="cus-addr"
              className={workflowInputClass}
              value={billingAddress}
              required
              onChange={(e) => setBillingAddress(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="State (GST supply)" htmlFor="cus-state">
            <select
              id="cus-state"
              className={workflowSelectClass}
              value={stateCode}
              onChange={(e) => setStateCode(e.target.value)}
            >
              {STATES.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.code} · {s.name}
                </option>
              ))}
            </select>
          </WorkflowField>
        </div>

        <div className="grid gap-3 sm:grid-cols-4">
          <WorkflowField label="Price list" htmlFor="cus-pl">
            <select
              id="cus-pl"
              className={workflowSelectClass}
              value={priceListId}
              onChange={(e) => setPriceListId(e.target.value)}
            >
              {(priceLists.data?.rows ?? []).map((pl) => (
                <option key={pl.id} value={pl.id}>
                  {pl.name}
                </option>
              ))}
            </select>
          </WorkflowField>
          <WorkflowField label="Credit limit (₹)" htmlFor="cus-limit">
            <input
              id="cus-limit"
              type="number"
              min="0"
              className={workflowInputClass}
              value={creditLimit}
              onChange={(e) => setCreditLimit(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Credit days" htmlFor="cus-days">
            <input
              id="cus-days"
              type="number"
              min="0"
              className={workflowInputClass}
              value={creditDays}
              onChange={(e) => setCreditDays(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Status" htmlFor="cus-status">
            <select
              id="cus-status"
              className={workflowSelectClass}
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as "active" | "inactive")
              }
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </WorkflowField>
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={creditHold}
            onChange={(e) => setCreditHold(e.target.checked)}
          />
          <span>Block credit billing (credit hold)</span>
        </label>

        <WorkflowError error={error} />
        <WorkflowFormActions
          pending={pending}
          submitLabel={isEdit ? "Save changes" : "Create customer"}
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}

export function CustomerDetailView({ customerId }: { customerId: string }) {
  const customersQuery = useCustomers({ pageSize: 500 });
  const invoicesQuery = useInvoices({
    pageSize: 100,
    filters: { customerId },
  });
  const openItemsQuery = useOpenItems({
    pageSize: 100,
    filters: { partyId: customerId },
  });
  const receiptsQuery = useReceipts({
    pageSize: 100,
    filters: { customerId },
  });
  const canEdit = usePermission("customers:edit");
  const [editOpen, setEditOpen] = useState(false);

  const customer = customersQuery.data?.rows.find((c) => c.id === customerId);
  const outstanding = (openItemsQuery.data?.rows ?? []).reduce(
    (sum, item) => sum + item.outstandingAmount,
    0,
  );
  const totalBilled = (invoicesQuery.data?.rows ?? []).reduce(
    (sum, inv) => sum + inv.totals.grandTotal,
    0,
  );

  return (
    <ModuleScreen
      title={customer?.name ?? "Customer detail"}
      description={
        customer
          ? `${customer.code} · ${customer.type} · ${customer.state} (${customer.stateCode})`
          : "Customer profile, credit status and ledger activity."
      }
      query={customersQuery}
      actions={
        <div className="flex items-center gap-2">
          <Button variant="outline" asChild>
            <Link href="/customers">Back to customers</Link>
          </Button>
          {canEdit && customer ? (
            <Button onClick={() => setEditOpen(true)}>Edit customer</Button>
          ) : null}
        </div>
      }
    >
      {customer ? (
        <div className="space-y-6">
          <StatGrid>
            <StatCard
              label="Outstanding balance"
              value={formatINR(outstanding)}
              delta={customer.creditHold ? "On hold" : "Active"}
              detail={`Credit limit ${formatINR(customer.creditLimit)}`}
              icon="Wallet"
              tone={customer.creditHold ? "warning" : "neutral"}
            />
            <StatCard
              label="Total billed"
              value={formatINR(totalBilled)}
              delta={`${invoicesQuery.data?.total ?? 0} invoices`}
              detail={`${customer.creditDays} days credit terms`}
              icon="Receipt"
            />
            <StatCard
              label="Receipts"
              value={String(receiptsQuery.data?.total ?? 0)}
              delta="Posted"
              detail="Customer payments"
              icon="HandCoins"
            />
          </StatGrid>

          <Card>
            <CardHeader>
              <CardTitle>Profile & GST details</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 text-sm sm:grid-cols-3">
              <div>
                <p className="text-muted-foreground">Phone</p>
                <p className="font-medium">{customer.phone}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Email</p>
                <p className="font-medium">{customer.email ?? "—"}</p>
              </div>
              <div>
                <p className="text-muted-foreground">GSTIN</p>
                <p className="font-medium">
                  {customer.gstin ?? "Unregistered"}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-muted-foreground">Billing address</p>
                <p className="font-medium">{customer.billingAddress}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Status</p>
                <Badge
                  variant={customer.status === "active" ? "success" : "outline"}
                >
                  {customer.status}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent invoices</CardTitle>
            </CardHeader>
            <CardContent>
              <ResourceTable
                moneyKeys={["total", "balance"]}
                rows={(invoicesQuery.data?.rows ?? []).map((inv) => ({
                  invoice: inv.invoiceNo,
                  type: inv.invoiceType,
                  status: inv.status,
                  payment: inv.paymentStatus,
                  total: inv.totals.grandTotal,
                  balance: inv.balanceAmount,
                }))}
                columns={[
                  { key: "invoice", label: "Invoice" },
                  { key: "type", label: "Type" },
                  { key: "status", label: "Status" },
                  { key: "payment", label: "Payment" },
                  { key: "total", label: "Total" },
                  { key: "balance", label: "Balance" },
                ]}
              />
            </CardContent>
          </Card>

          {editOpen ? (
            <CustomerFormDialog
              key={customer.id}
              open={editOpen}
              onOpenChange={setEditOpen}
              customer={customer}
            />
          ) : null}
        </div>
      ) : (
        <Card>
          <CardContent className="text-muted-foreground p-6 text-sm">
            Customer record not found.
          </CardContent>
        </Card>
      )}
    </ModuleScreen>
  );
}
