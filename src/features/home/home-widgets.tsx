"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useCanOpen } from "@/components/shared/can";
import { StatusPill } from "@/components/shared/status-pill";
import { StatGrid } from "@/components/shared/stat-card";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Skeleton,
} from "@/components/ui/primitives";
import {
  useBranch,
  useCompany,
  useEffectiveDemoUser,
} from "@/hooks/use-org-context";
import { icons, type IconName } from "@/lib/icons";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

function greeting(hour: number) {
  if (hour < 12) return messages.home.morning;
  if (hour < 17) return messages.home.afternoon;
  return messages.home.evening;
}

/** "Good morning, Arun" with the date and working scope underneath. */
export function HomeHeader({
  subtitle,
  actions,
}: {
  subtitle: string;
  actions?: ReactNode;
}) {
  const { user } = useEffectiveDemoUser();
  const { company, group, groupAllowed } = useCompany();
  const { branch } = useBranch();
  const firstName = user?.name.split(" ")[0] ?? "";
  const now = new Date();
  const scope = [
    company?.name ?? (groupAllowed ? messages.common.allCompanies : group.name),
    branch?.name ?? messages.common.allBranches,
  ].join(" · ");
  return (
    <header className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div className="min-w-0">
        <h1 className="text-3xl font-bold tracking-[-0.03em] sm:text-4xl xl:text-[2.75rem] xl:leading-[1.1]">
          {greeting(now.getHours())}, {firstName}
        </h1>
        <p className="text-muted-foreground mt-1.5 text-sm sm:text-base">
          {subtitle}{" "}
          <span className="hidden md:inline">
            ·{" "}
            {now.toLocaleDateString("en-IN", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}{" "}
            · {scope}
          </span>
        </p>
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      ) : null}
    </header>
  );
}

