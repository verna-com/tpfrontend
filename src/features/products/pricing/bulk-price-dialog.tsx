"use client";

import {
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/primitives";
import { BulkPricePreview } from "@/features/products/pricing/bulk-price-preview";
import {
  bulkScopes,
  scopeLabel,
} from "@/features/products/pricing/pricing-utils";
import type { BulkPriceUpdate } from "@/features/products/pricing/use-bulk-price-update";
import { icons } from "@/lib/icons";
import { messages } from "@/lib/messages";
import type { PriceAdjustmentType, PriceList } from "@/types/product-master";

function ScopeStep({
  bulk,
  priceLists,
  selectedCount,
}: {
  bulk: BulkPriceUpdate;
  priceLists: PriceList[];
  selectedCount: number;
}) {
  return (
    <div className="mt-6 space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        {bulkScopes.map((scope) => (
          <label
            key={scope}
            className={`cursor-pointer rounded-2xl p-4 ${bulk.scope === scope ? "bg-primary text-primary-foreground" : "bg-muted"}`}
          >
            <input
              type="radio"
              name="bulk-scope"
              value={scope}
              checked={bulk.scope === scope}
              onChange={() => bulk.chooseScope(scope)}
              className="sr-only"
            />
            <span className="font-medium">{scopeLabel(scope)}</span>
            <span
              className={`mt-1 block text-xs ${bulk.scope === scope ? "text-primary-foreground/70" : "text-muted-foreground"}`}
            >
              {scope === "selection"
                ? `${selectedCount} ${messages.common.items}`
                : messages.productMaster.updateScope}
            </span>
          </label>
        ))}
      </div>
      {bulk.scope === "brand" || bulk.scope === "category" ? (
        <div className="space-y-2">
          <Label>{scopeLabel(bulk.scope)}</Label>
          <Select value={bulk.filterId} onValueChange={bulk.setFilterId}>
            <SelectTrigger>
              <SelectValue placeholder={messages.productMaster.updateScope} />
            </SelectTrigger>
            <SelectContent>
              {bulk.filterOptions.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}
      <div className="space-y-2">
        <Label>{messages.productMaster.priceList}</Label>
        <Select value={bulk.listId} onValueChange={bulk.setPriceListId}>
          <SelectTrigger>
            <SelectValue placeholder={messages.productMaster.priceList} />
          </SelectTrigger>
          <SelectContent>
            {priceLists.map((list) => (
              <SelectItem key={list.id} value={list.id}>
                {list.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex justify-end">
        <Button disabled={!bulk.scopeReady} onClick={() => bulk.setStep(2)}>
          {messages.common.nextPage}
        </Button>
      </div>
    </div>
  );
}

function AdjustStep({ bulk }: { bulk: BulkPriceUpdate }) {
  return (
    <div className="mt-6 space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>{messages.productMaster.roundingRule}</Label>
          <Select value={bulk.rounding} onValueChange={bulk.setRounding}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">
                {messages.common.unavailable}
              </SelectItem>
              <SelectItem value="whole">0</SelectItem>
              <SelectItem value="five">5</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>
            {bulk.adjustmentType === "percentage"
              ? messages.productMaster.percentChange
              : messages.productMaster.fixedChange}
          </Label>
          <div className="flex min-w-0 gap-2">
            <Select
              value={bulk.adjustmentType}
              onValueChange={(value) =>
                bulk.setAdjustmentType(value as PriceAdjustmentType)
              }
            >
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="percentage">
                  {messages.productMaster.percentChange}
                </SelectItem>
                <SelectItem value="fixed">
                  {messages.productMaster.fixedChange}
                </SelectItem>
              </SelectContent>
            </Select>
            <Input
              type="number"
              step="0.01"
              value={bulk.amount}
              onChange={(event) => bulk.setAmount(event.target.value)}
              aria-label={messages.productMaster.fixedChange}
              className="min-w-0 flex-1"
            />
          </div>
        </div>
      </div>
      <div className="flex flex-wrap justify-between gap-2">
        <Button variant="outline" onClick={() => bulk.setStep(1)}>
          {messages.common.previousPage}
        </Button>
        <Button
          disabled={bulk.previewPending}
          onClick={() => void bulk.previewChanges()}
        >
          {messages.productMaster.previewChanges}
        </Button>
      </div>
    </div>
  );
}

export function BulkPriceDialog({
  bulk,
  priceLists,
  selectedCount,
  failed,
  canViewCost,
}: {
  bulk: BulkPriceUpdate;
  priceLists: PriceList[];
  selectedCount: number;
  failed: boolean;
  canViewCost: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bulk-price-title"
        className="bg-card rounded-card max-h-[90vh] w-full max-w-3xl overflow-y-auto p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id="bulk-price-title" className="text-xl font-semibold">
              {messages.productMaster.bulkPriceUpdate}
            </h2>
            <p className="text-muted-foreground mt-1 text-sm">
              {messages.productMaster.updateScope}
            </p>
          </div>
          <Button
            size="icon"
            variant="ghost"
            className="shrink-0"
            onClick={bulk.reset}
            aria-label={messages.common.closeDialog}
          >
            <icons.X className="size-5" aria-hidden="true" />
          </Button>
        </div>
        {failed ? (
          <div className="bg-destructive/10 text-destructive mt-4 rounded-2xl px-4 py-3 text-sm">
            {messages.productMaster.errorLoading}
          </div>
        ) : null}
        {bulk.step === 1 ? (
          <ScopeStep
            bulk={bulk}
            priceLists={priceLists}
            selectedCount={selectedCount}
          />
        ) : null}
        {bulk.step === 2 ? <AdjustStep bulk={bulk} /> : null}
        {bulk.step === 3 && bulk.preview ? (
          <BulkPricePreview
            bulk={bulk}
            preview={bulk.preview}
            canViewCost={canViewCost}
          />
        ) : null}
      </div>
    </div>
  );
}
