import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { AuthGate } from "@/components/layout/auth-gate";
import { DevAccessGuard } from "@/components/layout/dev-access-guard";

export default function DeveloperToolsLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <AuthGate>
      <AppShell>
        <DevAccessGuard>{children}</DevAccessGuard>
      </AppShell>
    </AuthGate>
  );
}
