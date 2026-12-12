"use client";

import {
  Controller,
  type Control,
  type UseFormSetValue,
} from "react-hook-form";
import { ChoiceSelect } from "@/features/products/form/choice-select";
import { messages } from "@/lib/messages";
import type { ProductValues } from "@/types/product-master.schemas";
import type { GstRate, HsnCode } from "@/types/product-tax-master";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui/primitives";

export function TaxTab({
  control,
  setValue,
  hsnCodes,
  taxRates,
}: {
  control: Control<ProductValues>;
  setValue: UseFormSetValue<ProductValues>;
  /** HSN codes and GST rates from the Admin > Masters records. */
  hsnCodes: HsnCode[];
  taxRates: GstRate[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{messages.productMaster.taxHsn}</CardTitle>
        <CardDescription>
          {messages.productMaster.hsnRequiredForPublish}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5 md:grid-cols-2">
        <Controller
          control={control}
          name="hsnCode"
          render={({ field, fieldState }) => (
            <ChoiceSelect
              label={messages.productMaster.taxCode}
              value={field.value || "none"}
              onChange={(value) => {
                const code = value === "none" ? "" : value;
                field.onChange(code);
                // The HSN master gives the default GST rate for this code.
                const hsn = hsnCodes.find((row) => row.code === code);
                if (hsn?.gstRateId) setValue("taxId", hsn.gstRateId);
              }}
              options={hsnCodes.map((hsn) => ({
                value: hsn.code,
                label: `${hsn.code} · ${hsn.description}`,
              }))}
              error={fieldState.error?.message}
              allowNone
            />
          )}
        />
        <Controller
          control={control}
          name="taxId"
          render={({ field, fieldState }) => (
            <ChoiceSelect
              label={messages.productMaster.taxRate}
              value={field.value || "none"}
              onChange={(value) =>
                field.onChange(value === "none" ? "" : value)
              }
              options={taxRates.map((rate) => ({
                value: rate.id,
                label: `${rate.code} (${rate.percent}%)`,
              }))}
              error={fieldState.error?.message}
              allowNone
            />
          )}
        />
        <Controller
          control={control}
          name="warrantyMonths"
          render={({ field, fieldState }) => (
            <label className="space-y-2 text-sm font-medium">
              <span>{messages.productMaster.warrantyMonths}</span>
              <Input
                type="number"
                min="0"
                value={field.value}
                onChange={(event) =>
                  field.onChange(Number(event.target.value) || 0)
                }
                aria-invalid={fieldState.invalid}
              />
              {fieldState.error ? (
                <p
                  className="text-destructive text-xs font-medium"
                  role="alert"
                >
                  {fieldState.error.message}
                </p>
              ) : null}
            </label>
          )}
        />
      </CardContent>
    </Card>
  );
}
