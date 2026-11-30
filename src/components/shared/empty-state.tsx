import type { ReactNode } from "react";
import { icons, type IconName } from "@/lib/icons";
import { messages } from "@/lib/messages";

export function EmptyState({
  icon = "Package",
  title = messages.common.noRecords,
  description = messages.common.tryFilters,
  action,
}: {
  icon?: IconName;
  title?: string;
  description?: string;
  action?: ReactNode;
}) {
  const Icon = icons[icon];
  return (
    <div className="rounded-card border-border bg-card/60 flex min-h-64 flex-col items-center justify-center border border-dashed px-6 py-12 text-center">
      <span className="bg-brand/10 text-brand-ink mb-4 grid size-14 place-items-center rounded-2xl">
        <Icon className="size-6" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="text-muted-foreground mt-2 max-w-sm text-sm">
        {description}
      </p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
