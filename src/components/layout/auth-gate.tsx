"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { messages } from "@/lib/messages";
import { useAppStore } from "@/store/use-app-store";
import { Skeleton } from "@/components/ui/primitives";
import { useEffectiveDemoUser } from "@/hooks/use-org-context";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const hydrated = useAppStore((state) => state.hydrated);
  // Http mode: wait for the session cookie check, or a refresh bounces a
  // valid session to /login before the bootstrap fetch has resolved.
  const sessionResolved = useAppStore((state) => state.sessionResolved);
  const { user } = useEffectiveDemoUser();

  useEffect(() => {
    if (hydrated && sessionResolved && !user) router.replace("/login");
  }, [hydrated, router, sessionResolved, user]);

  if (!hydrated || !sessionResolved || !user) {
    return (
      <main
        className="grid min-h-screen place-items-center p-6"
        aria-label={messages.common.loading}
      >
        <div className="rounded-card bg-card w-full max-w-sm space-y-3 p-6 shadow-[var(--shadow-soft)]">
          <Skeleton className="h-6 w-44" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      </main>
    );
  }

  return children;
}
