"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/primitives";
import { ScopePill } from "@/components/layout/scope-switchers";
import { CommandPalette } from "@/components/layout/command-palette";
import { UserMenu } from "@/components/layout/user-menu";
import { icons } from "@/lib/icons";
import { locate, visibleSections } from "@/lib/navigation";
import { hasPermission } from "@/lib/permissions";
import { BrandMark } from "@/components/shared/brand-mark";
import { useEffectiveDemoUser } from "@/hooks/use-org-context";
import { messages } from "@/lib/messages";

function NotificationBell() {
  const { user } = useEffectiveDemoUser();
  if (!hasPermission(user, "notifications:viewOwn")) return null;
  const canApprove = hasPermission(user, "approvals:view");
  return (
    <Popover>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={messages.notifications.buttonLabel}
              className="relative"
            >
              <icons.Bell className="size-4" aria-hidden="true" />
              <span
                className="bg-accent ring-card absolute top-1 right-1 size-2 rounded-full ring-2"
                aria-hidden="true"
              />
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent>{messages.notifications.title}</TooltipContent>
      </Tooltip>
      <PopoverContent align="end" className="w-80">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-sm font-semibold">
              {messages.notifications.title}
            </h2>
            <p className="text-muted-foreground mt-1 text-xs">
              {messages.notifications.updates}
            </p>
          </div>
          <span className="bg-accent/10 text-foreground rounded-full px-2 py-1 text-[10px] font-semibold">
            {messages.notifications.newCount}
          </span>
        </div>
        <div className="mt-4 space-y-3">
          {canApprove ? (
            <div className="bg-muted/70 flex gap-3 rounded-xl p-3">
              <span className="bg-warning/10 text-warning grid size-8 shrink-0 place-items-center rounded-full">
                <icons.Clock className="size-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-medium">
                  {messages.notifications.approvals}
                </p>
                <p className="text-muted-foreground mt-1 text-[11px]">
                  {messages.notifications.approvalsDescription}
                </p>
              </div>
            </div>
          ) : null}
          <div className="bg-muted/70 flex gap-3 rounded-xl p-3">
            <span className="bg-info/10 text-info grid size-8 shrink-0 place-items-center rounded-full">
              <icons.CalendarClock className="size-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-medium">
                {messages.notifications.followUp}
              </p>
              <p className="text-muted-foreground mt-1 text-[11px]">
                {messages.notifications.followUpDescription}
              </p>
            </div>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="mt-3 w-full"
          onClick={() => toast.info(messages.notifications.demoAction)}
        >
          {messages.notifications.viewAll}
        </Button>
      </PopoverContent>
    </Popover>
  );
}

const tabClass = (active: boolean) =>
  `rounded-full px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors 2xl:px-4 ${active ? "bg-primary text-primary-foreground" : "text-foreground/80 hover:bg-muted hover:text-foreground"}`;
const moreWidth = 104;
const tabGap = 4;
const pillPadding = 12;

/**
 * "Priority+" section tabs: as many as fit the space left in the top bar,
 * the rest in a More menu. Works at any screen width or browser zoom.
 */
