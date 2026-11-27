"use client";

import { Button, Input } from "@/components/ui/primitives";
import {
  currentDate,
  entryKey,
  inputDate,
  marginFor,
  type EditState,
} from "@/features/products/pricing/pricing-utils";
import type { PricingState } from "@/features/products/pricing/use-pricing-state";
import { useLocaleSettings } from "@/hooks/use-locale-settings";
import { formatINR } from "@/lib/formatters";
import { icons } from "@/lib/icons";
import { messages } from "@/lib/messages";
import { toRupees } from "@/lib/money";
import type { PriceEntry, Product, Variant } from "@/types/product-master";

/** One variant's price in one list: a button that opens an inline editor. */
function PriceCell({
  entry,
  edit,
  onEdit,
  onSave,
  onCancel,
  onStart,
}: {
  entry: PriceEntry | undefined;
  /** Set while this cell is being edited. */
  edit: EditState | null;
  onEdit: (edit: EditState) => void;
  onSave: () => void;
  onCancel: () => void;
  onStart: () => void;
}) {
  const localeSettings = useLocaleSettings();
  return (
    <td className="px-3 py-3 text-right align-top tabular-nums">
      {edit ? (
        <div className="flex min-w-36 flex-col items-end gap-1.5">
          <Input
            autoFocus
            type="number"
            min="0"
            step="0.01"
            value={edit.price}
            onChange={(event) => onEdit({ ...edit, price: event.target.value })}
            className="h-9 text-right"
            aria-label={messages.productMaster.sellingPrice}
          />
          <Input
            type="date"
            value={edit.effectiveFrom}
            onChange={(event) =>
              onEdit({ ...edit, effectiveFrom: event.target.value })
            }
            className="h-9 text-right text-xs"
            aria-label={messages.productMaster.effectiveFrom}
          />
          <span className="flex gap-1">
            <Button size="sm" onClick={onSave}>
              {messages.productMaster.saveChanges}
            </Button>
            <Button size="sm" variant="ghost" onClick={onCancel}>
              {messages.common.cancel}
            </Button>
          </span>
        </div>
      ) : (
        <button
          type="button"
          className="hover:bg-card rounded-xl px-2 py-1 font-medium"
          onClick={onStart}
        >
          {entry
            ? formatINR(entry.price, false, localeSettings)
            : messages.common.unavailable}
        </button>
      )}
    </td>
  );
}

export function PriceEntryRow({
  variant,
  product,
  pricing,
  canViewCost,
}: {
  variant: Variant;
  product: Product;
  pricing: PricingState;
  canViewCost: boolean;
}) {
  const localeSettings = useLocaleSettings();
  const { edit, entryByKey, activePriceListId } = pricing;
  const activeEntry = entryByKey.get(entryKey(variant.id, activePriceListId));
  return (
    <tr className="group hover:bg-card/70">
      <td className="bg-muted/95 sticky left-0 px-3 py-3 align-top">
        <input
          type="checkbox"
          checked={pricing.selectedVariantIds.has(variant.id)}
          onChange={(event) =>
            pricing.toggleVariant(variant.id, event.target.checked)
          }
          aria-label={messages.table.selectRow}
          className="accent-accent size-4"
        />
      </td>
      <td className="bg-muted/95 sticky left-9 px-3 py-3 align-top">
        <div className="font-medium">{product.name}</div>
        <div className="text-muted-foreground mt-1 text-xs">{variant.sku}</div>
      </td>
      {pricing.priceLists.map((list) => {
        const entry = entryByKey.get(entryKey(variant.id, list.id));
        const editing =
          edit?.variantId === variant.id && edit.priceListId === list.id;
        return (
          <PriceCell
            key={list.id}
            entry={entry}
            edit={editing ? edit : null}
            onEdit={pricing.setEdit}
            onSave={() => void pricing.saveEntry()}
            onCancel={() => pricing.setEdit(null)}
            onStart={() =>
              pricing.setEdit({
                variantId: variant.id,
                priceListId: list.id,
                price: entry ? String(toRupees(entry.price)) : "0",
                effectiveFrom: inputDate(entry?.effectiveFrom ?? currentDate()),
              })
            }
          />
        );
      })}
      {canViewCost ? (
        <td className="px-3 py-3 text-right align-top tabular-nums">
          {formatINR(variant.costPrice, false, localeSettings)}
        </td>
      ) : null}
      {canViewCost ? (
        <td className="px-3 py-3 text-right align-top tabular-nums">
          {activeEntry
            ? `${marginFor(activeEntry.price, variant.costPrice).toFixed(1)}%`
            : messages.common.unavailable}
        </td>
      ) : null}
      <td className="px-3 py-3 text-right align-top">
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={messages.productMaster.priceHistory}
          onClick={() => pricing.showHistory(variant.id)}
        >
          <icons.History className="size-4" aria-hidden="true" />
        </Button>
      </td>
    </tr>
  );
}
