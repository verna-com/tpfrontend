import type { ReactNode } from "react";
import { icons, type IconName } from "@/lib/icons";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  delta,
  detail,
  icon,
  featured = false,
  tone = "positive",
  sparklineSlot,
}: {
  label: string;
  value: string;
  delta: string;
  detail: string;
  icon: IconName;
  featured?: boolean;
  tone?: "positive" | "warning" | "neutral";
  sparklineSlot?: ReactNode;
}) {
  const Icon = icons[icon];
  const Indicator =
    tone === "warning"
      ? icons.AlertTriangle
      : tone === "neutral"
        ? icons.CircleDashed
        : icons.ArrowUpRight;
  // rounded-xl is a full pill on one line, and stays a rounded box (not an
  // oval) when a long label wraps on a phone-width card.
  const indicatorClass = cn(
    "inline-flex items-center gap-1 rounded-xl px-2.5 py-1 font-semibold",
    featured
      ? "bg-white/20"
      : tone === "warning"
        ? "bg-warning/10 text-warning"
        : tone === "neutral"
          ? "bg-muted text-muted-foreground"
          : "bg-success/10 text-success",
  );
  return (
    <Card
      className={
        featured
          ? "surface-lift overflow-hidden border-transparent bg-[linear-gradient(135deg,var(--accent-gradient-from),var(--accent-gradient-to))] text-white"
          : "surface-lift"
      }
    >
      <div className="flex items-start justify-between gap-2 p-4 sm:gap-4 sm:p-6">
        <div className="min-w-0">
          <p
            className={
              featured
                ? "text-sm text-white/80"
                : "text-muted-foreground text-sm"
            }
          >
            {label}
          </p>
          <p className="mt-3 text-2xl font-semibold tracking-tight [overflow-wrap:anywhere] tabular-nums sm:text-3xl">
            {value}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className={indicatorClass}>
              <Indicator
                className="size-4 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              {delta}
            </span>
            <span
              className={featured ? "text-white/75" : "text-muted-foreground"}
            >
              {detail}
            </span>
          </div>
        </div>
        <span
          className={
            featured
              ? "grid size-8 shrink-0 place-items-center rounded-full bg-white/15 sm:size-10"
              : "bg-muted text-brand-ink grid size-8 shrink-0 place-items-center rounded-full sm:size-10"
          }
        >
          <Icon className="size-5" strokeWidth={1.75} aria-hidden="true" />
        </span>
      </div>
      {sparklineSlot ? (
        <div className="px-5 pb-5 sm:px-6">{sparklineSlot}</div>
      ) : null}
    </Card>
  );
}

/** A small headline figure tile for compact screens (label and value only). */
export function StatTile({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
          {label}
        </p>
        <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
        {hint ? (
          <p className="text-muted-foreground mt-1 text-xs">{hint}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}

/** Stat cards: two a row on phones, four on wide screens. */
export function StatGrid({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4",
        className,
      )}
    >
      {children}
    </section>
  );
}

/** Counts that need someone's attention, as small labelled tiles. */
export function AttentionCard({
  items,
}: {
  items: { label: string; value: ReactNode }[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{messages.common.needsAttention}</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
        {items.map((item) => (
          <div key={item.label} className="bg-muted rounded-2xl p-4 text-sm">
            {item.label}
            <strong className="mt-1 block text-lg">{item.value}</strong>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
