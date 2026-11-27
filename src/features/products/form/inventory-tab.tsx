"use client";

import { Controller, type Control } from "react-hook-form";
import { Can } from "@/components/shared/can";
import { NoPermissionCard } from "@/features/products/form/no-permission-card";
import { useBranch } from "@/hooks/use-org-context";
import { messages } from "@/lib/messages";
import type { ProductValues } from "@/types/product-master.schemas";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  Label,
  Switch,
} from "@/components/ui/primitives";

export function InventoryTab({ control }: { control: Control<ProductValues> }) {
  const { accessibleBranches } = useBranch();
  return (
    <Can
      permission="products:editInventorySettings"
      fallback={<NoPermissionCard />}
    >
      <InventorySettings control={control} branches={accessibleBranches} />
    </Can>
  );
}

function InventorySettings({
  control,
  branches,
}: {
  control: Control<ProductValues>;
  branches: Array<{ id: string; name: string }>;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{messages.productMaster.inventorySettings}</CardTitle>
        <CardDescription>
          {messages.productMaster.branchSettings}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Controller
            control={control}
            name="trackBatch"
            render={({ field }) => (
              <label className="bg-muted/50 flex min-w-0 items-center justify-between gap-3 rounded-2xl p-4 text-sm font-medium">
                <span className="min-w-0">
                  {messages.productMaster.trackBatch}
                </span>
                <Switch
                  className="shrink-0"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </label>
            )}
          />
          <Controller
            control={control}
            name="trackSerial"
            render={({ field }) => (
              <label className="bg-muted/50 flex min-w-0 items-center justify-between gap-3 rounded-2xl p-4 text-sm font-medium">
                <span className="min-w-0">
                  {messages.productMaster.trackSerial}
                </span>
                <Switch
                  className="shrink-0"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </label>
            )}
          />
        </div>
        <Controller
          control={control}
          name="availableBranchIds"
          render={({ field }) => (
            <div className="space-y-3">
              <Label>{messages.productMaster.availableBranches}</Label>
              {branches.map((branch) => (
                <label
                  key={branch.id}
                  className="bg-muted/50 flex items-center gap-3 rounded-2xl p-3 text-sm"
                >
                  <Checkbox
                    checked={field.value.includes(branch.id)}
                    onCheckedChange={(checked) =>
                      field.onChange(
                        checked
                          ? [...field.value, branch.id]
                          : field.value.filter((id) => id !== branch.id),
                      )
                    }
                  />
                  {branch.name}
                </label>
              ))}
            </div>
          )}
        />
      </CardContent>
    </Card>
  );
}
