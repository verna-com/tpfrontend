"use client";

import { useId } from "react";
import { Controller, type Control, type FieldPath } from "react-hook-form";
import { messages } from "@/lib/messages";
import type { ProductValues } from "@/types/product-master.schemas";
import {
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/primitives";

export interface ChoiceOption {
  value: string;
  label: string;
}

export function ChoiceField<T extends ProductValues>({
  control,
  name,
  label,
  options,
  onChange,
}: {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  options: ChoiceOption[];
  onChange?: (value: string) => void;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <ChoiceSelect
          label={label}
          value={String(field.value ?? "")}
          onChange={(value) => {
            field.onChange(value);
            onChange?.(value);
          }}
          options={options}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}

export function ChoiceSelect({
  label,
  value,
  onChange,
  options,
  error,
  disabled = false,
  allowNone = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: ChoiceOption[];
  error?: string;
  disabled?: boolean;
  allowNone?: boolean;
}) {
  const id = useId();
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Select
        value={value || (allowNone ? "none" : undefined)}
        onValueChange={onChange}
        disabled={disabled}
      >
        <SelectTrigger
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        >
          <SelectValue placeholder={label} />
        </SelectTrigger>
        <SelectContent>
          {allowNone ? (
            <SelectItem value="none">{messages.common.unavailable}</SelectItem>
          ) : null}
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error ? (
        <p
          id={`${id}-error`}
          className="text-destructive text-xs font-medium"
          role="alert"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
