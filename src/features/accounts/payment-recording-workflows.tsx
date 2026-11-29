"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  WorkflowDialog,
  WorkflowError,
  WorkflowField,
  WorkflowFormActions,
  workflowInputClass,
  workflowSelectClass,
} from "@/components/shared/workflow-form";
import {
  useCustomers,
  useOpenItems,
  usePaymentModes,
  useRecordReceipt,
  useRecordSupplierPayment,
} from "@/hooks/use-accounts";
import { useBranch } from "@/hooks/use-org-context";
import { useSuppliers } from "@/hooks/use-purchasing";
import { useQueryScope } from "@/hooks/use-query-scope";
import { formatINR } from "@/lib/formatters";
import { toPaise } from "@/lib/money";
import type { PaymentMode } from "@/types/accounts";

export function ReceiptRecordDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { scope } = useQueryScope();
  const { accessibleBranches } = useBranch();
  const customers = useCustomers({ pageSize: 500 });
  const openItems = useOpenItems({ pageSize: 500 });
  const modes = usePaymentModes({ pageSize: 50 });

  const [branchId, setBranchId] = useState(
    scope.branchId ??
      (accessibleBranches.length === 1 ? accessibleBranches[0]!.id : ""),
  );
  const [customerId, setCustomerId] = useState("");
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState<PaymentMode>("upi");
  const [reference, setReference] = useState("");
  const [selectedOpenItemId, setSelectedOpenItemId] = useState("");

  const customerOpenItems = (openItems.data?.rows ?? []).filter(
    (item) =>
      item.partyType === "customer" &&
      item.partyId === customerId &&
      item.outstandingAmount > 0,
  );

  const selectedMode = (modes.data?.rows ?? []).find((m) => m.code === mode);
  const requiresRef = selectedMode?.requiresReference ?? mode !== "cash";

  const record = useRecordReceipt(() => {
    toast.success("Customer receipt recorded");
    setCustomerId("");
    setAmount("");
    setReference("");
    setSelectedOpenItemId("");
    onOpenChange(false);
  });

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!branchId) {
      toast.error("Select a branch");
      return;
    }
    const amountPaise = toPaise(Number(amount) || 0);
    if (amountPaise <= 0) {
      toast.error("Enter a valid amount");
      return;
    }
    if (requiresRef && !reference.trim()) {
      toast.error(`Enter ${selectedMode?.referenceLabel ?? "reference"}`);
      return;
    }
    record.mutate(
      {
        customerId,
        amount: amountPaise,
        mode,
        ...(reference.trim() ? { reference: reference.trim() } : {}),
        allocationMode: selectedOpenItemId ? "manual" : "automatic",
        ...(selectedOpenItemId
          ? {
              allocations: [
                { openItemId: selectedOpenItemId, amount: amountPaise },
              ],
            }
          : {}),
      },
      { ...scope, branchId },
    );
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Record customer receipt"
      description="Receive payment from a customer and allocate to open invoices."
      className="max-w-xl"
    >
      <form className="space-y-4" onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Branch" htmlFor="rcpt-branch">
            <select
              id="rcpt-branch"
              className={workflowSelectClass}
              value={branchId}
              required
              onChange={(e) => setBranchId(e.target.value)}
            >
              <option value="">Select branch</option>
              {accessibleBranches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} · {b.name}
                </option>
              ))}
            </select>
          </WorkflowField>
          <WorkflowField label="Customer" htmlFor="rcpt-customer">
            <select
              id="rcpt-customer"
              className={workflowSelectClass}
              value={customerId}
              required
              onChange={(e) => {
                setCustomerId(e.target.value);
                setSelectedOpenItemId("");
              }}
            >
              <option value="">Select customer</option>
              {(customers.data?.rows ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} · {c.name}
                </option>
              ))}
            </select>
          </WorkflowField>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Amount (₹)" htmlFor="rcpt-amount">
            <input
              id="rcpt-amount"
              type="number"
              min="1"
              step="0.01"
              className={workflowInputClass}
              value={amount}
              required
              onChange={(e) => setAmount(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Payment mode" htmlFor="rcpt-mode">
            <select
              id="rcpt-mode"
              className={workflowSelectClass}
              value={mode}
              onChange={(e) => setMode(e.target.value as PaymentMode)}
            >
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
              <option value="bank-transfer">Bank Transfer</option>
              <option value="cheque">Cheque</option>
            </select>
          </WorkflowField>
        </div>

        {requiresRef ? (
          <WorkflowField
            label={selectedMode?.referenceLabel ?? "UTR / Cheque number"}
            htmlFor="rcpt-ref"
          >
            <input
              id="rcpt-ref"
              className={workflowInputClass}
              value={reference}
              required
              placeholder="Required for non-cash mode"
              onChange={(e) => setReference(e.target.value)}
            />
          </WorkflowField>
        ) : null}

        {customerId ? (
          <WorkflowField
            label="Allocate against invoice (optional — defaults to oldest first)"
            htmlFor="rcpt-alloc"
          >
            <select
              id="rcpt-alloc"
              className={workflowSelectClass}
              value={selectedOpenItemId}
              onChange={(e) => {
                setSelectedOpenItemId(e.target.value);
                const found = customerOpenItems.find(
                  (i) => i.id === e.target.value,
                );
                if (found && !amount) {
                  setAmount(String(found.outstandingAmount / 100));
                }
              }}
            >
              <option value="">Auto-allocate oldest invoices first</option>
              {customerOpenItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.documentNo} · Due {formatINR(item.outstandingAmount)}
                </option>
              ))}
            </select>
          </WorkflowField>
        ) : null}

        <WorkflowError error={record.error} onRetry={record.retry} />
        <WorkflowFormActions
          pending={record.isPending}
          submitLabel="Post receipt"
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}

