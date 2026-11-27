"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AccessDenied } from "@/components/shared/access-denied";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { hasPermission } from "@/lib/permissions";
import { navigation } from "@/lib/navigation";
import { messages } from "@/lib/messages";
import { useEffectiveDemoUser } from "@/hooks/use-org-context";
import { useAppStore } from "@/store/use-app-store";

export function ModuleRoute({ slug }: { slug: string }) {
  const router = useRouter();
  const { user } = useEffectiveDemoUser();
  const hydrated = useAppStore((state) => state.hydrated);
  const item = navigation
    .flatMap((group) => group.items)
    .find((candidate) => candidate.href === `/${slug}`);
  const allowed = Boolean(item && hasPermission(user, item.permission));

  useEffect(() => {
    if (hydrated && !allowed) router.replace("/403");
  }, [allowed, hydrated, router]);

  if (!hydrated) return null;
  if (!allowed || !item) return <AccessDenied />;
  return (
    <div>
      <PageHeader
        title={item.label}
        description={messages.common.plannedDescription}
      />
      <EmptyState
        icon={item.icon}
        title={messages.common.comingSoon}
        description={messages.common.moduleDescription}
      />
    </div>
  );
}
