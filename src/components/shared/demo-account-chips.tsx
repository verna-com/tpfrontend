"use client";

import { messages } from "@/lib/messages";
import { roles } from "@/lib/permissions";
import { demoUserForRole } from "@/services/demo-session";

/**
 * The seeded demo accounts as one-click chips. Fills the email (and password)
 * on the login form so the demo stays explorable without knowing any account.
 */
export function DemoAccountChips({
  onPick,
}: {
  onPick: (email: string) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium">{messages.auth.demoAccounts}</p>
      <div className="flex flex-wrap gap-1.5">
        {roles.map((role) => {
          const email = demoUserForRole(role.id)?.email;
          if (!email) return null;
          return (
            <button
              key={role.id}
              type="button"
              title={`${role.name} · ${email}`}
              onClick={() => onPick(email)}
              className="bg-muted text-muted-foreground hover:bg-accent/10 hover:text-foreground rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors"
            >
              {email}
            </button>
          );
        })}
      </div>
    </div>
  );
}
