"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AccessDenied } from "@/components/shared/access-denied";
import { useEffectiveDemoUser } from "@/hooks/use-org-context";
import { canOpenRoute } from "@/lib/navigation";

/**
 * Central access check for every signed-in route, driven by the navigation
 * table: a role cannot open by URL what it cannot see in the menu. The server
 * must enforce the same rules once a backend exists.
 */
export function RouteGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user } = useEffectiveDemoUser();
  if (!canOpenRoute(user, pathname)) return <AccessDenied />;
  return children;
}
