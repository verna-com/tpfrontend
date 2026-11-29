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
import { usePriceEntries, usePriceLists } from "@/hooks/use-product-master";
import { useQueryScope } from "@/hooks/use-query-scope";
import {
  useConfirmInvoice,
  useCreateInvoiceDraft,
  useCustomers,
} from "@/hooks/use-sales";
import { toPaise, toRupees } from "@/lib/money";
import type { Product } from "@/types/product-master";
import type { SalesInvoice } from "@/types/sales";

interface InvoiceLineDraft {
  key: number;
  variantId: string;
  batchId: string;
  unit: string;
  quantity: string;
  rate: string;
  discount: string;
}

const newLine = (): InvoiceLineDraft => ({
  key: Date.now() + Math.random(),
  variantId: "",
  batchId: "",
  unit: "",
  quantity: "1",
  rate: "0",
  discount: "0",
});

export function InvoiceCreateDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { scope } = useQueryScope();
  const { accessibleBranches } = useBranch();
  const customers = useCustomers({ pageSize: 500 });
  const priceEntries = usePriceEntries({ pageSize: 5000 });
  const priceLists = usePriceLists({ pageSize: 50 });
  const [branchId, setBranchId] = useState(
    scope.branchId ??
      (accessibleBranches.length === 1 ? accessibleBranches[0]!.id : ""),
  );
  const [customerId, setCustomerId] = useState("");
  const [lines, setLines] = useState<InvoiceLineDraft[]>([newLine()]);
  const [notes, setNotes] = useState("");
  const customer = customers.data?.rows.find((item) => item.id === customerId);
  const defaultPriceList =
    priceLists.data?.rows.find((item) => item.isDefault)?.id ??
    priceLists.data?.rows[0]?.id ??
    "";
  const priceListId = customer?.priceListId ?? defaultPriceList;

  function reset() {
    setCustomerId("");
    setLines([newLine()]);
    setNotes("");
  }

  const createDraft = useCreateInvoiceDraft(() => {
    toast.success("Invoice draft created");
    onOpenChange(false);
    reset();
  });

  function updateLine(key: number, patch: Partial<InvoiceLineDraft>) {
    setLines((rows) =>
      rows.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    );
  }

  function selectVariant(key: number, variantId: string, product: Product) {
    const entry = priceEntries.data?.rows.find(
      (item) =>
        item.variantId === variantId && item.priceListId === priceListId,
    );
    updateLine(key, {
      variantId,
      batchId: "",
      unit: product.saleUnit,
      rate: toRupees(entry?.price ?? 0).toString(),
    });
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!branchId) {
      toast.error("Select a branch");
      return;
    }
    createDraft.mutate(
      {
        customerId,
        lines: lines.map((line) => ({
          variantId: line.variantId,
          ...(line.batchId ? { batchId: line.batchId } : {}),
          quantity: Number(line.quantity),
          unit: line.unit,
          rate: toPaise(Number(line.rate)),
          discountType: "percent",
          discountValue: Number(line.discount),
        })),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      },
      { ...scope, branchId },
    );
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title="New invoice draft"
      description="Create a draft first. Confirming it posts stock and the customer ledger."
    >
      <form className="space-y-5" onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Branch" htmlFor="invoice-branch">
            <select
              id="invoice-branch"
              className={workflowSelectClass}
              value={branchId}
              required
              onChange={(event) => setBranchId(event.target.value)}
            >
              <option value="">Select a branch</option>
              {accessibleBranches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.code} · {branch.name}
                </option>
              ))}
            </select>
          </WorkflowField>
          <WorkflowField label="Customer" htmlFor="invoice-customer">
            <select
              id="invoice-customer"
              className={workflowSelectClass}
              value={customerId}
              required
              onChange={(event) => setCustomerId(event.target.value)}
            >
              <option value="">Select a customer</option>
              {(customers.data?.rows ?? [])
                .filter((item) => item.status === "active")
                .map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.code} · {item.name}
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
                unitType="sale"
                onVariantChange={(variantId, product) =>
                  selectVariant(line.key, variantId, product)
                }
                onBatchChange={(batchId) => updateLine(line.key, { batchId })}
                onUnitChange={(unit) => updateLine(line.key, { unit })}
              />
              <div className="grid gap-3 sm:grid-cols-3">
                <WorkflowField
                  label="Quantity"
                  htmlFor={`invoice-qty-${line.key}`}
                >
                  <input
                    id={`invoice-qty-${line.key}`}
                    className={workflowInputClass}
                    type="number"
                    min="0.01"
                    step="any"
                    required
                    value={line.quantity}
                    onChange={(event) =>
                      updateLine(line.key, { quantity: event.target.value })
                    }
                  />
                </WorkflowField>
                <WorkflowField
                  label="Rate (₹)"
                  htmlFor={`invoice-rate-${line.key}`}
                >
                  <input
                    id={`invoice-rate-${line.key}`}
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
                <WorkflowField
                  label="Discount %"
                  htmlFor={`invoice-discount-${line.key}`}
                >
                  <input
                    id={`invoice-discount-${line.key}`}
                    className={workflowInputClass}
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={line.discount}
                    onChange={(event) =>
                      updateLine(line.key, { discount: event.target.value })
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
          onClick={() => setLines((rows) => [...rows, newLine()])}
        >
          Add line
        </Button>
        <WorkflowField label="Notes" htmlFor="invoice-notes">
          <textarea
            id="invoice-notes"
            className={`${workflowInputClass} h-24 py-3`}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        </WorkflowField>
        <WorkflowError error={createDraft.error} onRetry={createDraft.retry} />
        <WorkflowFormActions
          pending={createDraft.isPending}
          submitLabel="Create draft"
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}

export function InvoiceConfirmDialog({
  invoice,
  onClose,
}: {
  invoice: SalesInvoice | null;
  onClose: () => void;
}) {
  const locations = useLocations({ pageSize: 100 });
  const confirm = useConfirmInvoice(() => {
    toast.success("Invoice posted");
    onClose();
  });
  const [locationId, setLocationId] = useState(
    invoice?.branchId ? `${invoice.branchId}-main` : "",
  );

  return (
    <WorkflowDialog
      open={Boolean(invoice)}
      onOpenChange={(open) => !open && onClose()}
      title={`Confirm ${invoice?.invoiceNo ?? "invoice"}`}
      description="This posts the sale, reduces stock and creates the customer open item."
      className="max-w-lg"
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!invoice) return;
          confirm.mutate(
            { id: invoice.id, request: { locationId } },
            { companyId: invoice.companyId, branchId: invoice.branchId },
          );
        }}
      >
        <WorkflowField
          label="Sellable stock location"
          htmlFor="invoice-confirm-location"
        >
          <select
            id="invoice-confirm-location"
            className={workflowSelectClass}
            value={locationId}
            required
            onChange={(event) => setLocationId(event.target.value)}
          >
            <option value="">Select a location</option>
            {(locations.data?.rows ?? [])
              .filter(
                (location) =>
                  location.branchId === invoice?.branchId &&
                  location.isSellable &&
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
          submitLabel="Post invoice"
          onCancel={onClose}
        />
      </form>
    </WorkflowDialog>
  );
}
