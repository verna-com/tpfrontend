"use client";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/primitives";
import { entryKey } from "@/features/products/pricing/pricing-utils";
import { useLocaleSettings } from "@/hooks/use-locale-settings";
import { formatDate, formatINR } from "@/lib/formatters";
import { icons } from "@/lib/icons";
import { messages } from "@/lib/messages";
import type { PriceEntry, Product, Variant } from "@/types/product-master";

export function PriceHistoryDrawer({
  variant,
  product,
  entries,
  listNames,
  onClose,
}: {
  variant: Variant;
  product: Product | undefined;
  entries: PriceEntry[];
  listNames: Map<string, string>;
  onClose: () => void;
}) {
  const localeSettings = useLocaleSettings();
  return (
    <div className="fixed inset-0 z-40 bg-black/20" onClick={onClose}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={messages.productMaster.priceHistory}
        onClick={(event) => event.stopPropagation()}
        className="bg-card fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-muted-foreground text-xs">{variant.sku}</p>
            <h2 className="mt-1 text-xl font-semibold">
              {product?.name ?? messages.productMaster.priceHistory}
            </h2>
          </div>
          <Button
            size="icon"
            variant="ghost"
            className="shrink-0"
            onClick={onClose}
            aria-label={messages.common.closeDialog}
          >
            <icons.X className="size-5" aria-hidden="true" />
          </Button>
        </div>
        <div className="mt-6 space-y-3">
          {entries.length ? (
            entries.map((entry) => (
              <div
                key={entryKey(entry.variantId, entry.priceListId)}
                className="bg-muted rounded-2xl p-4"
              >
                <div className="flex min-w-0 items-center justify-between gap-3">
                  <span className="min-w-0 truncate font-medium">
                    {listNames.get(entry.priceListId) ??
                      messages.productMaster.priceList}
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums">
                    {formatINR(entry.price, false, localeSettings)}
                  </span>
                </div>
                <div className="text-muted-foreground mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                  <span>
                    {messages.productMaster.effectiveFrom}:{" "}
                    {formatDate(entry.effectiveFrom, undefined, localeSettings)}
                  </span>
                  <span>
                    {messages.productMaster.changedBy}:{" "}
                    {entry.changedBy || messages.common.unavailable}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <EmptyState
              icon="History"
              title={messages.common.noRecords}
              description={messages.common.tryFilters}
            />
          )}
        </div>
      </aside>
    </div>
  );
}
