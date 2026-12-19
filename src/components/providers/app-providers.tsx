"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { Toaster, toast } from "sonner";
import { Button, Skeleton, TooltipProvider } from "@/components/ui/primitives";
import { ApiError, apiConfig } from "@/lib/api/client";
import { messages } from "@/lib/messages";
import { fetchSession } from "@/services/auth-client";
import { prepareDataLayer, services } from "@/services/registry";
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

/** Http mode: restore the session from the cookie so a refresh keeps the user signed in. */
function SessionBootstrap() {
  useEffect(() => {
    if (apiConfig.mode !== "http") return;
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
        // Organization structure comes from the backend, not seed data; a
        // failure here leaves the switchers empty rather than demo companies.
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

const dataLayerTimeoutMs = 15_000;

/** In msw mode, requests fail until the service worker is active. */
function useDataLayerState() {
  const [state, setState] = useState<"starting" | "ready" | "failed">(
    apiConfig.mode === "msw" ? "starting" : "ready",
  );
  useEffect(() => {
    // Mock mode: start fetching the mock data chunk without holding the page.
    if (apiConfig.mode === "mock") void prepareDataLayer();
  }, []);
  useEffect(() => {
    if (state !== "starting") return;
    const timeout = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("timeout")), dataLayerTimeoutMs),
    );
    void Promise.race([prepareDataLayer(), timeout]).then(
      () => setState("ready"),
      (error: unknown) => {
        console.error("Mock API did not start", error);
        setState("failed");
      },
    );
  }, [state]);
  return state;
}

export function AppProviders({ children }: { children: ReactNode }) {
  const dataLayer = useDataLayerState();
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
          {dataLayer === "ready" ? (
            children
          ) : dataLayer === "failed" ? (
            <main className="grid min-h-screen place-items-center p-6 text-center">
              <div className="max-w-sm space-y-3" role="alert">
                <p className="font-semibold">{messages.errors.title}</p>
                <p className="text-muted-foreground text-sm">
                  {messages.errors.mockApiUnavailable}
                </p>
                <Button onClick={() => window.location.reload()}>
                  {messages.errors.retry}
                </Button>
              </div>
            </main>
          ) : (
            <main
              className="grid min-h-screen place-items-center"
              aria-label={messages.common.loading}
            >
              <Skeleton className="h-6 w-44" />
            </main>
          )}
          <Toaster position="top-right" closeButton />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
