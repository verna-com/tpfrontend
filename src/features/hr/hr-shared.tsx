"use client";

import type { ReactNode } from "react";
import { useOrganization } from "@/hooks/use-org-context";
import { formatDate } from "@/lib/formatters";
import { Card, CardContent } from "@/components/ui/primitives";
import { StatusPill } from "@/components/shared/status-pill";

export function HrStatGrid({
  items,
}: {
  items: Array<{ label: string; value: ReactNode; hint?: string }>;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <Card key={item.label}>
          <CardContent className="p-4">
            <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
              {item.label}
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">
              {item.value}
            </p>
            {item.hint ? (
              <p className="text-muted-foreground mt-1 text-xs">{item.hint}</p>
            ) : null}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function DetailList({ children }: { children: ReactNode }) {
  return <dl className="grid gap-3 sm:grid-cols-2">{children}</dl>;
}

export function Detail({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
        {label}
      </dt>
      <dd className="mt-0.5 text-sm break-words">{children || "—"}</dd>
    </div>
  );
}

export function StatusCell({ value }: { value: string }) {
  return <StatusPill value={value} />;
}

export function DateCell({ value }: { value: string | undefined }) {
  return value ? <>{formatDate(value, "d MMM yyyy")}</> : <>—</>;
}

export function useBranchName() {
  const organization = useOrganization();
  return (branchId: string | undefined) =>
    organization.branches.find((branch) => branch.id === branchId)?.name ??
    branchId ??
    "—";
}

export const departmentOptions = [
  "Sales",
  "Accounts",
  "Warehouse",
  "Human Resources",
  "Billing",
  "Procurement",
  "Operations",
] as const;

export const candidateStages = [
  "applied",
  "screening",
  "technical",
  "hr-round",
  "offered",
  "hired",
  "rejected",
] as const;

export function ProgressBar({ value }: { value: number }) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className="flex min-w-24 items-center gap-2">
      <div
        className="bg-muted h-1.5 w-full overflow-hidden rounded-full"
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${clamped}% complete`}
      >
        <div
          className="bg-primary h-full rounded-full"
          style={{ width: `${clamped}%` }}
        />
      </div>
      <span className="text-muted-foreground text-xs tabular-nums">
        {clamped}%
      </span>
    </div>
  );
}
