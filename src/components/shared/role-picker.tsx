"use client";

import { icons, type IconName } from "@/lib/icons";
import { messages } from "@/lib/messages";
import { roles } from "@/lib/permissions";
import { cn } from "@/lib/utils";

const roleIcons: Record<string, IconName> = {
  "owner-admin": "ShieldCheck",
  "company-manager": "Building2",
  "branch-manager": "Store",
  "sales-executive": "Kanban",
  "billing-clerk": "Receipt",
  "warehouse-staff": "Boxes",
  "purchase-officer": "Truck",
  accountant: "Landmark",
  viewer: "Eye",
};

/** Demo sign-in: one card per role, keyboard-operable as a radio group. */
export function RolePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (roleId: string) => void;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-medium">
        {messages.auth.rolePicker}
      </legend>
      <div
        role="radiogroup"
        aria-label={messages.auth.chooseRole}
        className="grid grid-cols-3 gap-2"
      >
        {roles.map((role) => {
          const Icon = icons[roleIcons[role.id] ?? "User"];
          const selected = role.id === value;
          return (
            <button
              key={role.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(role.id)}
              className={cn(
                "flex min-h-[4.5rem] flex-col items-center justify-center gap-1.5 rounded-2xl border px-2 py-2.5 text-center text-xs font-medium transition-colors",
                selected
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-muted/60 hover:bg-muted text-foreground",
              )}
            >
              <Icon className="size-4" aria-hidden="true" />
              <span className="leading-tight">{role.name}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
