"use client";

import { Can } from "@/components/shared/can";
import { NoPermissionCard } from "@/features/products/form/no-permission-card";
import { messages } from "@/lib/messages";
import type { PriceList } from "@/types/product-master";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";

export function PricingTab({ priceLists }: { priceLists: PriceList[] }) {
  return (
    <Can permission="products:managePricing" fallback={<NoPermissionCard />}>
      <Card>
        <CardHeader>
          <CardTitle>{messages.productMaster.tabs.pricing}</CardTitle>
          <CardDescription>
            {messages.productMaster.priceEntries}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {priceLists
            .filter((list) => list.status === "active")
            .map((list) => (
              <div
                key={list.id}
                className="bg-muted/50 flex min-w-0 items-center justify-between gap-3 rounded-2xl p-4"
              >
                <span className="min-w-0 truncate text-sm font-medium">
                  {list.name}
                </span>
                <Badge
                  className="shrink-0"
                  variant={list.isDefault ? "success" : "default"}
                >
                  {list.taxInclusive
                    ? messages.productMaster.taxRate
                    : messages.productMaster.sellingPrice}
                </Badge>
              </div>
            ))}
        </CardContent>
      </Card>
    </Can>
  );
}
