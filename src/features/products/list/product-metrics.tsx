"use client";

import { StatCard } from "@/components/shared/stat-card";
import { Skeleton } from "@/components/ui/primitives";
import type { ProductCounts } from "@/features/products/list/product-rows";
import { messages } from "@/lib/messages";

export function ProductMetrics({
  counts,
  loading,
}: {
  counts: ProductCounts;
  loading: boolean;
}) {
  return (
    <section
      aria-label={messages.productMaster.title}
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {loading ? (
        Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="rounded-card h-36" />
        ))
      ) : (
        <>
          <StatCard
            label={messages.productMaster.totalProducts}
            value={String(counts.all)}
            delta={messages.productMaster.metricDelta.total}
            detail={messages.productMaster.metricDetails.total}
            icon="Package"
            featured
          />
          <StatCard
            label={messages.productMaster.activeProducts}
            value={String(counts.active)}
            delta={messages.productMaster.metricDelta.active}
            detail={messages.productMaster.metricDetails.active}
            icon="CheckCircle2"
          />
          <StatCard
            label={messages.productMaster.draftProducts}
            value={String(counts.draft)}
            delta={messages.productMaster.metricDelta.draft}
            detail={messages.productMaster.metricDetails.draft}
            icon="FilePen"
            tone="neutral"
          />
          <StatCard
            label={messages.productMaster.missingPriceHsn}
            value={String(counts.missing)}
            delta={messages.productMaster.metricDelta.missing}
            detail={messages.productMaster.metricDetails.missing}
            icon="AlertTriangle"
            tone="warning"
          />
        </>
      )}
    </section>
  );
}
