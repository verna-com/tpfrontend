"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/store/use-app-store";
import { usePermission } from "@/components/shared/can";
import { Skeleton } from "@/components/ui/primitives";
import { messages } from "@/lib/messages";

export function DevAccessGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const hydrated = useAppStore((state) => state.hydrated);
  const allowed = usePermission("reports:viewGroup");

  useEffect(() => {
    if (hydrated && !allowed) router.replace("/403");
  }, [allowed, hydrated, router]);

  if (!hydrated || !allowed) {
    return (
      <main
        className="grid min-h-64 place-items-center p-6"
        aria-label={messages.common.loading}
      >
        <Skeleton className="rounded-card h-20 w-full max-w-xl" />
      </main>
    );
  }
  return children;
}
