"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/primitives";
import {
  CatalogLinePicker,
  WorkflowDialog,
  WorkflowError,
  WorkflowField,
  WorkflowFormActions,
  workflowInputClass,
  workflowSelectClass,
} from "@/components/shared/workflow-form";
import { useLocations } from "@/hooks/use-inventory";
import { useBranch } from "@/hooks/use-org-context";
import {
  useConfirmGoodsReceipt,
  useConfirmSupplierBill,
  useCreateGoodsReceipt,
  useCreateSupplierBill,
  useGoodsReceipts,
  useSupplierBills,
  useSuppliers,
} from "@/hooks/use-purchasing";
import { useQueryScope } from "@/hooks/use-query-scope";
import { toPaise } from "@/lib/money";
import type { GoodsReceipt, SupplierBill } from "@/types/purchasing";

interface ReceiptLineDraft {
  key: number;
  variantId: string;
  batchId: string;
  unit: string;
  orderedQty: string;
  acceptedQty: string;
  damagedQty: string;
  rejectedQty: string;
  rate: string;
}

const newReceiptLine = (): ReceiptLineDraft => ({
  key: Date.now() + Math.random(),
  variantId: "",
  batchId: "",
  unit: "",
  orderedQty: "1",
  acceptedQty: "1",
  damagedQty: "0",
  rejectedQty: "0",
  rate: "0",
});

export function GoodsReceiptCreateDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { scope } = useQueryScope();
  const { accessibleBranches } = useBranch();
  const suppliers = useSuppliers({ pageSize: 500 });
  const locations = useLocations({ pageSize: 100 });
  const [branchId, setBranchId] = useState(
    scope.branchId ??
      (accessibleBranches.length === 1 ? accessibleBranches[0]!.id : ""),
  );
  const [supplierId, setSupplierId] = useState("");
  const [locationId, setLocationId] = useState("");
  const [lines, setLines] = useState<ReceiptLineDraft[]>([newReceiptLine()]);

  function reset() {
    setSupplierId("");
    setLocationId("");
    setLines([newReceiptLine()]);
  }

  const create = useCreateGoodsReceipt(() => {
    toast.success("Goods receipt draft created");
    onOpenChange(false);
    reset();
  });

  function updateLine(key: number, patch: Partial<ReceiptLineDraft>) {
    setLines((rows) =>
      rows.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    );
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!branchId) {
      toast.error("Select a branch");
      return;
    }
    create.mutate(
      {
        supplierId,
        locationId,
        lines: lines.map((line) => ({
          variantId: line.variantId,
          ...(line.batchId ? { batchId: line.batchId } : {}),
          orderedQty: Number(line.orderedQty),
          receivedQty:
            Number(line.acceptedQty) +
            Number(line.damagedQty) +
            Number(line.rejectedQty),
          acceptedQty: Number(line.acceptedQty),
          damagedQty: Number(line.damagedQty),
          rejectedQty: Number(line.rejectedQty),
          rate: toPaise(Number(line.rate)),
          purchaseUnit: line.unit,
        })),
      },
      { ...scope, branchId },
    );
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Receive goods"
      description="Capture accepted, damaged and rejected quantities. Confirming the GRN posts stock movements."
    >
      <form className="space-y-5" onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-3">
          <WorkflowField label="Branch" htmlFor="grn-branch">
            <select
              id="grn-branch"
              className={workflowSelectClass}
              value={branchId}
              required
              onChange={(event) => {
                setBranchId(event.target.value);
                setLocationId("");
              }}
            >
              <option value="">Select a branch</option>
              {accessibleBranches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.code} · {branch.name}
                </option>
              ))}
            </select>
          </WorkflowField>
          <WorkflowField label="Supplier" htmlFor="grn-supplier">
            <select
              id="grn-supplier"
              className={workflowSelectClass}
              value={supplierId}
              required
              onChange={(event) => setSupplierId(event.target.value)}
            >
              <option value="">Select a supplier</option>
              {(suppliers.data?.rows ?? [])
                .filter((supplier) => supplier.status === "active")
                .map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.code} · {supplier.name}
                  </option>
                ))}
            </select>
          </WorkflowField>
          <WorkflowField label="Receiving location" htmlFor="grn-location">
            <select
              id="grn-location"
              className={workflowSelectClass}
              value={locationId}
              required
              onChange={(event) => setLocationId(event.target.value)}
            >
              <option value="">Select a location</option>
              {(locations.data?.rows ?? [])
                .filter(
                  (location) =>
                    location.branchId === branchId &&
                    location.status === "active" &&
                    location.type !== "transit",
                )
                .map((location) => (
                  <option key={location.id} value={location.id}>
                    {location.name}
                  </option>
                ))}
            </select>
          </WorkflowField>
        </div>

        <div className="space-y-4">
          {lines.map((line, index) => (
            <div key={line.key} className="space-y-3 rounded-2xl border p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold">Line {index + 1}</p>
                {lines.length > 1 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setLines((rows) =>
                        rows.filter((row) => row.key !== line.key),
                      )
                    }
                  >
                    Remove
                  </Button>
                ) : null}
              </div>
              <CatalogLinePicker
                labelPrefix={`Line ${index + 1}`}
                variantId={line.variantId}
                batchId={line.batchId}
                unit={line.unit}
                unitType="purchase"
                onVariantChange={(variantId, product) =>
                  updateLine(line.key, {
                    variantId,
                    batchId: "",
                    unit: product.purchaseUnit,
                  })
                }
                onBatchChange={(batchId) => updateLine(line.key, { batchId })}
                onUnitChange={(unit) => updateLine(line.key, { unit })}
              />
              <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {(
                  [
                    ["orderedQty", "Ordered"],
                    ["acceptedQty", "Accepted"],
                    ["damagedQty", "Damaged"],
                    ["rejectedQty", "Rejected"],
                  ] as const
                ).map(([key, label]) => (
                  <WorkflowField
                    key={key}
                    label={label}
                    htmlFor={`grn-${key}-${line.key}`}
                  >
                    <input
                      id={`grn-${key}-${line.key}`}
                      className={workflowInputClass}
                      type="number"
                      min="0"
                      step="any"
                      required
                      value={line[key]}
                      onChange={(event) =>
                        updateLine(line.key, { [key]: event.target.value })
                      }
                    />
                  </WorkflowField>
                ))}
                <WorkflowField
                  label="Rate (₹)"
                  htmlFor={`grn-rate-${line.key}`}
                >
                  <input
                    id={`grn-rate-${line.key}`}
                    className={workflowInputClass}
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={line.rate}
                    onChange={(event) =>
                      updateLine(line.key, { rate: event.target.value })
                    }
                  />
                </WorkflowField>
              </div>
            </div>
          ))}
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => setLines((rows) => [...rows, newReceiptLine()])}
        >
          Add line
        </Button>
        <WorkflowError error={create.error} onRetry={create.retry} />
        <WorkflowFormActions
          pending={create.isPending}
          submitLabel="Create GRN draft"
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}

