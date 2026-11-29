"use client";

import { useId, type ReactNode } from "react";
import { useBatches } from "@/hooks/use-inventory";
import { useProducts, useVariants } from "@/hooks/use-product-master";
import type { Product } from "@/types/product-master";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/primitives";

export const workflowInputClass =
  "border-input bg-card focus-visible:border-ring focus-visible:ring-ring/20 h-11 w-full rounded-2xl border px-3 text-sm outline-none focus-visible:ring-2";
export const workflowSelectClass = workflowInputClass;

export function WorkflowDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  className = "max-w-3xl",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={`max-h-[90vh] overflow-y-auto ${className}`}>
        <DialogTitle>{title}</DialogTitle>
        {description ? (
          <DialogDescription>{description}</DialogDescription>
        ) : null}
        <div className="mt-5">{children}</div>
      </DialogContent>
    </Dialog>
  );
}

export function WorkflowField({
  label,
  htmlFor,
  children,
  hint,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {hint ? <p className="text-muted-foreground text-xs">{hint}</p> : null}
    </div>
  );
}

export function WorkflowFormActions({
  pending,
  submitLabel,
  onCancel,
}: {
  pending: boolean;
  submitLabel: string;
  onCancel: () => void;
}) {
  return (
    <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
      <Button type="button" variant="outline" onClick={onCancel}>
        Cancel
      </Button>
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : submitLabel}
      </Button>
    </div>
  );
}

export function WorkflowError({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry?: () => void;
}) {
  if (!error) return null;
  return (
    <div role="alert" className="text-destructive space-y-2 text-sm">
      <p>
        {error instanceof Error
          ? error.message
          : "The workflow could not be saved."}
      </p>
      {onRetry ? (
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          Retry the same submission
        </Button>
      ) : null}
    </div>
  );
}

/** Product, shade batch and stock unit selection shared by invoice and GRN lines. */
export function CatalogLinePicker({
  variantId,
  batchId,
  unit,
  unitType,
  labelPrefix,
  onVariantChange,
  onBatchChange,
  onUnitChange,
}: {
  variantId: string;
  batchId: string;
  unit: string;
  unitType: "sale" | "purchase";
  labelPrefix: string;
  onVariantChange: (variantId: string, product: Product) => void;
  onBatchChange: (batchId: string) => void;
  onUnitChange: (unit: string) => void;
}) {
  const id = useId();
  const products = useProducts({ pageSize: 5000 });
  const variants = useVariants({ pageSize: 5000 });
  const batches = useBatches({ pageSize: 5000 });
  const productMap = new Map(
    (products.data?.rows ?? []).map((product) => [product.id, product]),
  );
  const variantMap = new Map(
    (variants.data?.rows ?? []).map((variant) => [variant.id, variant]),
  );
  const selectedVariant = variantMap.get(variantId);
  const selectedProduct = selectedVariant
    ? productMap.get(selectedVariant.productId)
    : undefined;
  const variantBatches = (batches.data?.rows ?? []).filter(
    (batch) => batch.variantId === variantId && batch.status === "active",
  );
  const units = selectedProduct
    ? [
        ...new Set(
          selectedProduct.unitConversions.flatMap((conversion) => [
            conversion.baseUnit,
            ...conversion.alternateUnits.map((alternate) => alternate.unit),
          ]),
        ),
      ]
    : [];

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <WorkflowField
        label={`${labelPrefix} product / variant`}
        htmlFor={`${id}-variant`}
      >
        <select
          id={`${id}-variant`}
          className={workflowSelectClass}
          value={variantId}
          required
          onChange={(event) => {
            const nextVariant = variantMap.get(event.target.value);
            const product = nextVariant
              ? productMap.get(nextVariant.productId)
              : undefined;
            if (nextVariant && product)
              onVariantChange(nextVariant.id, product);
          }}
        >
          <option value="">Select a product</option>
          {(variants.data?.rows ?? [])
            .filter((variant) => {
              const product = productMap.get(variant.productId);
              return (
                product?.status === "active" && variant.status === "active"
              );
            })
            .map((variant) => (
              <option key={variant.id} value={variant.id}>
                {productMap.get(variant.productId)?.name ?? variant.sku} ·{" "}
                {variant.sku}
              </option>
            ))}
        </select>
      </WorkflowField>

      {selectedProduct?.trackBatch ? (
        <WorkflowField
          label={`${labelPrefix} shade batch`}
          htmlFor={`${id}-batch`}
        >
          <select
            id={`${id}-batch`}
            className={workflowSelectClass}
            value={batchId}
            required
            onChange={(event) => onBatchChange(event.target.value)}
          >
            <option value="">Select a batch</option>
            {variantBatches.map((batch) => (
              <option key={batch.id} value={batch.id}>
                {batch.batchNo}
                {batch.shadeCode ? ` · ${batch.shadeCode}` : ""}
              </option>
            ))}
          </select>
        </WorkflowField>
      ) : null}

      <WorkflowField
        label={`${labelPrefix} ${unitType === "sale" ? "sale" : "purchase"} unit`}
        htmlFor={`${id}-unit`}
      >
        <select
          id={`${id}-unit`}
          className={workflowSelectClass}
          value={unit}
          required
          disabled={!selectedProduct}
          onChange={(event) => onUnitChange(event.target.value)}
        >
          <option value="">Select a unit</option>
          {units.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </WorkflowField>
    </div>
  );
}
