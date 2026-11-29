"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/primitives";
import { BrandMark } from "@/components/shared/brand-mark";
import { useEffectiveDemoUser } from "@/hooks/use-org-context";
import { icons, type IconName } from "@/lib/icons";
import { messages } from "@/lib/messages";
import { locate, visibleSections, type NavPage } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { signOutApp } from "@/services/auth-client";
import { useAppStore } from "@/store/use-app-store";

/** A rail button: icon with a tooltip, or icon and label when pinned. */
function RailItem({
  icon,
  label,
  pinned,
  active = false,
  href,
  onClick,
}: {
  icon: IconName;
  label: string;
  pinned: boolean;
  active?: boolean;
  href?: string;
  onClick?: () => void;
}) {
  const Icon = icons[icon];
  // --rail-item is set on the rail (see railItemSize). shrink-0: if even the
  // smallest size doesn't fit, the pages list scrolls instead of squeezing.
  const className = cn(
    "flex h-(--rail-item) shrink-0 items-center rounded-full text-sm font-medium transition-colors focus-visible:outline-2",
    pinned ? "w-full gap-3 px-3.5" : "w-(--rail-item) justify-center",
    active
      ? "bg-primary text-primary-foreground shadow-sm"
      : "text-muted-foreground hover:bg-muted hover:text-foreground",
  );
  const content = (
    <>
      <Icon className="size-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      {pinned ? <span className="truncate">{label}</span> : null}
    </>
  );
  const control = href ? (
    <Link
      href={href}
      className={className}
      aria-label={pinned ? undefined : label}
      aria-current={active ? "page" : undefined}
    >
      {content}
    </Link>
  ) : (
    <button
      type="button"
      onClick={onClick}
      className={className}
      aria-label={pinned ? undefined : label}
    >
      {content}
    </button>
  );
  if (pinned) return control;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{control}</TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}

/**
 * The card behind a group of rail buttons: the buttons' radius plus the
 * padding, so corners stay even with 2, 3 or 8 buttons, and a collapsed rail
 * is still a capsule.
 */
const railCard =
  "bg-card flex flex-col items-center gap-1 rounded-[calc(var(--rail-item)/2+0.375rem)] p-1.5 shadow-[var(--shadow-soft)]";

function RailGroup({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <div className={cn(railCard, className)}>{children}</div>;
}

function ThemeButtons({ pinned }: { pinned: boolean }) {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <RailGroup>
      <RailItem
        icon="Sun"
        label={messages.sections.lightTheme}
        pinned={pinned}
        active={resolvedTheme !== "dark"}
        onClick={() => setTheme("light")}
      />
      <RailItem
        icon="Moon"
        label={messages.sections.darkTheme}
        pinned={pinned}
        active={resolvedTheme === "dark"}
        onClick={() => setTheme("dark")}
      />
    </RailGroup>
  );
}

function useSignOut() {
  const router = useRouter();
  return () => {
    void signOutApp().then(() => router.replace("/login"));
  };
}

/**
 * One height for every rail button, so all sections look the same and the
 * longest one fits without scrolling: 44px on tall screens, down to 32px on
 * short ones (a laptop at 125% zoom). Besides the buttons, the screen holds
 * 136px of shell around the rail, 24px between its three cards, 36px of card
 * padding and 4px between buttons.
 */
function railItemSize(longestSection: number) {
  const buttons = longestSection + 5; // plus 2 theme and 3 account buttons
  const fixed = 136 + 24 + 36 + 4 * (longestSection + 2);
  return `clamp(2rem, calc((100dvh - ${fixed}px) / ${buttons}), 2.75rem)`;
}

