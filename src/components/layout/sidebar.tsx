"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, useEffect, useRef, useState } from "react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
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
import {
  locate,
  visibleSections,
  type NavPage,
  type NavSection,
} from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { signOutApp } from "@/services/auth-client";
import { useAppStore } from "@/store/use-app-store";

/** One sidebar button: icon with a tooltip, or icon and label when expanded. */
function ActionButton({
  icon,
  label,
  pinned,
  active = false,
  pressed,
  onClick,
}: {
  icon: IconName;
  label: string;
  pinned: boolean;
  active?: boolean;
  pressed?: boolean;
  onClick: () => void;
}) {
  const Icon = icons[icon];
  const control = (
    <button
      type="button"
      onClick={onClick}
      aria-label={pinned ? undefined : label}
      aria-pressed={pressed}
      className={cn(
        "flex items-center rounded-full text-sm font-medium transition-colors focus-visible:outline-2",
        pinned ? "h-9 w-full gap-2 px-3" : "size-10 justify-center",
        active
          ? "bg-primary text-primary-foreground shadow-sm"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <Icon className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      {pinned ? <span className="truncate">{label}</span> : null}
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

function useSignOut() {
  const router = useRouter();
  return () => {
    void signOutApp().then(() => router.replace("/login"));
  };
}

/** A page link inside a section; the active page is a filled pill. */
function PageLink({
  page,
  active,
  onNavigate,
}: {
  page: NavSection["pages"][number];
  active: boolean;
  onNavigate?: () => void;
}) {
  const Icon = icons[page.icon];
  const href = page.tabs[0]!.href;
  return (
    <li>
      <Link
        href={href}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        title={page.label}
        className={cn(
          "flex h-9 items-center gap-2.5 rounded-full pr-3 pl-2.5 text-sm transition-colors focus-visible:outline-2",
          active
            ? "bg-primary text-primary-foreground font-medium shadow-sm"
            : "text-muted-foreground hover:bg-muted hover:text-foreground",
        )}
      >
        <Icon
          className="size-4 shrink-0"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <span className="truncate">{page.label}</span>
      </Link>
    </li>
  );
}

/** One sub-page, e.g. Organisation master, with its tabs listed below it. */
function SubPage({
  page,
  pathname,
  active,
  onNavigate,
}: {
  page: NavPage;
  pathname: string;
  active: boolean;
  onNavigate?: () => void;
}) {
  const Icon = icons[page.icon];
  // The parent keys this row by its active state, so reaching the page from
  // another menu item opens the row without an effect.
  const [open, setOpen] = useState(active);

  // A sub-page with one tab named after itself is just a link.
  const only = page.tabs.length === 1 ? page.tabs[0] : undefined;
  if (only?.label === page.label) {
    const current = pathname === only.href;
    return (
      <li>
        <Link
          href={only.href}
          onClick={onNavigate}
          aria-current={current ? "page" : undefined}
          title={page.label}
          className={cn(
            "flex h-8 items-center gap-2 rounded-full px-2.5 text-sm transition-colors focus-visible:outline-2",
            current
              ? "bg-primary text-primary-foreground font-medium"
              : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          <Icon
            className="size-3.5 shrink-0"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span className="truncate">{page.label}</span>
        </Link>
      </li>
    );
  }

  return (
    <li>
      <Collapsible open={open} onOpenChange={setOpen}>
        <CollapsibleTrigger asChild>
          <button
            type="button"
            className={cn(
              "flex h-8 w-full items-center gap-2 rounded-full px-2.5 text-sm transition-colors focus-visible:outline-2",
              active
                ? "text-foreground font-medium"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon
              className="size-3.5 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span className="min-w-0 flex-1 truncate text-left">
              {page.label}
            </span>
            <icons.ChevronDown
              className={cn(
                "size-3.5 shrink-0 transition-transform duration-200",
                open && "rotate-180",
              )}
              aria-hidden="true"
            />
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <ul className="border-border/70 mt-0.5 ml-2 space-y-0.5 border-l pt-0.5 pb-1 pl-2">
            {page.tabs.map((item) => {
              const current = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={current ? "page" : undefined}
                    className={cn(
                      "flex h-8 items-center rounded-full px-2.5 text-sm transition-colors focus-visible:outline-2",
                      current
                        ? "bg-primary text-primary-foreground font-medium"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    <span className="truncate">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </CollapsibleContent>
      </Collapsible>
    </li>
  );
}

/** The section header and its pages, or a single link for one-page sections. */
function SectionEntry({
  section,
  pinned,
  activeSection,
  activePageId,
  expanded,
  onToggle,
  onOpen,
  onNavigate,
}: {
  section: NavSection;
  pinned: boolean;
  activeSection: boolean;
  activePageId: string | null;
  expanded: boolean;
  onToggle: () => void;
  onOpen: () => void;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const SectionIcon = icons[section.icon];
  const single = section.pages.length === 1;
  const firstPage = section.pages[0]!;

  if (!pinned) {
    const base =
      "grid size-10 place-items-center rounded-full transition-colors focus-visible:outline-2";
    const state = activeSection
      ? "bg-primary text-primary-foreground shadow-sm"
      : "text-muted-foreground hover:bg-muted hover:text-foreground";
    const control = single ? (
      <Link
        href={firstPage.tabs[0]!.href}
        onClick={onNavigate}
        aria-label={section.label}
        aria-current={activeSection ? "page" : undefined}
        className={cn(base, state)}
      >
        <SectionIcon className="size-5" strokeWidth={1.75} aria-hidden="true" />
      </Link>
    ) : (
      <button
        type="button"
        onClick={onOpen}
        aria-label={`${messages.sections.openSection}: ${section.label}`}
        className={cn(base, state)}
      >
        <SectionIcon className="size-5" strokeWidth={1.75} aria-hidden="true" />
      </button>
    );
    return (
      <li>
        <Tooltip>
          <TooltipTrigger asChild>{control}</TooltipTrigger>
          <TooltipContent side="right">{section.label}</TooltipContent>
        </Tooltip>
      </li>
    );
  }

  if (single) {
    return (
      <li>
        <Link
          href={firstPage.tabs[0]!.href}
          onClick={onNavigate}
          aria-current={activeSection ? "page" : undefined}
          title={section.label}
          className={cn(
            "flex h-10 w-full items-center gap-2.5 rounded-full px-3 text-sm font-medium transition-colors focus-visible:outline-2",
            activeSection
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          <SectionIcon
            className="size-5 shrink-0"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span className="truncate">{section.label}</span>
        </Link>
      </li>
    );
  }

  return (
    <li>
      <Collapsible open={expanded} onOpenChange={onToggle}>
        <CollapsibleTrigger asChild>
          <button
            type="button"
            title={section.label}
            className={cn(
              "flex h-10 w-full items-center gap-2.5 rounded-full px-3 text-sm font-medium transition-colors focus-visible:outline-2",
              activeSection
                ? "bg-muted/70 text-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <SectionIcon
              className={cn(
                "size-5 shrink-0",
                activeSection ? "text-primary" : undefined,
              )}
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span className="min-w-0 flex-1 truncate text-left">
              {section.label}
            </span>
            <icons.ChevronDown
              className={cn(
                "text-muted-foreground size-4 shrink-0 transition-transform duration-200",
                expanded && "rotate-180",
              )}
              aria-hidden="true"
            />
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <ul className="border-border/70 mt-1 ml-[1.375rem] space-y-0.5 border-l pt-0.5 pb-1 pl-2">
            {section.pages.map((navPage) => (
              <Fragment key={navPage.id}>
                <PageLink
                  page={navPage}
                  active={navPage.id === activePageId}
                  onNavigate={onNavigate}
                />
                {navPage.children?.length ? (
                  <li>
                    <ul className="mt-0.5 space-y-0.5">
                      {navPage.children.map((child) => (
                        <SubPage
                          key={`${child.id}-${child.id === activePageId}`}
                          page={child}
                          pathname={pathname}
                          active={
                            child.id === activePageId ||
                            child.tabs[0]?.href === pathname
                          }
                          onNavigate={onNavigate}
                        />
                      ))}
                    </ul>
                  </li>
                ) : null}
              </Fragment>
            ))}
          </ul>
        </CollapsibleContent>
      </Collapsible>
    </li>
  );
}

/** Sections and their pages: the only navigation, on desktop and mobile. */
function NavTree({
  pinned,
  mobile = false,
  onNavigate,
}: {
  pinned: boolean;
  mobile?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const { user } = useEffectiveDemoUser();
  const expandedSections = useAppStore((state) => state.expandedSections);
  const toggleSectionExpanded = useAppStore(
    (state) => state.toggleSectionExpanded,
  );
  const expandSection = useAppStore((state) => state.expandSection);
  const navRef = useRef<HTMLElement>(null);
  const { sectionId, pageId } = locate(pathname);
  const sections = visibleSections(user);

  // Opening a page always reveals its section; collapsing it by hand still
  // works until the next navigation.
  useEffect(() => {
    if (sectionId) expandSection(sectionId);
  }, [pathname, sectionId, expandSection]);

  // When the list scrolls, keep the current page in view.
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      navRef.current
        ?.querySelector('[aria-current="page"]')
        ?.scrollIntoView({ block: "nearest" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [pathname, expandedSections, pinned]);

  const openSection = (id: string) => {
    expandSection(id);
    if (!useAppStore.getState().railPinned)
      useAppStore.getState().toggleRailPinned();
  };

  return (
    <nav
      ref={navRef}
      aria-label={messages.common.mainNavigation}
      className={cn(
        "flex flex-col gap-1",
        !pinned && "items-center",
        !mobile && "min-h-0 flex-1 [scrollbar-width:none] overflow-y-auto",
      )}
    >
      <ul className={cn("w-full space-y-0.5", !pinned && "flex flex-col")}>
        {sections.map((section) => (
          <SectionEntry
            key={section.id}
            section={section}
            pinned={pinned}
            activeSection={section.id === sectionId}
            activePageId={pageId}
            expanded={expandedSections.includes(section.id)}
            onToggle={() => toggleSectionExpanded(section.id)}
            onOpen={() => openSection(section.id)}
            onNavigate={onNavigate}
          />
        ))}
      </ul>
    </nav>
  );
}

function SidebarFooter({ pinned }: { pinned: boolean }) {
  return (
    <div
      className={cn(
        "bg-card flex shrink-0 flex-col gap-1 rounded-[1.5rem] p-1.5 shadow-[var(--shadow-soft)]",
        !pinned && "items-center",
      )}
    >
      <ActionButton
        icon={pinned ? "PanelLeftClose" : "PanelLeftOpen"}
        label={
          pinned ? messages.sections.collapseRail : messages.sections.expandRail
        }
        pinned={pinned}
        onClick={() => useAppStore.getState().toggleRailPinned()}
      />
    </div>
  );
}

/** The grouped section and page navigation, pinned or as an icon rail. */
export function Sidebar() {
  const pinned = useAppStore((state) => state.railPinned);
  return (
    <aside
      className={cn(
        "hidden shrink-0 flex-col gap-3 transition-[width] duration-200 md:flex",
        pinned ? "w-60" : "w-14",
      )}
    >
      <div
        className={cn(
          "bg-card flex min-h-0 flex-col rounded-[1.75rem] shadow-[var(--shadow-soft)]",
          pinned ? "p-2" : "items-center p-1.5",
        )}
      >
        <NavTree pinned={pinned} />
      </div>
      <div className="mt-auto">
        <SidebarFooter pinned={pinned} />
      </div>
    </aside>
  );
}

/** Below the md breakpoint, the same grouped navigation lives in a drawer. */
export function MobileNav() {
  const open = useAppStore((state) => state.mobileNavOpen);
  const setOpen = useAppStore((state) => state.setMobileNavOpen);
  const signOut = useSignOut();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="bg-card top-0 left-0 h-dvh w-[min(21rem,90vw)] max-w-none translate-x-0 translate-y-0 overflow-y-auto rounded-none border-0 p-4 shadow-2xl">
        <DialogTitle className="sr-only">
          {messages.common.mainNavigation}
        </DialogTitle>
        <div className="mb-4 flex items-center gap-3">
          <BrandMark />
          <span className="font-semibold">{messages.brand}</span>
        </div>
        <NavTree pinned mobile onNavigate={() => setOpen(false)} />
        <div className="border-border/60 mt-6 border-t pt-4">
          <button
            type="button"
            onClick={signOut}
            className="text-destructive hover:bg-muted flex min-h-10 w-full items-center gap-3 rounded-full px-3 text-sm"
          >
            <icons.LogOut className="size-4" aria-hidden="true" />
            {messages.sections.signOut}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
