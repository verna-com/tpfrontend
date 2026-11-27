"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useEffectiveDemoUser } from "@/hooks/use-org-context";
import { hasPermission } from "@/lib/permissions";
import { useAppStore } from "@/store/use-app-store";
import type { Permission } from "@/types/domain";

export function PermissionGate({
  permission,
  children,
}: {
  permission: Permission;
  children: ReactNode;
}) {
  const router = useRouter();
  const { user } = useEffectiveDemoUser();
  const hydrated = useAppStore((state) => state.hydrated);
  const allowed = hasPermission(user, permission);

  useEffect(() => {
    if (hydrated && !allowed) router.replace("/403");
  }, [allowed, hydrated, router]);

  return hydrated && allowed ? children : null;
}
