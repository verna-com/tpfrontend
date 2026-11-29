"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  CatalogLinePicker,
  WorkflowDialog,
  WorkflowError,
  WorkflowField,
  WorkflowFormActions,
  workflowInputClass,
  workflowSelectClass,
} from "@/components/shared/workflow-form";
import {
  useLocations,
  usePostStockMovement,
  useUpdatePurchaseThreshold,
} from "@/hooks/use-inventory";
import { useBranch } from "@/hooks/use-org-context";
import { useQueryScope } from "@/hooks/use-query-scope";
import { toPaise } from "@/lib/money";
import type { Product } from "@/types/product-master";

export function StockAdjustmentDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { scope } = useQueryScope();
  const { accessibleBranches } = useBranch();
  const locations = useLocations({ pageSize: 100 });

  const [branchId, setBranchId] = useState(
    scope.branchId ??
      (accessibleBranches.length === 1 ? accessibleBranches[0]!.id : ""),
  );
  const [direction, setDirection] = useState<"in" | "out">("in");
  const [locationId, setLocationId] = useState("");
  const [variantId, setVariantId] = useState("");
  const [batchId, setBatchId] = useState("");
  const [unit, setUnit] = useState("");
  const [product, setProduct] = useState<Product | null>(null);
  const [qty, setQty] = useState("1");
  const [unitCost, setUnitCost] = useState("0");
  const [notes, setNotes] = useState("");

  const post = usePostStockMovement();

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!branchId || !locationId || !variantId || !product) {
      toast.error("Select branch, location and product");
      return;
    }
    const quantity = Number(qty) || 0;
    if (quantity <= 0) {
      toast.error("Quantity must be greater than zero");
      return;
    }
    const baseUnit = product.unitConversions[0]?.baseUnit ?? product.saleUnit;
    const conversionFactor =
      product.unitConversions[0]?.alternateUnits.find((a) => a.unit === unit)
        ?.factorToBase ?? 1;
    const quantityBase =
      unit === baseUnit ? quantity : quantity * conversionFactor;

    post.mutate(
      {
        movement: {
          movementType:
            direction === "in" ? "ADJUSTMENT_GAIN" : "ADJUSTMENT_LOSS",
          variantId,
          ...(batchId ? { batchId } : {}),
          ...(direction === "in"
            ? { toLocationId: locationId }
            : { fromLocationId: locationId }),
          quantityBase,
          enteredQuantity: quantity,
          enteredUnit: unit || baseUnit,
          unitCost: toPaise(Number(unitCost) || 0),
          referenceType: "manual-adjustment",
          notes: notes.trim() || "Manual stock entry",
          createdBy: "user-01",
          companyId: scope.companyId ?? "company-tp",
          branchId,
        },
        conversion: product.unitConversions,
        trackBatch: product.trackBatch,
        trackSerial: product.trackSerial,
      },
      {
        onSuccess: () => {
          toast.success(
            direction === "in"
              ? "Stock IN posted to ledger"
              : "Stock OUT posted to ledger",
          );
          setVariantId("");
          setBatchId("");
          setQty("1");
          setNotes("");
          onOpenChange(false);
        },
      },
    );
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Manual stock entry (In / Out)"
      description="Post an opening, stock-in or stock-out adjustment directly to the stock ledger."
    >
      <form className="space-y-4" onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-3">
          <WorkflowField label="Entry type" htmlFor="stk-dir">
            <select
              id="stk-dir"
              className={workflowSelectClass}
              value={direction}
              onChange={(e) => setDirection(e.target.value as "in" | "out")}
            >
              <option value="in">Stock IN (increase)</option>
              <option value="out">Stock OUT (reduce)</option>
            </select>
          </WorkflowField>
          <WorkflowField label="Branch" htmlFor="stk-branch">
            <select
              id="stk-branch"
              className={workflowSelectClass}
              value={branchId}
              required
              onChange={(e) => {
                setBranchId(e.target.value);
                setLocationId("");
              }}
            >
              <option value="">Select branch</option>
              {accessibleBranches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} · {b.name}
                </option>
              ))}
            </select>
          </WorkflowField>
          <WorkflowField label="Location" htmlFor="stk-loc">
            <select
              id="stk-loc"
              className={workflowSelectClass}
              value={locationId}
              required
              onChange={(e) => setLocationId(e.target.value)}
            >
              <option value="">Select location</option>
              {(locations.data?.rows ?? [])
                .filter((l) => l.branchId === branchId && l.status === "active")
                .map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
            </select>
          </WorkflowField>
        </div>

        <CatalogLinePicker
          labelPrefix="Product"
          variantId={variantId}
          batchId={batchId}
          unit={unit}
          unitType={direction === "in" ? "purchase" : "sale"}
          onVariantChange={(id, prod) => {
            setVariantId(id);
            setProduct(prod);
            setUnit(direction === "in" ? prod.purchaseUnit : prod.saleUnit);
            setBatchId("");
          }}
          onBatchChange={setBatchId}
          onUnitChange={setUnit}
        />

        <div className="grid gap-3 sm:grid-cols-3">
          <WorkflowField label="Quantity" htmlFor="stk-qty">
            <input
              id="stk-qty"
              type="number"
              min="0.01"
              step="any"
              className={workflowInputClass}
              value={qty}
              required
              onChange={(e) => setQty(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Unit cost (₹)" htmlFor="stk-cost">
            <input
              id="stk-cost"
              type="number"
              min="0"
              step="0.01"
              className={workflowInputClass}
              value={unitCost}
              onChange={(e) => setUnitCost(e.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Remarks" htmlFor="stk-notes">
            <input
              id="stk-notes"
              className={workflowInputClass}
              value={notes}
              placeholder="Reason / reference"
              onChange={(e) => setNotes(e.target.value)}
            />
          </WorkflowField>
        </div>

        <WorkflowError error={post.error} />
        <WorkflowFormActions
          pending={post.isPending}
          submitLabel="Post stock entry"
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}

export function ThresholdEditDialog({
  target,
  onClose,
}: {
  target: {
    variantId: string;
    locationId: string;
    name: string;
    currentThreshold?: number;
  } | null;
  onClose: () => void;
}) {
  const [threshold, setThreshold] = useState(
    target?.currentThreshold !== undefined
      ? String(target.currentThreshold)
      : "10",
  );
  const update = useUpdatePurchaseThreshold(() => {
    toast.success("Purchase threshold updated");
    onClose();
  });

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!target) return;
    update.mutate({
      variantId: target.variantId,
      locationId: target.locationId,
      purchaseThreshold: Math.max(0, Number(threshold) || 0),
    });
  }

  return (
    <WorkflowDialog
      open={Boolean(target)}
      onOpenChange={(open) => !open && onClose()}
      title={`Set threshold · ${target?.name ?? ""}`}
      description="Low-stock alert triggers when current stock falls at or below this threshold."
      className="max-w-md"
    >
      <form className="space-y-4" onSubmit={submit}>
        <WorkflowField
          label="Minimum purchase threshold (base units)"
          htmlFor="thr-val"
        >
          <input
            id="thr-val"
            type="number"
            min="0"
            className={workflowInputClass}
            value={threshold}
            required
            onChange={(e) => setThreshold(e.target.value)}
          />
        </WorkflowField>
        <WorkflowError error={update.error} />
        <WorkflowFormActions
          pending={update.isPending}
          submitLabel="Save threshold"
          onCancel={onClose}
        />
      </form>
    </WorkflowDialog>
  );
}
