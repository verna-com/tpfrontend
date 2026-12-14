"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffectiveDemoUser } from "@/hooks/use-org-context";
import { messages } from "@/lib/messages";
import { locate, pagesOf, routeFor, visibleSections } from "@/lib/navigation";
import { cn } from "@/lib/utils";

/** Pill tabs for pages that group several views, e.g. Orders · Challans. */
export function PageTabs() {
  const pathname = usePathname();
  const { user } = useEffectiveDemoUser();
  const { sectionId, pageId } = locate(pathname);
  const navPage = visibleSections(user)
    .find((section) => section.id === sectionId)
    ?.pages.flatMap(pagesOf)
    .find((item) => item.id === pageId);
  // Sub-pages already list these links in the sidebar, so no second copy here.
  if (!navPage || navPage.tabs.length < 2 || navPage.children?.length)
    return null;
  const activeHref = routeFor(pathname)?.prefix;
  return (
    <nav
      aria-label={`${navPage.label} ${messages.sections.pageTabs}`}
      className="bg-card mb-4 flex w-fit max-w-full [scrollbar-width:none] gap-1 overflow-x-auto rounded-full p-1.5 shadow-[var(--shadow-soft)]"
    >
      {navPage.tabs.map((item) => {
        const active = item.href === activeHref;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
