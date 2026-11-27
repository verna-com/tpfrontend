"use client";

import type { ReactNode } from "react";
import type { Permission } from "@/types/domain";
import { canOpenRoute } from "@/lib/navigation";
import { hasPermission } from "@/lib/permissions";
import { useEffectiveDemoUser } from "@/hooks/use-org-context";

export function usePermission(permission: Permission) {
  const { user } = useEffectiveDemoUser();
  return hasPermission(user, permission);
}

/** `usePermission` for a list of items, each with its own permission. */
export function useCan() {
  const { user } = useEffectiveDemoUser();
  return (permission: Permission) => hasPermission(user, permission);
}

/**
 * Whether the route guard would let this user open a link. Use it for links
 * inside pages, which the menus' own filtering doesn't cover.
 */
export function useCanOpen() {
  const { user } = useEffectiveDemoUser();
  return (href: string) => canOpenRoute(user, href.split(/[?#]/)[0]!);
}

export function Can({
  permission,
  children,
  fallback = null,
}: {
  permission: Permission;
  children: ReactNode;
  fallback?: ReactNode;
}) {
  return usePermission(permission) ? children : fallback;
}
