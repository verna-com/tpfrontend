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
  useCreateBankAccount,
  useCreatePaymentMode,
  useCreatePaymentTerm,
  useUpdateBankAccount,
  useUpdatePaymentMode,
  useUpdatePaymentTerm,
} from "@/hooks/use-accounts";
import { useBranch } from "@/hooks/use-org-context";
import { useQueryScope } from "@/hooks/use-query-scope";
import { toPaise, toRupees } from "@/lib/money";
import type {
  BankAccount,
  PaymentModeMaster,
  PaymentTerm,
  PaymentTermCode,
} from "@/types/accounts";

export function PaymentModeDialog({
  open,
  onOpenChange,
  mode,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode?: PaymentModeMaster | null;
}) {
  const isEdit = Boolean(mode);
  const [name, setName] = useState(mode?.name ?? "");
  const [code, setCode] = useState(mode?.code ?? "upi");
  const [requiresReference, setRequiresReference] = useState(
    mode?.requiresReference ?? true,
  );
  const [referenceLabel, setReferenceLabel] = useState(
    mode?.referenceLabel ?? "UTR / reference",
  );
  const [affectsBankBalance, setAffectsBankBalance] = useState(
    mode?.affectsBankBalance ?? true,
  );

  const create = useCreatePaymentMode(() => {
    toast.success("Payment mode created");
    onOpenChange(false);
  });
  const update = useUpdatePaymentMode(() => {
    toast.success("Payment mode updated");
    onOpenChange(false);
  });

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const payload: Omit<PaymentModeMaster, "id"> = {
      name: name.trim(),
      code: code.trim() as PaymentModeMaster["code"],
      requiresReference,
      ...(requiresReference && referenceLabel.trim()
        ? { referenceLabel: referenceLabel.trim() }
        : {}),
      affectsBankBalance,
      isActive: mode?.isActive ?? true,
    };
    if (isEdit && mode) {
      update.mutate({ id: mode.id, patch: payload });
    } else {
      create.mutate(payload);
    }
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? `Edit ${mode?.name}` : "New payment mode"}
      description="Configure payment mode and reference validation rules."
      className="max-w-lg"
    >
      <form className="space-y-4" onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Mode name" htmlFor="pm-name">
            <input
              id="pm-name"
              className={workflowInputClass}
              value={name}
              required
              onChange={(e) => setName(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Code" htmlFor="pm-code">
            <select
              id="pm-code"
              className={workflowSelectClass}
              value={code}
              onChange={(e) => setCode(e.target.value)}
            >
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
              <option value="bank-transfer">Bank Transfer</option>
              <option value="cheque">Cheque</option>
              <option value="credit">Credit</option>
            </select>
          </WorkflowField>
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={requiresReference}
            onChange={(e) => setRequiresReference(e.target.checked)}
          />
          <span>Require reference number (UTR / Cheque no.)</span>
        </label>

        {requiresReference ? (
          <WorkflowField label="Reference label" htmlFor="pm-ref-label">
            <input
              id="pm-ref-label"
              className={workflowInputClass}
              value={referenceLabel}
              onChange={(e) => setReferenceLabel(e.target.value)}
            />
          </WorkflowField>
        ) : null}

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={affectsBankBalance}
            onChange={(e) => setAffectsBankBalance(e.target.checked)}
          />
          <span>Updates bank / cash account balance</span>
        </label>

        <WorkflowError error={create.error ?? update.error} />
        <WorkflowFormActions
          pending={create.isPending || update.isPending}
          submitLabel={isEdit ? "Save mode" : "Create mode"}
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}

export function PaymentTermDialog({
  open,
  onOpenChange,
  term,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  term?: PaymentTerm | null;
}) {
  const isEdit = Boolean(term);
  const [name, setName] = useState(term?.name ?? "");
  const [code, setCode] = useState(term?.code ?? "");
  const [days, setDays] = useState(term ? String(term.days) : "15");

  const create = useCreatePaymentTerm(() => {
    toast.success("Payment term created");
    onOpenChange(false);
  });
  const update = useUpdatePaymentTerm(() => {
    toast.success("Payment term updated");
    onOpenChange(false);
  });

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const payload: Omit<PaymentTerm, "id"> = {
      name: name.trim(),
      code: code.trim().toLowerCase() as PaymentTermCode,
      days: Number(days) || 0,
    };
    if (isEdit && term) {
      update.mutate({ id: term.id, patch: payload });
    } else {
      create.mutate(payload);
    }
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? `Edit ${term?.name}` : "New payment term"}
      description="Set due days from invoice for credit terms."
      className="max-w-lg"
    >
      <form className="space-y-4" onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-3">
          <WorkflowField label="Term name" htmlFor="pt-name">
            <input
              id="pt-name"
              className={workflowInputClass}
              value={name}
              required
              placeholder="e.g. Net 15"
              onChange={(e) => setName(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Code" htmlFor="pt-code">
            <input
              id="pt-code"
              className={workflowInputClass}
              value={code}
              required
              placeholder="e.g. NET15"
              onChange={(e) => setCode(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Due days" htmlFor="pt-days">
            <input
              id="pt-days"
              type="number"
              min="0"
              className={workflowInputClass}
              value={days}
              required
              onChange={(e) => setDays(e.target.value)}
            />
          </WorkflowField>
        </div>
        <WorkflowError error={create.error ?? update.error} />
        <WorkflowFormActions
          pending={create.isPending || update.isPending}
          submitLabel={isEdit ? "Save term" : "Create term"}
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}

export function BankAccountDialog({
  open,
  onOpenChange,
  account,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account?: BankAccount | null;
}) {
  const { scope } = useQueryScope();
  const { accessibleBranches } = useBranch();
  const isEdit = Boolean(account);

  const [name, setName] = useState(account?.name ?? "");
  const [accountType, setAccountType] = useState<"bank" | "cash">(
    account?.accountType ?? "bank",
  );
  const [bankName, setBankName] = useState(account?.bankName ?? "");
  const [accountNo, setAccountNo] = useState(account?.accountNo ?? "");
  const [branchId, setBranchId] = useState(
    account?.branchId ??
      scope.branchId ??
      accessibleBranches[0]?.id ??
      "branch-klp",
  );
  const [openingBalance, setOpeningBalance] = useState(
    account ? String(toRupees(account.openingBalance)) : "0",
  );

  const create = useCreateBankAccount(() => {
    toast.success("Account created");
    onOpenChange(false);
  });
  const update = useUpdateBankAccount(() => {
    toast.success("Account updated");
    onOpenChange(false);
  });

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const openingPaise = toPaise(Number(openingBalance) || 0);
    const payload: Omit<BankAccount, "id"> = {
      name: name.trim(),
      accountType,
      bankName: bankName.trim() || (accountType === "cash" ? "Cash" : ""),
      accountNo: accountNo.trim() || "CASH",
      openingBalance: openingPaise,
      currentBalance: account
        ? account.currentBalance + (openingPaise - account.openingBalance)
        : openingPaise,
      companyId: account?.companyId ?? scope.companyId ?? "company-tp",
      branchId,
    };
    if (isEdit && account) {
      update.mutate({ id: account.id, patch: payload });
    } else {
      create.mutate(payload);
    }
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? `Edit ${account?.name}` : "New bank / cash account"}
      description="Bank accounts, UPI wallets and cash-in-hand ledgers."
    >
      <form className="space-y-4" onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-3">
          <WorkflowField label="Account name" htmlFor="ba-name">
            <input
              id="ba-name"
              className={workflowInputClass}
              value={name}
              required
              onChange={(e) => setName(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Type" htmlFor="ba-type">
            <select
              id="ba-type"
              className={workflowSelectClass}
              value={accountType}
              onChange={(e) =>
                setAccountType(e.target.value as "bank" | "cash")
              }
            >
              <option value="bank">Bank / UPI</option>
              <option value="cash">Cash in hand</option>
            </select>
          </WorkflowField>
          <WorkflowField label="Operating branch" htmlFor="ba-branch">
            <select
              id="ba-branch"
              className={workflowSelectClass}
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
            >
              {accessibleBranches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} · {b.name}
                </option>
              ))}
            </select>
          </WorkflowField>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Bank name" htmlFor="ba-bank">
            <input
              id="ba-bank"
              className={workflowInputClass}
              value={bankName}
              disabled={accountType === "cash"}
              onChange={(e) => setBankName(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Account number" htmlFor="ba-no">
            <input
              id="ba-no"
              className={workflowInputClass}
              value={accountNo}
              disabled={accountType === "cash"}
              onChange={(e) => setAccountNo(e.target.value)}
            />
          </WorkflowField>
        </div>

        <WorkflowField label="Opening balance (₹)" htmlFor="ba-open">
          <input
            id="ba-open"
            type="number"
            step="0.01"
            className={workflowInputClass}
            value={openingBalance}
            onChange={(e) => setOpeningBalance(e.target.value)}
          />
        </WorkflowField>

        <WorkflowError error={create.error ?? update.error} />
        <WorkflowFormActions
          pending={create.isPending || update.isPending}
          submitLabel={isEdit ? "Save account" : "Create account"}
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}
