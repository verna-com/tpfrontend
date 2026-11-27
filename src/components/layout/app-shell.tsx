"use client";

import type { ReactNode } from "react";
import { MobileNav, PageRail } from "@/components/layout/page-rail";
import { PageTabs } from "@/components/layout/page-tabs";
import { RouteGuard } from "@/components/layout/route-guard";
import { TopBar } from "@/components/layout/topbar";
import { useAppStore } from "@/store/use-app-store";

/**
 * Screen-height frame: top pill bar, left page rail, and a content area that
 * scrolls on its own so navigation never scrolls away.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const setMobileNavOpen = useAppStore((state) => state.setMobileNavOpen);
  return (
    <div className="h-dvh p-2 sm:p-3 lg:p-4">
      <div className="bg-shell mx-auto flex h-full max-w-[1920px] flex-col gap-3 rounded-[2rem] p-2 sm:p-3 lg:gap-4 lg:rounded-[2.5rem] lg:p-4">
        <TopBar onOpenMenu={() => setMobileNavOpen(true)} />
        <div className="flex min-h-0 flex-1 gap-3 lg:gap-4">
          <PageRail />
          <main
            id="main-content"
            className="min-w-0 flex-1 overflow-y-auto px-1 pt-1 pb-4 sm:px-2"
          >
            <RouteGuard>
              <PageTabs />
              {children}
            </RouteGuard>
          </main>
        </div>
      </div>
      <MobileNav />
    </div>
  );
}
