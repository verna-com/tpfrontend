"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/primitives";
import { ScopePill } from "@/components/layout/scope-switchers";
import { CommandPalette } from "@/components/layout/command-palette";
import { UserMenu } from "@/components/layout/user-menu";
import { icons } from "@/lib/icons";
import { locate, visibleSections } from "@/lib/navigation";
import { BrandMark } from "@/components/shared/brand-mark";
import { useEffectiveDemoUser } from "@/hooks/use-org-context";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";
import { useTheme } from "next-themes";

/**
 * The current section and page, in the space the section tabs used to fill.
 * The sidebar shows the same path; this keeps orientation on small screens
 * and when the sidebar is collapsed.
 */
function CurrentLocation() {
  const pathname = usePathname();
  const { user } = useEffectiveDemoUser();
  const { sectionId, pageId } = locate(pathname);
  const section = visibleSections(user).find((item) => item.id === sectionId);
  const navPage = section?.pages.find((item) => item.id === pageId);
  if (!section || !navPage)
    return <div className="hidden min-w-0 flex-1 md:block" />;
  const Icon = icons[section.icon];
  const sameLabel = section.label === navPage.label;
  return (
    <div
      aria-label={
        sameLabel ? section.label : `${section.label}, ${navPage.label}`
      }
      className="hidden min-w-0 flex-1 items-center gap-2 px-2 md:flex"
    >
      <span className="bg-card grid size-9 shrink-0 place-items-center rounded-full shadow-[var(--shadow-soft)]">
        <Icon
          className="text-primary size-4"
          strokeWidth={1.75}
          aria-hidden="true"
        />
      </span>
      <span className="text-muted-foreground truncate text-sm">
        {section.label}
      </span>
      {sameLabel ? null : (
        <>
          <icons.ChevronRight
            className="text-muted-foreground/50 size-3.5 shrink-0"
            aria-hidden="true"
          />
          <span className="truncate text-sm font-semibold">
            {navPage.label}
          </span>
        </>
      )}
    </div>
  );
}

/** Appearance switch: light or dark, in the space the identity pill used to fill. */
function ThemeSwitch() {
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === "dark";
  const options = [
    { theme: "light", icon: "Sun", label: messages.sections.light, on: !dark },
    { theme: "dark", icon: "Moon", label: messages.sections.dark, on: dark },
  ] as const;
  return (
    <div
      role="group"
      aria-label={messages.sections.theme}
      className="bg-card relative hidden h-14 items-center rounded-full p-2 shadow-[var(--shadow-soft)] min-[1280px]:flex"
    >
      {/* One pill slides between the two slots instead of each button filling. */}
      <span
        aria-hidden="true"
        className={cn(
          "bg-primary pointer-events-none absolute top-2 left-2 size-10 rounded-full shadow-sm",
          "transition-transform duration-300 ease-out motion-reduce:transition-none",
          dark ? "translate-x-10" : "translate-x-0",
        )}
      />
      {options.map((option) => {
        const Icon = icons[option.icon];
        return (
          <Button
            key={option.theme}
            variant="ghost"
            size="icon"
            aria-label={option.label}
            aria-pressed={option.on}
            onClick={() => setTheme(option.theme)}
            className={cn(
              "relative size-10 rounded-full bg-transparent transition-colors duration-300",
              "hover:bg-transparent",
              option.on
                ? "text-primary-foreground hover:text-primary-foreground"
                : "text-muted-foreground hover:text-muted-foreground",
            )}
          >
            <Icon className="size-5" strokeWidth={1.75} aria-hidden="true" />
          </Button>
        );
      })}
    </div>
  );
}

/** Top pill bar: brand, current location, utilities, working scope and account. */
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
      <CurrentLocation />
      <div className="ml-auto flex shrink-0 items-center gap-2 lg:gap-3">
        <div className="bg-card flex h-14 items-center gap-1 rounded-full px-2 shadow-[var(--shadow-soft)]">
          <CommandPalette />
        </div>
        <ScopePill />
        <ThemeSwitch />
        <UserMenu />
      </div>
    </header>
  );
}