export function GoodsReceiptConfirmDialog({
  receipt,
  onClose,
}: {
  receipt: GoodsReceipt | null;
  onClose: () => void;
}) {
  const locations = useLocations({ pageSize: 100 });
  const confirm = useConfirmGoodsReceipt(() => {
    toast.success("Goods receipt posted");
    onClose();
  });
  const [damagedLocationId, setDamagedLocationId] = useState(
    receipt ? `${receipt.branchId}-damaged` : "",
  );

  return (
    <WorkflowDialog
      open={Boolean(receipt)}
      onOpenChange={(open) => !open && onClose()}
      title={`Confirm ${receipt?.grnNo ?? "goods receipt"}`}
      description="Accepted stock goes to the receiving location; damaged stock is posted separately."
      className="max-w-lg"
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!receipt) return;
          confirm.mutate(
            { id: receipt.id, request: { damagedLocationId } },
            { companyId: receipt.companyId, branchId: receipt.branchId },
          );
        }}
      >
        <WorkflowField
          label="Damaged stock location"
          htmlFor="grn-damaged-location"
        >
          <select
            id="grn-damaged-location"
            className={workflowSelectClass}
            value={damagedLocationId}
            required
            onChange={(event) => setDamagedLocationId(event.target.value)}
          >
            <option value="">Select a location</option>
            {(locations.data?.rows ?? [])
              .filter(
                (location) =>
                  location.branchId === receipt?.branchId &&
                  location.status === "active",
              )
              .map((location) => (
                <option key={location.id} value={location.id}>
                  {location.name}
                </option>
              ))}
          </select>
        </WorkflowField>
        <WorkflowError error={confirm.error} onRetry={confirm.retry} />
        <WorkflowFormActions
          pending={confirm.isPending}
          submitLabel="Post GRN"
          onCancel={onClose}
        />
      </form>
    </WorkflowDialog>
  );
}

