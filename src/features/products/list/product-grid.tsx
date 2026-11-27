"use client";

import Link from "next/link";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card, Skeleton } from "@/components/ui/primitives";
import {
  priceRangeLabel,
  type ProductRow,
} from "@/features/products/list/product-rows";
import { icons } from "@/lib/icons";
import { messages } from "@/lib/messages";

export function ProductGrid({
  rows,
  loading,
}: {
  rows: ProductRow[];
  loading: boolean;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {loading
        ? Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="rounded-card h-52" />
          ))
        : rows.map((row) => (
            <Card key={row.id} className="surface-lift overflow-hidden p-5">
              <div className="bg-muted mb-4 grid h-28 place-items-center rounded-2xl">
                <icons.Package
                  className="text-muted-foreground size-10"
                  aria-hidden="true"
                />
              </div>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link
                    href={`/products/${row.id}`}
                    className="font-semibold hover:underline"
                  >
                    {row.name}
                  </Link>
                  <p className="text-muted-foreground mt-1 text-xs">
                    {row.brandName} · {row.divisionName}
                  </p>
                </div>
                <StatusBadge status={row.status} className="shrink-0" />
              </div>
              <div className="text-muted-foreground mt-5 flex items-center justify-between gap-3 text-sm">
                <span className="min-w-0">
                  {messages.productMaster.priceRange}
                </span>
                <span className="text-foreground shrink-0 text-right font-semibold tabular-nums">
                  {priceRangeLabel(row)}
                </span>
              </div>
            </Card>
          ))}
    </div>
  );
}
