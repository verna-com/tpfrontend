"use client";

import { messages } from "@/lib/messages";
import type { AttributeDefinition } from "@/types/product-master";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";

export function AttributesTab({
  attributes,
}: {
  attributes: AttributeDefinition[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{messages.productMaster.attributes}</CardTitle>
        <CardDescription>
          {messages.productMaster.selectVariantAxes}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {attributes.length ? (
          attributes.map((attribute) => (
            <div
              key={attribute.id}
              className="bg-muted/50 flex min-w-0 items-center justify-between gap-3 rounded-2xl p-4"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium">{attribute.name}</p>
                <p className="text-muted-foreground text-xs">
                  {attribute.type} ·{" "}
                  {(attribute.options ?? []).join(", ") ||
                    messages.common.unavailable}
                </p>
              </div>
              <Badge
                className="shrink-0"
                variant={attribute.isVariantAxis ? "info" : "default"}
              >
                {attribute.isVariantAxis
                  ? messages.productMaster.variantAxes
                  : attribute.type}
              </Badge>
            </div>
          ))
        ) : (
          <p className="text-muted-foreground text-sm">
            {messages.common.unavailable}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
