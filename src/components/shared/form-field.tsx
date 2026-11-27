"use client";

import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";
import { Input, Label, Textarea } from "@/components/ui/primitives";

export function FormField<TFieldValues extends FieldValues>({
  control,
  name,
  label,
  placeholder,
  type = "text",
  multiline = false,
}: {
  control: Control<TFieldValues>;
  name: FieldPath<TFieldValues>;
  label: string;
  placeholder?: string;
  type?: string;
  multiline?: boolean;
}) {
  const id = `field-${String(name).replaceAll(".", "-")}`;
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <div className="space-y-2">
          <Label htmlFor={id}>{label}</Label>
          {multiline ? (
            <Textarea
              id={id}
              placeholder={placeholder}
              aria-invalid={fieldState.invalid}
              aria-describedby={fieldState.error ? `${id}-error` : undefined}
              {...field}
              value={String(field.value ?? "")}
            />
          ) : (
            <Input
              id={id}
              type={type}
              placeholder={placeholder}
              aria-invalid={fieldState.invalid}
              aria-describedby={fieldState.error ? `${id}-error` : undefined}
              {...field}
              value={String(field.value ?? "")}
            />
          )}
          {fieldState.error ? (
            <p
              id={`${id}-error`}
              role="alert"
              className="text-destructive text-xs font-medium"
            >
              {fieldState.error.message}
            </p>
          ) : null}
        </div>
      )}
    />
  );
}