/** The pages of the active section, between theme controls and account actions. */
export function PageRail() {
  const pathname = usePathname();
  const pinned = useAppStore((state) => state.railPinned);
  const { user } = useEffectiveDemoUser();
  const signOut = useSignOut();
  const { sectionId, pageId } = locate(pathname);
  const allowed = visibleSections(user);
  // Pages outside the role's sections (e.g. Access denied) fall back to Home.
  const section =
    allowed.find((item) => item.id === (sectionId ?? "home")) ?? allowed[0];
  const pages: NavPage[] = section?.pages ?? [];
  const longestSection = Math.max(1, ...allowed.map((s) => s.pages.length));
  const navRef = useRef<HTMLElement>(null);
  // When the list scrolls, keep the current page in view.
  useEffect(() => {
    navRef.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [pathname]);

  return (
    <aside
      className={cn(
        "hidden shrink-0 flex-col gap-3 transition-[width] duration-200 md:flex",
        pinned ? "w-52" : "w-[calc(var(--rail-item)+0.75rem)]",
      )}
      style={{ "--rail-item": railItemSize(longestSection) } as CSSProperties}
    >
      <ThemeButtons pinned={pinned} />
      <nav
        ref={navRef}
        aria-label={messages.sections.pagesLabel}
        className={cn(
          railCard,
          "scroll-shadow-y min-h-0 [scrollbar-width:none] overflow-y-auto",
        )}
      >
        {pages.map((item) => (
          <RailItem
            key={item.id}
            icon={item.icon}
            label={item.label}
            pinned={pinned}
            href={item.tabs[0]!.href}
            active={item.id === pageId || (!pageId && item.id === "home")}
          />
        ))}
      </nav>
      {/* The pages card fits its pages; account actions stay at the bottom. */}
      <RailGroup className="mt-auto">
        <RailItem
          icon={pinned ? "PanelLeftClose" : "PanelLeftOpen"}
          label={
            pinned
              ? messages.sections.collapseRail
              : messages.sections.expandRail
          }
          pinned={pinned}
          onClick={() => useAppStore.getState().toggleRailPinned()}
        />
        <RailItem
          icon="CircleHelp"
          label={messages.sections.help}
          pinned={pinned}
          href="/help"
          active={pathname === "/help"}
        />
        <RailItem
          icon="LogOut"
          label={messages.sections.signOut}
          pinned={pinned}
          onClick={signOut}
        />
      </RailGroup>
    </aside>
  );
}

/** Below the md breakpoint, sections and their pages live in one drawer. */
export function MobileNav() {
  const pathname = usePathname();
  const open = useAppStore((state) => state.mobileNavOpen);
  const setOpen = useAppStore((state) => state.setMobileNavOpen);
  const { user } = useEffectiveDemoUser();
  const signOut = useSignOut();
  const { pageId } = locate(pathname);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="bg-card top-0 left-0 h-dvh w-[min(20rem,88vw)] max-w-none translate-x-0 translate-y-0 overflow-y-auto rounded-none border-0 p-4 shadow-2xl">
        <DialogTitle className="sr-only">
          {messages.common.mainNavigation}
        </DialogTitle>
        <div className="mb-4 flex items-center gap-3">
          <BrandMark />
          <span className="font-semibold">{messages.brand}</span>
        </div>
        <nav aria-label={messages.common.mainNavigation} className="space-y-4">
          {visibleSections(user).map((section) => (
            <section key={section.id} aria-label={section.label}>
              <h2 className="text-muted-foreground px-3 pb-1 text-[11px] font-semibold tracking-[0.14em] uppercase">
                {section.label}
              </h2>
              <ul className="space-y-1">
                {section.pages.map((item) => {
                  const Icon = icons[item.icon];
                  const active = item.id === pageId;
                  return (
                    <li key={item.id}>
                      <Link
                        href={item.tabs[0]!.href}
                        onClick={() => setOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex min-h-10 items-center gap-3 rounded-full px-3 text-sm",
                          active
                            ? "bg-primary text-primary-foreground"
                            : "hover:bg-muted",
                        )}
                      >
                        <Icon className="size-4" aria-hidden="true" />
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </nav>
        <button
          type="button"
          onClick={signOut}
          className="text-destructive hover:bg-muted mt-6 flex min-h-10 w-full items-center gap-3 rounded-full px-3 text-sm"
        >
          <icons.LogOut className="size-4" aria-hidden="true" />
          {messages.sections.signOut}
        </button>
      </DialogContent>
    </Dialog>
  );
}
