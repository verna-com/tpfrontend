import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/primitives";
import { messages } from "@/lib/messages";

export function AccessDenied() {
  return (
    <div>
      <PageHeader
        title={messages.common.accessDenied}
        description={messages.common.noPermission}
      />
      <EmptyState
        icon="ShieldCheck"
        title={messages.permission.restrictedTitle}
        description={messages.permission.roleHelp}
        action={
          <Button asChild>
            <Link href="/dashboard">{messages.permission.dashboardAction}</Link>
          </Button>
        }
      />
    </div>
  );
}
