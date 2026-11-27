"use client";

import { useState } from "react";
import {
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/primitives";
import { formatINR, getCurrencySymbol } from "@/lib/formatters";
import { useUnitConversion } from "@/hooks/use-unit-conversion";
import { useLocaleSettings } from "@/hooks/use-locale-settings";
import { messages } from "@/lib/messages";
import { toPaise, toRupees, type Paise } from "@/lib/money";

export function MoneyInput({
  value,
  onValueChange,
  label = messages.common.amount,
  id = "money-input",
}: {
  /** Paise. The field shows and accepts rupees. */
  value: Paise;
  onValueChange: (value: Paise) => void;
  label?: string;
  id?: string;
}) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(String(toRupees(value)));
  const localeSettings = useLocaleSettings();
  const display = focused
    ? draft
    : formatINR(value, false, localeSettings)
        .replace(getCurrencySymbol(localeSettings), "")
        .trim();
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <span
          className="text-muted-foreground absolute top-1/2 left-4 -translate-y-1/2 text-sm font-semibold"
          aria-hidden="true"
        >
          {getCurrencySymbol(localeSettings)}
        </span>
        <Input
          id={id}
          type="text"
          inputMode="decimal"
          className="pl-9 text-right tabular-nums"
          value={display}
          onFocus={() => {
            setFocused(true);
            setDraft(String(toRupees(value)));
          }}
          onChange={(event) => {
            const next = event.target.value
              .replace(/,/g, "")
              .replace(/[^\d.]/g, "");
            setDraft(next);
            const parsed = Number(next);
            onValueChange(Number.isFinite(parsed) ? toPaise(parsed) : 0);
          }}
          onBlur={() => setFocused(false)}
          aria-label={label}
        />
      </div>
    </div>
  );
}

const units = ["pcs", "box", "kg", "m", "sq.ft", "bag"];

export function QuantityInput({
  value,
  unit,
  onValueChange,
  onUnitChange,
  label = messages.common.quantity,
}: {
  value: number;
  unit: string;
  onValueChange: (value: number) => void;
  onUnitChange: (unit: string) => void;
  label?: string;
}) {
  const id = label.toLowerCase().replaceAll(" ", "-");
  const { convertQuantity } = useUnitConversion();
  const handleUnitChange = (nextUnit: string) => {
    onValueChange(convertQuantity(value, unit, nextUnit));
    onUnitChange(nextUnit);
  };
  return (
    <div className="space-y-2">
      <label htmlFor={`${id}-value`} className="text-sm font-medium">
        {label}
      </label>
      <div className="flex gap-2">
        <Input
          id={`${id}-value`}
          type="number"
          min="0"
          step="0.01"
          value={value}
          onChange={(event) => onValueChange(Number(event.target.value))}
          className="tabular-nums"
        />
        <Select value={unit} onValueChange={handleUnitChange}>
          <SelectTrigger
            className="w-28"
            aria-label={`${label} ${messages.common.unit}`}
          >
            <SelectValue>{unit}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {units.map((item) => (
              <SelectItem key={item} value={item}>
                {item}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
