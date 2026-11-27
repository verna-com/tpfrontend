"use client";

import { useMemo, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui/primitives";
import { formatQty } from "@/lib/formatters";
import { messages } from "@/lib/messages";
import { useAppStore } from "@/store/use-app-store";
import type { Unit, UnitConversion } from "@/types/product-master";

function convertQuantity(
  quantity: number,
  fromUnit: string,
  toUnit: string,
  conversions: UnitConversion[],
): number | null {
  for (const conversion of conversions) {
    const fromFactor =
      fromUnit === conversion.baseUnit
        ? 1
        : conversion.alternateUnits.find((item) => item.unit === fromUnit)
            ?.factorToBase;
    const toFactor =
      toUnit === conversion.baseUnit
        ? 1
        : conversion.alternateUnits.find((item) => item.unit === toUnit)
            ?.factorToBase;
    if (
      fromFactor !== undefined &&
      toFactor !== undefined &&
      fromFactor > 0 &&
      toFactor > 0
    ) {
      return (quantity * fromFactor) / toFactor;
    }
  }
  return null;
}

export function UnitConversionCalculator({
  conversions,
  units,
}: {
  conversions: UnitConversion[];
  units: Unit[];
}) {
  const localeSettings = useAppStore((state) => state.localeSettings);
  const unitIds = useMemo(
    () =>
      Array.from(
        new Set(
          conversions.flatMap((conversion) => [
            conversion.baseUnit,
            ...conversion.alternateUnits.map((item) => item.unit),
          ]),
        ),
      ),
    [conversions],
  );
  const initialUnit =
    conversions[0]?.alternateUnits[0]?.unit ?? conversions[0]?.baseUnit ?? "";
  const [sourceUnit, setSourceUnit] = useState(initialUnit);
  const [quantity, setQuantity] = useState(25);
  const targets = unitIds.filter((unitId) => unitId !== sourceUnit);
  const invalidFactors = conversions.some((conversion) =>
    conversion.alternateUnits.some((item) => item.factorToBase <= 0),
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>{messages.productMaster.conversionCalculator}</CardTitle>
        <CardDescription>{messages.productMaster.description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {invalidFactors ? (
          <p className="text-destructive text-sm" role="alert">
            {messages.productMaster.invalidConversion}
          </p>
        ) : null}
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr]">
          <label className="space-y-2 text-sm font-medium">
            <span>{messages.productMaster.enterQuantity}</span>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={quantity}
              onChange={(event) => {
                const next = Number(event.target.value);
                if (Number.isFinite(next) && next >= 0) setQuantity(next);
              }}
            />
          </label>
          <label className="space-y-2 text-sm font-medium">
            <span>{messages.productMaster.saleUnit}</span>
            <select
              value={sourceUnit}
              onChange={(event) => setSourceUnit(event.target.value)}
              className="border-input bg-card focus-visible:border-ring focus-visible:ring-ring/20 h-11 w-full rounded-full border px-4 text-sm outline-none focus-visible:ring-2"
            >
              {unitIds.map((unitId) => (
                <option key={unitId} value={unitId}>
                  {units.find((unit) => unit.id === unitId)?.name ?? unitId}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="text-muted-foreground text-sm">
          {formatQty(
            quantity,
            units.find((unit) => unit.id === sourceUnit)?.symbol ?? sourceUnit,
            localeSettings,
          )}
        </p>
        {targets.length ? (
          <dl
            className="border-border grid gap-2 rounded-2xl border p-4 sm:grid-cols-2"
            aria-live="polite"
          >
            {targets.map((targetUnit) => {
              const converted = convertQuantity(
                quantity,
                sourceUnit,
                targetUnit,
                conversions,
              );
              const target = units.find((unit) => unit.id === targetUnit);
              if (converted === null || !target) return null;
              return (
                <div
                  key={targetUnit}
                  className="bg-muted/50 flex min-w-0 items-center justify-between gap-3 rounded-xl px-3 py-2"
                >
                  <dt className="text-muted-foreground min-w-0 truncate text-sm">
                    {target.name}
                  </dt>
                  <dd className="shrink-0 font-semibold tabular-nums">
                    {formatQty(converted, target.symbol, localeSettings)}
                  </dd>
                </div>
              );
            })}
          </dl>
        ) : (
          <p className="text-muted-foreground text-sm">
            {messages.common.unavailable}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
