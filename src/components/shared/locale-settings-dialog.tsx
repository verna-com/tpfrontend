"use client";

import { Controller, useForm, type Control } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import "@/lib/zod-config";
import { z } from "zod";
import { toast } from "sonner";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/primitives";
import { FormField } from "@/components/shared/form-field";
import { useAppStore } from "@/store/use-app-store";
import { defaultLocale } from "@/lib/formatters";
import { messages } from "@/lib/messages";
import { localeSettingsSchema } from "@/types/schemas";
import type { LocaleSettings } from "@/types/domain";

type SettingsValues = z.infer<typeof localeSettingsSchema>;
type SelectFieldName =
  "country" | "currency" | "dateFormat" | "financialYearStartMonth";
type Choice = { value: string; label: string };

function SettingsSelect({
  control,
  name,
  label,
  choices,
}: {
  control: Control<SettingsValues>;
  name: SelectFieldName;
  label: string;
  choices: Choice[];
}) {
  const id = `locale-${name}`;
  const errorId = `${id}-error`;
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const value = String(field.value ?? "");
        const selectedLabel =
          choices.find((choice) => choice.value === value)?.label ?? value;
        return (
          <div className="space-y-2">
            <Label htmlFor={id}>{label}</Label>
            <Select
              value={value}
              onValueChange={(next) =>
                field.onChange(
                  name === "financialYearStartMonth" ? Number(next) : next,
                )
              }
            >
              <SelectTrigger
                id={id}
                className="w-full"
                aria-label={label}
                aria-invalid={fieldState.invalid}
                aria-describedby={fieldState.error ? errorId : undefined}
              >
                <SelectValue>{selectedLabel}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {choices.map((choice) => (
                  <SelectItem key={choice.value} value={choice.value}>
                    {choice.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {fieldState.error ? (
              <p id={errorId} role="alert" className="text-destructive text-xs">
                {fieldState.error.message}
              </p>
            ) : null}
          </div>
        );
      }}
    />
  );
}

function SettingsForm({
  initialSettings,
  onClose,
}: {
  initialSettings: LocaleSettings;
  onClose: () => void;
}) {
  const setLocaleSettings = useAppStore((state) => state.setLocaleSettings);
  const form = useForm<SettingsValues>({
    resolver: zodResolver(localeSettingsSchema),
    defaultValues: initialSettings,
  });
  const countries: Choice[] = [
    { value: "India", label: messages.localeSettings.india },
    { value: "United States", label: messages.localeSettings.unitedStates },
    { value: "United Kingdom", label: messages.localeSettings.unitedKingdom },
    {
      value: "United Arab Emirates",
      label: messages.localeSettings.unitedArabEmirates,
    },
  ];
  const currencies: Choice[] = [
    { value: "INR", label: messages.localeSettings.indianRupee },
    { value: "USD", label: messages.localeSettings.usDollar },
    { value: "GBP", label: messages.localeSettings.poundSterling },
    { value: "AED", label: messages.localeSettings.dirham },
  ];
  const dateFormats: Choice[] = [
    { value: "dd/MM/yyyy", label: messages.localeSettings.formatDMY },
    { value: "MM/dd/yyyy", label: messages.localeSettings.formatMDY },
    { value: "yyyy-MM-dd", label: messages.localeSettings.formatYMD },
  ];
  const months = messages.localeSettings.months.map((label, index) => ({
    value: String(index + 1),
    label,
  }));

  const save = form.handleSubmit((values) => {
    setLocaleSettings(values);
    toast.success(messages.localeSettings.saved);
    onClose();
  });

  return (
    <form onSubmit={save} className="mt-5 space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <SettingsSelect
          control={form.control}
          name="country"
          label={messages.localeSettings.country}
          choices={countries}
        />
        <SettingsSelect
          control={form.control}
          name="currency"
          label={messages.localeSettings.currency}
          choices={currencies}
        />
        <FormField
          control={form.control}
          name="taxSystem"
          label={messages.localeSettings.taxSystem}
        />
        <FormField
          control={form.control}
          name="taxCode"
          label={messages.localeSettings.taxCode}
        />
        <SettingsSelect
          control={form.control}
          name="dateFormat"
          label={messages.localeSettings.dateFormat}
          choices={dateFormats}
        />
        <SettingsSelect
          control={form.control}
          name="financialYearStartMonth"
          label={messages.localeSettings.financialYearStart}
          choices={months}
        />
        <div className="space-y-2">
          <Label htmlFor="locale-language">
            {messages.localeSettings.language}
          </Label>
          <Input
            id="locale-language"
            value={messages.localeSettings.english}
            readOnly
            aria-describedby="locale-language-note"
          />
          <p
            id="locale-language-note"
            className="text-muted-foreground text-xs"
          >
            {messages.localeSettings.languageNote}
          </p>
        </div>
      </div>
      <div className="border-border/70 flex flex-wrap justify-between gap-3 border-t pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={() => form.reset(defaultLocale)}
        >
          {messages.localeSettings.restoreDefaults}
        </Button>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            {messages.common.cancel}
          </Button>
          <Button type="submit">{messages.localeSettings.save}</Button>
        </div>
      </div>
    </form>
  );
}

export function LocaleSettingsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const settings = useAppStore((state) => state.localeSettings);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogTitle className="text-lg font-semibold">
          {messages.localeSettings.title}
        </DialogTitle>
        <DialogDescription className="text-muted-foreground mt-1 text-sm">
          {messages.localeSettings.description}
        </DialogDescription>
        {open ? (
          <SettingsForm
            key={JSON.stringify(settings)}
            initialSettings={settings}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