export function SupplierPaymentRecordDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { scope } = useQueryScope();
  const { accessibleBranches } = useBranch();
  const suppliers = useSuppliers({ pageSize: 500 });
  const openItems = useOpenItems({ pageSize: 500 });

  const [branchId, setBranchId] = useState(
    scope.branchId ??
      (accessibleBranches.length === 1 ? accessibleBranches[0]!.id : ""),
  );
  const [supplierId, setSupplierId] = useState("");
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState<PaymentMode>("bank-transfer");
  const [reference, setReference] = useState("");
  const [selectedOpenItemId, setSelectedOpenItemId] = useState("");

  const supplierOpenItems = (openItems.data?.rows ?? []).filter(
    (item) =>
      item.partyType === "supplier" &&
      item.partyId === supplierId &&
      item.outstandingAmount > 0,
  );
  const requiresRef = mode !== "cash";

  const record = useRecordSupplierPayment(() => {
    toast.success("Supplier payment recorded");
    setSupplierId("");
    setAmount("");
    setReference("");
    setSelectedOpenItemId("");
    onOpenChange(false);
  });

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!branchId) {
      toast.error("Select a branch");
      return;
    }
    const amountPaise = toPaise(Number(amount) || 0);
    if (amountPaise <= 0) {
      toast.error("Enter a valid amount");
      return;
    }
    if (requiresRef && !reference.trim()) {
      toast.error("Enter UTR / Cheque reference");
      return;
    }
    record.mutate(
      {
        supplierId,
        amount: amountPaise,
        mode,
        ...(reference.trim() ? { reference: reference.trim() } : {}),
        allocationMode: selectedOpenItemId ? "manual" : "automatic",
        ...(selectedOpenItemId
          ? {
              allocations: [
                { openItemId: selectedOpenItemId, amount: amountPaise },
              ],
            }
          : {}),
      },
      { ...scope, branchId },
    );
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Record supplier payment"
      description="Pay a supplier against posted supplier bills or as an advance."
      className="max-w-xl"
    >
      <form className="space-y-4" onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Branch" htmlFor="pay-branch">
            <select
              id="pay-branch"
              className={workflowSelectClass}
              value={branchId}
              required
              onChange={(e) => setBranchId(e.target.value)}
            >
              <option value="">Select branch</option>
              {accessibleBranches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} · {b.name}
                </option>
              ))}
            </select>
          </WorkflowField>
          <WorkflowField label="Supplier" htmlFor="pay-supplier">
            <select
              id="pay-supplier"
              className={workflowSelectClass}
              value={supplierId}
              required
              onChange={(e) => {
                setSupplierId(e.target.value);
                setSelectedOpenItemId("");
              }}
            >
              <option value="">Select supplier</option>
              {(suppliers.data?.rows ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} · {s.name}
                </option>
              ))}
            </select>
          </WorkflowField>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Amount (₹)" htmlFor="pay-amount">
            <input
              id="pay-amount"
              type="number"
              min="1"
              step="0.01"
              className={workflowInputClass}
              value={amount}
              required
              onChange={(e) => setAmount(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Payment mode" htmlFor="pay-mode">
            <select
              id="pay-mode"
              className={workflowSelectClass}
              value={mode}
              onChange={(e) => setMode(e.target.value as PaymentMode)}
            >
              <option value="bank-transfer">Bank Transfer</option>
              <option value="upi">UPI</option>
              <option value="cheque">Cheque</option>
              <option value="cash">Cash</option>
            </select>
          </WorkflowField>
        </div>

        {requiresRef ? (
          <WorkflowField label="UTR / Cheque number" htmlFor="pay-ref">
            <input
              id="pay-ref"
              className={workflowInputClass}
              value={reference}
              required
              placeholder="Required for non-cash mode"
              onChange={(e) => setReference(e.target.value)}
            />
          </WorkflowField>
        ) : null}

        {supplierId ? (
          <WorkflowField
            label="Allocate against bill (optional — defaults to oldest first)"
            htmlFor="pay-alloc"
          >
            <select
              id="pay-alloc"
              className={workflowSelectClass}
              value={selectedOpenItemId}
              onChange={(e) => {
                setSelectedOpenItemId(e.target.value);
                const found = supplierOpenItems.find(
                  (i) => i.id === e.target.value,
                );
                if (found && !amount) {
                  setAmount(String(found.outstandingAmount / 100));
                }
              }}
            >
              <option value="">Auto-allocate oldest bills first</option>
              {supplierOpenItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.documentNo} · Due {formatINR(item.outstandingAmount)}
                </option>
              ))}
            </select>
          </WorkflowField>
        ) : null}

        <WorkflowError error={record.error} onRetry={record.retry} />
        <WorkflowFormActions
          pending={record.isPending}
          submitLabel="Post payment"
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}
