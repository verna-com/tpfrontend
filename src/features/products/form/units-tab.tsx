"use client";

import { useState } from "react";
import type { Control, UseFormSetValue } from "react-hook-form";
import { UnitConversionCalculator } from "@/features/products/unit-conversion-calculator";
import {
  ChoiceField,
  ChoiceSelect,
} from "@/features/products/form/choice-select";
import { useNames } from "@/hooks/use-names";
import { messages } from "@/lib/messages";
import type { ProductValues } from "@/types/product-master.schemas";
import type { Unit, UnitConversion } from "@/types/product-master";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui/primitives";

/**
 * The half-entered conversion. Called by the form, not the tab, so it survives
 * a tab switch.
 */
export function useConversionDraft(
  conversions: ProductValues["unitConversions"],
  setValue: UseFormSetValue<ProductValues>,
) {
  const [conversionDraft, setConversionDraft] = useState<UnitConversion>({
    baseUnit: "",
    alternateUnits: [],
  });
  const [alternateUnit, setAlternateUnit] = useState("");
  const [factor, setFactor] = useState("1");

  function addConversion(): void {
    const parsedFactor = Number(factor);
    if (
      !conversionDraft.baseUnit ||
      !alternateUnit ||
      !Number.isFinite(parsedFactor) ||
      parsedFactor <= 0
    )
      return;
    setValue(
      "unitConversions",
      [
        ...conversions,
        {
          baseUnit: conversionDraft.baseUnit,
          alternateUnits: [
            ...conversionDraft.alternateUnits,
            { unit: alternateUnit, factorToBase: parsedFactor },
          ],
        },
      ],
      { shouldDirty: true },
    );
    setAlternateUnit("");
    setFactor("1");
  }

  return {
    conversionDraft,
    setConversionDraft,
    alternateUnit,
    setAlternateUnit,
    factor,
    setFactor,
    addConversion,
  };
}

export function UnitsTab({
  control,
  units,
  conversions,
  draft,
}: {
  control: Control<ProductValues>;
  units: Unit[];
  conversions: ProductValues["unitConversions"];
  draft: ReturnType<typeof useConversionDraft>;
}) {
  const unitNames = useNames(units);
  const selectedUnitName = (id: string) => unitNames.get(id) ?? id;
  const unitOptions = units.map((unit) => ({
    value: unit.id,
    label: `${unit.name} (${unit.symbol})`,
  }));
  const {
    conversionDraft,
    setConversionDraft,
    alternateUnit,
    setAlternateUnit,
    factor,
    setFactor,
    addConversion,
  } = draft;

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
      <Card>
        <CardHeader>
          <CardTitle>{messages.productMaster.unitsAndConversions}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <ChoiceField
            control={control}
            name="saleUnit"
            label={messages.productMaster.saleUnit}
            options={unitOptions}
          />
          <ChoiceField
            control={control}
            name="purchaseUnit"
            label={messages.productMaster.purchaseUnit}
            options={unitOptions}
          />
          <ChoiceField
            control={control}
            name="stockUnit"
            label={messages.productMaster.stockUnit}
            options={unitOptions}
          />
          <div className="border-border/70 space-y-3 rounded-2xl border p-4">
            <p className="text-sm font-semibold">
              {messages.productMaster.addConversion}
            </p>
            <ChoiceSelect
              label={messages.productMaster.baseUnit}
              value={conversionDraft.baseUnit || "none"}
              onChange={(value) =>
                setConversionDraft({
                  baseUnit: value === "none" ? "" : value,
                  alternateUnits: conversionDraft.alternateUnits,
                })
              }
              options={units.map((unit) => ({
                value: unit.id,
                label: unit.name,
              }))}
            />
            <ChoiceSelect
              label={messages.productMaster.alternateUnits}
              value={alternateUnit || "none"}
              onChange={(value) =>
                setAlternateUnit(value === "none" ? "" : value)
              }
              options={units
                .filter((unit) => unit.id !== conversionDraft.baseUnit)
                .map((unit) => ({ value: unit.id, label: unit.name }))}
            />
            <label className="space-y-2 text-sm font-medium">
              <span>{messages.productMaster.factorToBase}</span>
              <Input
                type="number"
                min="0.0001"
                step="0.0001"
                value={factor}
                onChange={(event) => setFactor(event.target.value)}
              />
            </label>
            <Button type="button" variant="secondary" onClick={addConversion}>
              {messages.productMaster.addConversion}
            </Button>
          </div>
          <ul className="space-y-2">
            {conversions.map((conversion, index) => (
              <li
                key={`${conversion.baseUnit}-${index}`}
                className="bg-muted/50 rounded-2xl p-3 text-sm"
              >
                <span className="font-medium">
                  {selectedUnitName(conversion.baseUnit)}
                </span>{" "}
                →{" "}
                {conversion.alternateUnits
                  .map(
                    (item) =>
                      `${selectedUnitName(item.unit)} × ${item.factorToBase}`,
                  )
                  .join(", ")}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
      <UnitConversionCalculator conversions={conversions} units={units} />
    </div>
  );
}
