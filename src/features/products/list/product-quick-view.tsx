"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/primitives";
import {
  priceRangeLabel,
  type ProductRow,
} from "@/features/products/list/product-rows";
import { icons } from "@/lib/icons";
import { messages } from "@/lib/messages";

function Detail({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="mt-1 text-sm font-medium">{value}</p>
    </div>
  );
}

export function ProductQuickView({
  row,
  onClose,
}: {
  row: ProductRow | undefined;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-40 bg-black/20"
      role="presentation"
      onClick={onClose}
    >
      <aside
        className="bg-card fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto p-6 shadow-2xl"
        role="dialog"
        aria-label={messages.productMaster.quickView}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-muted-foreground text-xs font-semibold tracking-[0.16em] uppercase">
              {messages.productMaster.quickView}
            </p>
            <h2 className="mt-2 text-2xl font-semibold">
              {row?.name ?? messages.common.unavailable}
            </h2>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0"
            aria-label={messages.common.closeDialog}
            onClick={onClose}
          >
            <icons.X className="size-4" aria-hidden="true" />
          </Button>
        </div>
        {row ? (
          <div className="mt-8 space-y-5">
            <div className="bg-muted grid h-40 place-items-center rounded-2xl">
              <icons.Package
                className="text-muted-foreground size-12"
                aria-hidden="true"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={row.status} />
              <span className="bg-muted rounded-full px-3 py-1 text-xs">
                {row.brandName}
              </span>
              <span className="bg-muted rounded-full px-3 py-1 text-xs">
                {row.divisionName}
              </span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Detail
                label={messages.productMaster.columns.category}
                value={row.categoryName}
              />
              <Detail
                label={messages.productMaster.columns.variants}
                value={row.variantCount}
              />
              <Detail
                label={messages.productMaster.columns.hsn}
                value={row.hsnCode || messages.common.unavailable}
              />
              <Detail
                label={messages.productMaster.priceRange}
                value={priceRangeLabel(row)}
              />
            </div>
            <Button asChild className="w-full">
              <Link href={`/products/${row.id}`}>
                {messages.productMaster.viewProduct}
              </Link>
            </Button>
          </div>
        ) : (
          <p className="text-muted-foreground mt-8 text-sm">
            {messages.common.noRecords}
          </p>
        )}
      </aside>
    </div>
  );
}