export function SupplierBillCreateDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { scope } = useQueryScope();
  const { accessibleBranches } = useBranch();
  const receipts = useGoodsReceipts({ pageSize: 500 });
  const bills = useSupplierBills({ pageSize: 500 });
  const [branchId, setBranchId] = useState(
    scope.branchId ??
      (accessibleBranches.length === 1 ? accessibleBranches[0]!.id : ""),
  );
  const [grnIds, setGrnIds] = useState<string[]>([]);
  const [supplierInvoiceNo, setSupplierInvoiceNo] = useState("");
  const [supplierInvoiceDate, setSupplierInvoiceDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const billedGrnIds = new Set(
    (bills.data?.rows ?? []).flatMap((bill) => bill.grnIds),
  );
  const availableReceipts = (receipts.data?.rows ?? []).filter(
    (receipt) =>
      receipt.branchId === branchId &&
      receipt.status === "posted" &&
      !billedGrnIds.has(receipt.id),
  );

  function reset() {
    setGrnIds([]);
    setSupplierInvoiceNo("");
    setSupplierInvoiceDate("");
    setDueDate("");
  }

  const create = useCreateSupplierBill(() => {
    toast.success("Supplier bill draft created");
    onOpenChange(false);
    reset();
  });

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!branchId || !grnIds.length) {
      toast.error("Select a branch and at least one posted GRN");
      return;
    }
    create.mutate(
      {
        grnIds,
        supplierInvoiceNo,
        ...(supplierInvoiceDate ? { supplierInvoiceDate } : {}),
        ...(dueDate ? { dueDate } : {}),
      },
      { ...scope, branchId },
    );
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title="New supplier bill"
      description="Select posted goods receipts from one supplier. Confirming the bill creates the payable."
      className="max-w-2xl"
    >
      <form className="space-y-5" onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Branch" htmlFor="bill-branch">
            <select
              id="bill-branch"
              className={workflowSelectClass}
              value={branchId}
              required
              onChange={(event) => {
                setBranchId(event.target.value);
                setGrnIds([]);
              }}
            >
              <option value="">Select a branch</option>
              {accessibleBranches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.code} · {branch.name}
                </option>
              ))}
            </select>
          </WorkflowField>
          <WorkflowField
            label="Supplier invoice number"
            htmlFor="bill-supplier-invoice"
          >
            <input
              id="bill-supplier-invoice"
              className={workflowInputClass}
              required
              value={supplierInvoiceNo}
              onChange={(event) => setSupplierInvoiceNo(event.target.value)}
            />
          </WorkflowField>
          <WorkflowField
            label="Supplier invoice date"
            htmlFor="bill-invoice-date"
          >
            <input
              id="bill-invoice-date"
              className={workflowInputClass}
              type="date"
              value={supplierInvoiceDate}
              onChange={(event) => setSupplierInvoiceDate(event.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Due date" htmlFor="bill-due-date">
            <input
              id="bill-due-date"
              className={workflowInputClass}
              type="date"
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
            />
          </WorkflowField>
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Posted goods receipts</legend>
          {availableReceipts.length ? (
            availableReceipts.map((receipt) => (
              <label
                key={receipt.id}
                className="flex items-center gap-3 rounded-xl border p-3 text-sm"
              >
                <input
                  type="checkbox"
                  checked={grnIds.includes(receipt.id)}
                  onChange={(event) =>
                    setGrnIds((ids) =>
                      event.target.checked
                        ? [...ids, receipt.id]
                        : ids.filter((id) => id !== receipt.id),
                    )
                  }
                />
                <span className="min-w-0 flex-1">
                  {receipt.grnNo} · {receipt.supplierId}
                </span>
                <span className="text-muted-foreground">
                  {receipt.lines.length} lines
                </span>
              </label>
            ))
          ) : (
            <p className="text-muted-foreground rounded-xl border p-4 text-sm">
              No unbilled posted goods receipts are available in this branch.
            </p>
          )}
        </fieldset>
        <WorkflowError error={create.error} onRetry={create.retry} />
        <WorkflowFormActions
          pending={create.isPending}
          submitLabel="Create bill draft"
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}

export function SupplierBillConfirmDialog({
  bill,
  onClose,
}: {
  bill: SupplierBill | null;
  onClose: () => void;
}) {
  const confirm = useConfirmSupplierBill(() => {
    toast.success("Supplier bill posted");
    onClose();
  });

  return (
    <WorkflowDialog
      open={Boolean(bill)}
      onOpenChange={(open) => !open && onClose()}
      title={`Confirm ${bill?.billNo ?? "supplier bill"}`}
      description="This assigns the branch-prefixed bill number and creates the supplier payable."
      className="max-w-lg"
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!bill) return;
          confirm.mutate(
            { id: bill.id, request: {} },
            { companyId: bill.companyId, branchId: bill.branchId },
          );
        }}
      >
        <p className="text-muted-foreground text-sm">
          {bill?.lines.length ?? 0} lines · supplier {bill?.supplierId}
        </p>
        <WorkflowError error={confirm.error} onRetry={confirm.retry} />
        <WorkflowFormActions
          pending={confirm.isPending}
          submitLabel="Post supplier bill"
          onCancel={onClose}
        />
      </form>
    </WorkflowDialog>
  );
}
