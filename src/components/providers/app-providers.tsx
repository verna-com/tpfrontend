"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { Toaster, toast } from "sonner";
import { TooltipProvider } from "@/components/ui/primitives";
import { ApiError } from "@/lib/api/client";
import { messages } from "@/lib/messages";
import { fetchSession } from "@/services/auth-client";
import { services } from "@/services/registry";
import { useAppStore } from "@/store/use-app-store";

function StoreHydrator() {
  const density = useAppStore((state) => state.density);
  useEffect(() => {
    Promise.resolve(useAppStore.persist.rehydrate()).finally(() =>
      useAppStore.getState().setHydrated(true),
    );
  }, []);
  useEffect(() => {
    document.documentElement.dataset.density = density;
  }, [density]);
  return null;
}

/** Restore the session from the cookie so a refresh keeps the user signed in. */
function SessionBootstrap() {
  useEffect(() => {
    let cancelled = false;
    useAppStore.getState().setSessionResolved(false);
    void fetchSession()
      .then(async (user) => {
        if (cancelled) return;
        const store = useAppStore.getState();
        if (!user) {
          store.signOut();
          return;
        }
        // Organization structure comes from the backend; a failure here leaves
        // the switchers empty rather than showing stale companies.
        const org = await services.identity
          .get({ companyId: null })
          .catch(() => null);
        if (cancelled) return;
        if (org)
          store.setOrganization({
            group: org.group,
            companies: org.companies,
            branches: org.branches,
            divisions: org.divisions,
          });
        store.startSession(user);
        if (user.companyAccess.length === 1)
          store.setCompanyId(user.companyAccess[0] ?? null);
        if (user.branchAccess.length === 1)
          store.setBranchId(user.branchAccess[0] ?? null);
      })
      .catch(() => {
        if (!cancelled) useAppStore.getState().signOut();
      })
      .finally(() => {
        if (!cancelled) useAppStore.getState().setSessionResolved(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return null;
}

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        queryCache: new QueryCache({
          onError: (error) => {
            if (!(error instanceof ApiError)) return;
            if (error.problem.status !== 401 && error.problem.status !== 403)
              return;
            toast.error(error.message, {
              description: `${messages.errors.reference}: ${error.problem.correlationId}`,
            });
          },
        }),
        defaultOptions: {
          // Lists stay cached for two minutes; mutations invalidate their keys.
          queries: {
            staleTime: 2 * 60_000,
            retry: 0,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
      >
        <TooltipProvider>
          <StoreHydrator />
          <SessionBootstrap />
          {children}
          <Toaster position="top-right" closeButton />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
