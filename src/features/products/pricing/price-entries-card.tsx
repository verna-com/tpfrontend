"use client";

import { EmptyState } from "@/components/shared/empty-state";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui/primitives";
import { PriceEntryRow } from "@/features/products/pricing/price-entry-row";
import type { PricingState } from "@/features/products/pricing/use-pricing-state";
import { icons } from "@/lib/icons";
import { messages } from "@/lib/messages";

function PriceEntriesTable({
  pricing,
  canViewCost,
}: {
  pricing: PricingState;
  canViewCost: boolean;
}) {
  return (
    <div className="bg-muted/45 overflow-x-auto rounded-2xl">
      <table className="w-full min-w-[760px] border-separate border-spacing-0 text-left text-sm">
        <thead>
          <tr className="text-muted-foreground text-xs uppercase">
            <th className="bg-muted/95 sticky left-0 z-10 px-3 py-3">
              <span className="sr-only">{messages.table.selectRow}</span>
            </th>
            <th className="bg-muted/95 sticky left-9 z-10 px-3 py-3">
              {messages.productMaster.columns.product}
            </th>
            {pricing.priceLists.map((list) => (
              <th key={list.id} className="px-3 py-3 text-right">
                {list.name}
              </th>
            ))}
            {canViewCost ? (
              <th className="px-3 py-3 text-right">
                {messages.productMaster.columns.cost}
              </th>
            ) : null}
            {canViewCost ? (
              <th className="px-3 py-3 text-right">
                {messages.productMaster.columns.margin}
              </th>
            ) : null}
            <th className="px-3 py-3 text-right">
              {messages.productMaster.columns.actions}
            </th>
          </tr>
        </thead>
        <tbody>
          {pricing.variants.map((variant) => {
            const product = pricing.productById.get(variant.productId);
            if (!product) return null;
            return (
              <PriceEntryRow
                key={variant.id}
                variant={variant}
                product={product}
                pricing={pricing}
                canViewCost={canViewCost}
              />
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Pagination({ pricing }: { pricing: PricingState }) {
  const { page, totalPages, setPage } = pricing;
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
      <span className="text-muted-foreground">
        {messages.table.showing} {pricing.variants.length} {messages.table.of}{" "}
        {pricing.total}
      </span>
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={page <= 1}
          onClick={() => setPage((value) => Math.max(1, value - 1))}
        >
          {messages.common.previousPage}
        </Button>
        <span className="text-muted-foreground px-1">
          {messages.common.page} {page}
        </span>
        <Button
          size="sm"
          variant="outline"
          disabled={page >= totalPages}
          onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
        >
          {messages.common.nextPage}
        </Button>
      </div>
    </div>
  );
}

export function PriceEntriesCard({
  pricing,
  canViewCost,
}: {
  pricing: PricingState;
  canViewCost: boolean;
}) {
  return (
    <Card className="min-w-0">
      <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>{messages.productMaster.priceEntries}</CardTitle>
          <CardDescription>
            {pricing.listNames.get(pricing.activePriceListId) ??
              messages.productMaster.priceList}
          </CardDescription>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <div className="relative min-w-0 flex-1 sm:w-64">
            <icons.Search
              className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2"
              aria-hidden="true"
            />
            <Input
              value={pricing.search}
              onChange={(event) => pricing.changeSearch(event.target.value)}
              placeholder={messages.productMaster.searchProducts}
              aria-label={messages.table.searchAria}
              className="pl-9"
            />
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {pricing.loading ? (
          <div className="space-y-2">
            <div className="bg-muted h-12 animate-pulse rounded-xl" />
            <div className="bg-muted h-12 animate-pulse rounded-xl" />
            <div className="bg-muted h-12 animate-pulse rounded-xl" />
          </div>
        ) : pricing.hasError ? (
          <EmptyState
            icon="AlertTriangle"
            title={messages.productMaster.errorLoading}
            description={messages.common.tryFilters}
            action={
              <Button variant="outline" onClick={pricing.retry}>
                {messages.productMaster.retry}
              </Button>
            }
          />
        ) : pricing.empty ? (
          <EmptyState
            icon="CircleDollarSign"
            title={messages.productMaster.noProductsTitle}
            description={messages.productMaster.noProductsDescription}
          />
        ) : (
          <>
            <PriceEntriesTable pricing={pricing} canViewCost={canViewCost} />
            <Pagination pricing={pricing} />
          </>
        )}
      </CardContent>
    </Card>
  );
}
