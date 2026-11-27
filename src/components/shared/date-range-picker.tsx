"use client";

import { useState } from "react";
import { format, startOfMonth, startOfWeek } from "date-fns";
import {
  Button,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/primitives";
import { icons } from "@/lib/icons";
import { formatDate } from "@/lib/formatters";
import { messages } from "@/lib/messages";
import { useLocaleSettings } from "@/hooks/use-locale-settings";

export interface DateRangeValue {
  from: string;
  to: string;
}
const localDate = (value: Date) => format(value, "yyyy-MM-dd");

export function DateRangePicker({
  value,
  onChange,
}: {
  value: DateRangeValue;
  onChange: (value: DateRangeValue) => void;
}) {
  const [open, setOpen] = useState(false);
  const localeSettings = useLocaleSettings();
  const today = new Date();
  const fiscalStartMonth = localeSettings.financialYearStartMonth - 1;
  const presets = [
    {
      label: messages.common.today,
      range: { from: localDate(today), to: localDate(today) },
    },
    {
      label: messages.common.thisWeek,
      range: {
        from: localDate(startOfWeek(today, { weekStartsOn: 1 })),
        to: localDate(today),
      },
    },
    {
      label: messages.common.thisMonth,
      range: { from: localDate(startOfMonth(today)), to: localDate(today) },
    },
    {
      label: messages.common.thisFY,
      range: {
        from: localDate(
          new Date(
            today.getMonth() >= fiscalStartMonth
              ? today.getFullYear()
              : today.getFullYear() - 1,
            fiscalStartMonth,
            1,
          ),
        ),
        to: localDate(today),
      },
    },
  ];
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" className="justify-start gap-2">
          <icons.CalendarClock
            className="text-muted-foreground size-4"
            aria-hidden="true"
          />
          {value.from && value.to
            ? `${formatDate(value.from, localeSettings.dateFormat)} – ${formatDate(value.to, localeSettings.dateFormat)}`
            : messages.common.selectDateRange}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80">
        <h3 className="text-sm font-semibold">
          {messages.common.selectDateRange}
        </h3>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {presets.map((preset) => (
            <Button
              key={preset.label}
              size="sm"
              variant="secondary"
              onClick={() => {
                onChange(preset.range);
                setOpen(false);
              }}
            >
              {preset.label}
            </Button>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label
              htmlFor="range-from"
              className="text-muted-foreground text-xs"
            >
              {messages.common.from}
            </label>
            <Input
              id="range-from"
              type="date"
              value={value.from}
              onChange={(event) =>
                onChange({ ...value, from: event.target.value })
              }
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="range-to" className="text-muted-foreground text-xs">
              {messages.common.to}
            </label>
            <Input
              id="range-to"
              type="date"
              value={value.to}
              onChange={(event) =>
                onChange({ ...value, to: event.target.value })
              }
            />
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
