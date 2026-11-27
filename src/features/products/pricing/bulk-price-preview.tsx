"use client";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/primitives";
import {
  entryKey,
  hasNegativeMargin,
} from "@/features/products/pricing/pricing-utils";
import type { BulkPriceUpdate } from "@/features/products/pricing/use-bulk-price-update";
import { useLocaleSettings } from "@/hooks/use-locale-settings";
import { formatINR } from "@/lib/formatters";
import { icons } from "@/lib/icons";
import { messages } from "@/lib/messages";
import type { BulkPriceAdjustmentPreview } from "@/types/product-master";

/** Last wizard step: before and after prices, then confirm. */
export function BulkPricePreview({
  bulk,
  preview,
  canViewCost,
}: {
  bulk: BulkPriceUpdate;
  preview: BulkPriceAdjustmentPreview;
  canViewCost: boolean;
}) {
  const localeSettings = useLocaleSettings();
  const negativeMargin = hasNegativeMargin(preview);
  return (
    <div className="mt-6 space-y-5">
      <div className="bg-muted/50 overflow-x-auto rounded-2xl">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead>
            <tr className="text-muted-foreground text-xs uppercase">
              <th className="px-3 py-3">{messages.productMaster.sku}</th>
              <th className="px-3 py-3 text-right">
                {messages.productMaster.before}
              </th>
              <th className="px-3 py-3 text-right">
                {messages.productMaster.after}
              </th>
              {canViewCost ? (
                <th className="px-3 py-3 text-right">
                  {messages.productMaster.margin}
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {preview.rows.map((row) => (
              <tr
                key={entryKey(row.variantId, row.priceListId)}
                className="border-border/60 border-t"
              >
                <td className="px-3 py-3">{row.sku}</td>
                <td className="px-3 py-3 text-right tabular-nums">
                  {formatINR(row.before, false, localeSettings)}
                </td>
                <td className="px-3 py-3 text-right tabular-nums">
                  {formatINR(row.after, false, localeSettings)}
                </td>
                {canViewCost ? (
                  <td
                    className={`px-3 py-3 text-right tabular-nums ${row.marginPercent <= 0 ? "text-destructive" : ""}`}
                  >
                    {row.marginPercent.toFixed(1)}%
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {preview.rows.length === 0 ? (
        <EmptyState
          icon="CircleDollarSign"
          title={messages.common.noRecords}
          description={messages.common.tryFilters}
        />
      ) : null}
      {negativeMargin ? (
        <div className="bg-destructive/10 text-destructive rounded-2xl p-4 text-sm">
          <div className="flex items-start gap-2">
            <icons.AlertTriangle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="font-medium">
                {messages.productMaster.negativeMarginWarning}
              </p>
              <label className="mt-3 flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={bulk.negativeConfirmed}
                  onChange={(event) =>
                    bulk.setNegativeConfirmed(event.target.checked)
                  }
                  className="accent-accent size-4"
                />
                {messages.productMaster.confirmNegativeMargin}
              </label>
            </div>
          </div>
        </div>
      ) : null}
      <div className="flex flex-wrap justify-between gap-2">
        <Button variant="outline" onClick={() => bulk.setStep(2)}>
          {messages.common.previousPage}
        </Button>
        <Button
          variant="destructive"
          disabled={
            bulk.confirmPending ||
            preview.rows.length === 0 ||
            (negativeMargin && !bulk.negativeConfirmed)
          }
          onClick={() => void bulk.confirmChanges()}
        >
          {messages.common.confirm}
        </Button>
      </div>
    </div>
  );
}
