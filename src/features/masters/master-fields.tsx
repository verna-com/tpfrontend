import type { ReactNode } from "react";
import type { UseFormRegister } from "react-hook-form";
import { messages } from "@/lib/messages";
import { Button, Input, Label } from "@/components/ui/primitives";
import type { FormValues } from "@/features/masters/master-schemas";

type Register = UseFormRegister<FormValues>;

export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      {error ? <p className="text-destructive text-xs">{error}</p> : null}
    </div>
  );
}

export function TextField({
  register,
  name,
  label,
  error,
  type = "text",
}: {
  register: Register;
  name: string;
  label: string;
  error?: string;
  type?: string;
}) {
  return (
    <Field label={label} error={error}>
      <Input type={type} {...register(name)} />
    </Field>
  );
}

export function SelectField({
  register,
  name,
  label,
  options,
}: {
  register: Register;
  name: string;
  label: string;
  options: readonly string[];
}) {
  return (
    <Field label={label}>
      <select
        className="border-border bg-background focus-visible:ring-brand h-10 w-full rounded-full border px-3 text-sm outline-none focus-visible:ring-2"
        {...register(name)}
      >
        {options.map((option) => (
          <option value={option} key={option}>
            {option}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function CheckField({
  register,
  name,
  label,
}: {
  register: Register;
  name: string;
  label: string;
}) {
  return (
    <label className="flex items-center gap-2 self-end pb-2 text-sm">
      <input
        type="checkbox"
        className="accent-brand size-4"
        {...register(name)}
      />
      {label}
    </label>
  );
}

export function FormActions({
  busy,
  onCancel,
}: {
  busy: boolean;
  onCancel: () => void;
}) {
  return (
    <div className="flex justify-end gap-2 pt-3">
      <Button type="button" variant="secondary" onClick={onCancel}>
        {messages.common.cancel}
      </Button>
      <Button type="submit" disabled={busy}>
        {busy ? messages.common.loading : messages.productMaster.saveChanges}
      </Button>
    </div>
  );
}
