"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Button,
  Avatar,
  AvatarFallback,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/primitives";
import { roles } from "@/lib/permissions";
import { useAppStore } from "@/store/use-app-store";
import { icons } from "@/lib/icons";
import { messages } from "@/lib/messages";
import { signOutApp } from "@/services/auth-client";
import { useEffectiveDemoUser } from "@/hooks/use-org-context";

// The dialog's form pulls in zod and react-hook-form: load it on first open.
const LocaleSettingsDialog = dynamic(() =>
  import("@/components/shared/locale-settings-dialog").then(
    (m) => m.LocaleSettingsDialog,
  ),
);

export function UserMenu() {
  // null until first opened; then it stays mounted so closing can animate.
  const [localeSettingsOpen, setLocaleSettingsOpen] = useState<boolean | null>(
    null,
  );
  const router = useRouter();
  const { user } = useEffectiveDemoUser();
  const role = roles.find((candidate) => candidate.id === user?.roleId);
  const density = useAppStore((state) => state.density);
  const setDensity = useAppStore((state) => state.setDensity);
  const initials =
    user?.name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2) ?? "HH";

  return (
    <>
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                aria-label={[
                  messages.userMenu.profileOptions,
                  initials,
                  user?.name,
                  role?.name,
                ]
                  .filter(Boolean)
                  .join(" · ")}
                className="bg-card hover:bg-muted/60 h-14 gap-2 rounded-full py-2 pr-3 pl-2 shadow-[var(--shadow-soft)] min-[1800px]:gap-3 min-[1800px]:pr-4"
              >
                <Avatar className="size-10">
                  <AvatarFallback className="from-accent-gradient-from to-accent-gradient-to size-10 bg-gradient-to-br text-xs font-semibold text-white">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden max-w-36 text-left min-[1800px]:block">
                  <span className="block truncate text-sm font-semibold">
                    {user?.name}
                  </span>
                  <span className="text-muted-foreground block truncate text-xs">
                    {role?.name ?? messages.userMenu.demoUser}
                  </span>
                </span>
                <icons.ChevronDown
                  className="text-muted-foreground size-3.5"
                  aria-hidden="true"
                />
              </Button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent>{messages.userMenu.profileOptions}</TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuLabel>
            <span className="text-foreground block text-sm">{user?.name}</span>
            <span className="text-muted-foreground mt-1 block font-normal">
              {user?.email}
            </span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setLocaleSettingsOpen(true)}>
            <icons.Settings className="size-4" aria-hidden="true" />
            {messages.userMenu.localePreferences}
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() =>
              setDensity(density === "compact" ? "comfortable" : "compact")
            }
          >
            <icons.LayoutGrid className="size-4" aria-hidden="true" />
            {messages.common.switchToDensity}{" "}
            {density === "compact"
              ? messages.common.comfortableDensity
              : messages.common.compactDensity}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={() => {
              void signOutApp().then(() => router.replace("/login"));
            }}
            className="text-destructive"
          >
            <icons.LogOut className="size-4" aria-hidden="true" />
            {messages.common.signOut}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {localeSettingsOpen === null ? null : (
        <LocaleSettingsDialog
          open={localeSettingsOpen}
          onOpenChange={setLocaleSettingsOpen}
        />
      )}
    </>
  );
}
