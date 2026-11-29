"use client";

import { icons } from "@/lib/icons";
import { loginMethods, type LoginMethodId } from "@/lib/login-methods";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

/**
 * Demo sign-in: three method tabs (Admin / Manager / Employee). Selecting a
 * method only prefills a sample account for that role; the typed email is
 * what decides the signed-in role.
 */
export function LoginMethodPicker({
  value,
  onChange,
}: {
  value: LoginMethodId;
  onChange: (method: LoginMethodId) => void;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-medium">
        {messages.auth.methodTitle}
      </legend>
      <div
        role="tablist"
        aria-label={messages.auth.chooseMethod}
        className="grid grid-cols-3 gap-2"
      >
        {loginMethods.map((method) => {
          const Icon = icons[method.icon];
          const selected = method.id === value;
          return (
            <button
              key={method.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => onChange(method.id)}
              className={cn(
                "flex min-h-[5.25rem] flex-col items-center justify-center gap-1 rounded-2xl border px-2 py-2.5 text-center transition-colors",
                selected
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-muted/60 text-foreground hover:bg-muted",
              )}
            >
              <Icon className="size-4" aria-hidden="true" />
              <span className="text-xs leading-tight font-medium">
                {method.label}
              </span>
              <span
                className={cn(
                  "text-[10px] leading-tight",
                  selected
                    ? "text-primary-foreground/75"
                    : "text-muted-foreground",
                )}
              >
                {method.description}
              </span>
            </button>
          );
        })}
      </div>
      <p className="text-muted-foreground text-xs leading-5">
        {messages.auth.methodHint}
      </p>
    </fieldset>
  );
}