function SectionNav() {
  const pathname = usePathname();
  const { user } = useEffectiveDemoUser();
  const sections = visibleSections(user);
  const { sectionId } = locate(pathname);
  const activeId = sectionId ?? "home";
  const slotRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(sections.length);

  useEffect(() => {
    const slot = slotRef.current;
    const measure = measureRef.current;
    if (!slot || !measure) return;
    const update = () => {
      const widths = [...measure.children].map(
        (child) => (child as HTMLElement).offsetWidth,
      );
      const available = slot.clientWidth - pillPadding;
      const total =
        widths.reduce((sum, width) => sum + width, 0) +
        tabGap * Math.max(0, widths.length - 1);
      if (total <= available) {
        setFit(widths.length);
        return;
      }
      let used = 0;
      let count = 0;
      while (
        count < widths.length &&
        used + widths[count]! + tabGap + moreWidth <= available
      ) {
        used += widths[count]! + tabGap;
        count += 1;
      }
      setFit(count);
    };
    const observer = new ResizeObserver(update);
    observer.observe(slot);
    observer.observe(measure);
    return () => observer.disconnect();
  }, [sections.length]);

  const shown = sections.slice(0, fit);
  const overflow = sections.slice(fit);
  const activeHidden = overflow.find((section) => section.id === activeId);
  const href = (section: (typeof sections)[number]) =>
    section.pages[0]!.tabs[0]!.href;

  return (
    <div ref={slotRef} className="relative hidden min-w-0 flex-1 md:block">
      <div
        ref={measureRef}
        aria-hidden="true"
        className="pointer-events-none invisible absolute top-0 left-0 flex gap-1"
      >
        {sections.map((section) => (
          <span key={section.id} className={tabClass(false)}>
            {section.label}
          </span>
        ))}
      </div>
      <nav
        aria-label={messages.sections.sectionsLabel}
        className="bg-card flex w-fit max-w-full items-center gap-1 rounded-full p-1.5 shadow-[var(--shadow-soft)]"
      >
        {shown.map((section) => {
          const active = section.id === activeId;
          return (
            <Link
              key={section.id}
              href={href(section)}
              aria-current={active ? "page" : undefined}
              className={tabClass(active)}
            >
              {section.label}
            </Link>
          );
        })}
        {overflow.length ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={`${tabClass(Boolean(activeHidden))} inline-flex items-center gap-1`}
                aria-label={`${messages.sections.more}: ${overflow.map((section) => section.label).join(", ")}`}
              >
                {activeHidden?.label ?? messages.sections.more}
                <icons.ChevronDown className="size-4" aria-hidden="true" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              {overflow.map((section) => {
                const Icon = icons[section.icon];
                return (
                  <DropdownMenuItem key={section.id} asChild>
                    <Link
                      href={href(section)}
                      aria-current={
                        section.id === activeId ? "page" : undefined
                      }
                    >
                      <Icon className="size-4" aria-hidden="true" />
                      {section.label}
                    </Link>
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </nav>
    </div>
  );
}

function ApprovalsInboxLink() {
  const { user } = useEffectiveDemoUser();
  const pathname = usePathname();
  if (!hasPermission(user, "approvals:view")) return null;
  const active =
    pathname === "/approvals" || pathname.startsWith("/approvals/mine");
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          asChild
          variant={active ? "default" : "ghost"}
          size="icon-sm"
          className="rounded-full"
        >
          <Link href="/approvals" aria-label={messages.sections.approvalsInbox}>
            <icons.Inbox className="size-4" aria-hidden="true" />
          </Link>
        </Button>
      </TooltipTrigger>
      <TooltipContent>{messages.sections.approvalsInbox}</TooltipContent>
    </Tooltip>
  );
}

/** Top pill bar: brand, sections, utilities, working scope and account. */
export function TopBar({ onOpenMenu }: { onOpenMenu: () => void }) {
  return (
    <header className="flex shrink-0 items-center gap-2 lg:gap-3">
      <Button
        variant="secondary"
        size="icon"
        className="bg-card rounded-full shadow-[var(--shadow-soft)] md:hidden"
        onClick={onOpenMenu}
        aria-label={messages.common.openNavigation}
      >
        <icons.Menu className="size-5" aria-hidden="true" />
      </Button>
      <Link
        href="/dashboard"
        className="bg-card flex h-14 shrink-0 items-center gap-3 rounded-full p-2 shadow-[var(--shadow-soft)] min-[1800px]:pr-5"
        aria-label={messages.common.appDashboard}
      >
        <BrandMark className="size-10 rounded-full" />
        <span className="hidden leading-tight min-[1800px]:block">
          <span className="block text-sm font-semibold">{messages.brand}</span>
          <span className="text-muted-foreground block text-[10px] tracking-[0.14em] uppercase">
            {messages.common.operations}
          </span>
        </span>
      </Link>
      <SectionNav />
      <div className="ml-auto flex shrink-0 items-center gap-2 lg:gap-3">
        <div className="bg-card flex h-14 items-center gap-1 rounded-full px-2 shadow-[var(--shadow-soft)]">
          <CommandPalette />
          <NotificationBell />
          <ApprovalsInboxLink />
        </div>
        <ScopePill />
        <UserMenu />
      </div>
    </header>
  );
}