export function HomeGrid({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 xl:grid-cols-3">{children}</div>;
}

export function StatRow({ children }: { children: ReactNode }) {
  return <StatGrid className="mb-4">{children}</StatGrid>;
}

/** A card with a title, optional description and a "View all" link. */
export function Panel({
  title,
  description,
  href,
  className,
  children,
}: {
  title: string;
  description?: string;
  href?: string;
  className?: string;
  children: ReactNode;
}) {
  const canOpen = useCanOpen();
  return (
    <Card className={cn("flex min-h-0 flex-col", className)}>
      <CardHeader className="flex-row items-start justify-between gap-3 pb-3">
        <div className="min-w-0">
          <CardTitle>{title}</CardTitle>
          {description ? (
            <CardDescription className="mt-1">{description}</CardDescription>
          ) : null}
        </div>
        {href && canOpen(href) ? (
          <Link
            href={href}
            className="bg-muted hover:bg-muted/70 shrink-0 rounded-full px-3 py-1.5 text-xs font-medium"
          >
            {messages.home.viewAll}
          </Link>
        ) : null}
      </CardHeader>
      <CardContent className="min-h-0 flex-1 pt-0">{children}</CardContent>
    </Card>
  );
}

export interface FeedItem {
  key: string;
  icon: IconName;
  title: string;
  meta: string;
  value?: ReactNode;
  status?: string;
  href?: string;
}

/** Icon tile, title and meta, with a value or status on the right. */
export function FeedList({
  items,
  loading,
  max = 5,
}: {
  items: FeedItem[];
  loading?: boolean;
  max?: number;
}) {
  const canOpen = useCanOpen();
  if (loading)
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-12 w-full" />
        ))}
      </div>
    );
  if (!items.length)
    return (
      <p className="text-muted-foreground py-6 text-center text-sm">
        {messages.home.nothingHere}
      </p>
    );
  return (
    <ul className="divide-border/60 divide-y">
      {items.slice(0, max).map((item) => {
        const Icon = icons[item.icon];
        const body = (
          <>
            <span className="bg-muted text-foreground grid size-10 shrink-0 place-items-center rounded-2xl">
              <Icon className="size-4" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">
                {item.title}
              </span>
              <span className="text-muted-foreground block truncate text-xs">
                {item.meta}
              </span>
            </span>
            {item.status ? <StatusPill value={item.status} /> : null}
            {item.value !== undefined ? (
              <span className="shrink-0 text-sm font-semibold tabular-nums">
                {item.value}
              </span>
            ) : null}
          </>
        );
        return (
          <li key={item.key}>
            {item.href && canOpen(item.href) ? (
              <Link
                href={item.href}
                className="hover:bg-muted/50 -mx-2 flex items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors"
              >
                {body}
              </Link>
            ) : (
              <div className="flex items-center gap-3 py-2.5">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Orange arc on a grey ring with the percentage in the middle. */
export function ProgressRing({
  value,
  label,
  detail,
}: {
  value: number;
  label: string;
  detail: string;
}) {
  const percent = Math.max(0, Math.min(100, Math.round(value)));
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  return (
    <figure className="flex flex-col items-center text-center">
      <div className="relative size-28">
        <svg
          viewBox="0 0 100 100"
          className="size-full -rotate-90"
          aria-hidden="true"
        >
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="var(--muted)"
            strokeWidth="10"
          />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={`${(percent / 100) * circumference} ${circumference}`}
          />
        </svg>
        <span className="absolute inset-0 grid place-items-center">
          <span className="text-2xl font-bold tabular-nums">{percent}%</span>
        </span>
      </div>
      <figcaption className="mt-2">
        <span className="block text-sm font-semibold">{label}</span>
        <span className="text-muted-foreground block text-xs">{detail}</span>
      </figcaption>
    </figure>
  );
}

/** Large pill links for a role's everyday tasks. */
export function QuickActions({
  actions,
}: {
  actions: { label: string; href: string; icon: IconName; primary?: boolean }[];
}) {
  const canOpen = useCanOpen();
  return (
    <div className="grid gap-2">
      {actions
        .filter((action) => canOpen(action.href))
        .map((action) => {
          const Icon = icons[action.icon];
          return (
            <Link
              key={action.href}
              href={action.href}
              className={cn(
                "flex h-12 items-center gap-3 rounded-full px-5 text-sm font-semibold transition-colors",
                action.primary
                  ? "bg-primary text-primary-foreground hover:opacity-90"
                  : "bg-muted hover:bg-muted/70",
              )}
            >
              <Icon className="size-4" aria-hidden="true" />
              {action.label}
              <icons.ArrowUpRight
                className="ml-auto size-4 opacity-60"
                aria-hidden="true"
              />
            </Link>
          );
        })}
    </div>
  );
}

/** Black card in the style of the reference card controls screen. */
export function AccountCard({
  name,
  bank,
  accountNo,
  balance,
}: {
  name: string;
  bank: string;
  accountNo: string;
  balance: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-3xl bg-[#0b0c0f] p-5 text-white shadow-[var(--shadow-lift)]">
      <div className="flex items-start justify-between">
        <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium">
          {bank}
        </span>
        <span className="flex" aria-hidden="true">
          <span className="size-6 rounded-full bg-[#eb001b]" />
          <span className="-ml-2 size-6 rounded-full bg-[#f79e1b]/90" />
        </span>
      </div>
      <p className="mt-6 text-xs text-white/60">{name}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums">{balance}</p>
      <p className="mt-4 font-mono text-sm tracking-[0.2em] text-white/80">
        {accountNo}
      </p>
    </div>
  );
}

/** Thick orange bar on a hatched track, as in the reference spending limit card. */
export function HatchedProgress({
  value,
  label,
}: {
  value: number;
  label: string;
}) {
  const percent = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(percent)}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-3 w-full overflow-hidden rounded-full bg-[repeating-linear-gradient(135deg,var(--muted)_0_6px,var(--border)_6px_8px)]"
    >
      <div
        className="bg-accent h-full rounded-full"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

/** One card holding several short lists, switched with pill tabs. */
export function TabbedPanel({
  tabs,
  className,
}: {
  tabs: { id: string; label: string; href?: string; content: ReactNode }[];
  className?: string;
}) {
  const canOpen = useCanOpen();
  const [active, setActive] = useState(tabs[0]?.id ?? "");
  const current = tabs.find((tab) => tab.id === active) ?? tabs[0];
  return (
    <Card className={cn("flex min-h-0 flex-col", className)}>
      <CardHeader className="flex-row items-center justify-between gap-2 pb-3">
        <div role="tablist" className="bg-muted flex gap-1 rounded-full p-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={tab.id === current?.id}
              onClick={() => setActive(tab.id)}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors",
                tab.id === current?.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
        {current?.href && canOpen(current.href) ? (
          <Link
            href={current.href}
            className="bg-muted hover:bg-muted/70 shrink-0 rounded-full px-3 py-1.5 text-xs font-medium"
          >
            {messages.home.viewAll}
          </Link>
        ) : null}
      </CardHeader>
      <CardContent role="tabpanel" className="min-h-0 flex-1 pt-0">
        {current?.content}
      </CardContent>
    </Card>
  );
}
