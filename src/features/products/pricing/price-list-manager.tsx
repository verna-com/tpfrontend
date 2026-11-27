"use client";

import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";
import { statusVariant } from "@/features/products/pricing/pricing-utils";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";
import type { PriceList } from "@/types/product-master";

export function PriceListManager({
  priceLists,
  loading,
  activePriceListId,
  divisionName,
  onSelect,
}: {
  priceLists: PriceList[];
  loading: boolean;
  activePriceListId: string;
  divisionName: string | undefined;
  onSelect: (id: string) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{messages.productMaster.priceListManager}</CardTitle>
        <CardDescription>
          {divisionName ?? messages.common.allDivisions}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {loading ? (
          <div className="space-y-2">
            <div className="bg-muted h-14 animate-pulse rounded-2xl" />
            <div className="bg-muted h-14 animate-pulse rounded-2xl" />
          </div>
        ) : (
          priceLists.map((list) => {
            const active = activePriceListId === list.id;
            return (
              <button
                key={list.id}
                type="button"
                onClick={() => onSelect(list.id)}
                className={`w-full rounded-2xl p-3 text-left transition ${active ? "bg-primary text-primary-foreground shadow-sm" : "bg-muted hover:bg-muted/70"}`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="font-medium">{list.name}</span>
                  {list.isDefault ? (
                    <Badge
                      variant="outline"
                      className={
                        active
                          ? "border-primary-foreground/40 text-primary-foreground"
                          : ""
                      }
                    >
                      {messages.productMaster.defaultList}
                    </Badge>
                  ) : null}
                </span>
                <span
                  className={`mt-1 block text-xs ${active ? "text-primary-foreground/70" : "text-muted-foreground"}`}
                >
                  {list.taxInclusive
                    ? messages.localeSettings.taxSystem
                    : messages.productMaster.sellingPrice}
                </span>
                <Badge
                  variant={statusVariant(list.status)}
                  // Status colours have no contrast on the selected (primary) card.
                  className={cn(
                    "mt-2",
                    active &&
                      "bg-primary-foreground/15 text-primary-foreground",
                  )}
                >
                  {list.status === "active"
                    ? messages.status.active
                    : messages.status.inactive}
                </Badge>
              </button>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
