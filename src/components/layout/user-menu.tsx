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
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/primitives";
import { UserAvatar } from "@/components/shared/user-avatar";
import { useProfileImage } from "@/hooks/use-profile-image";
import { roles } from "@/lib/permissions";
import { loginMethods, methodForRole } from "@/lib/login-methods";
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
const ProfileDialog = dynamic(() =>
  import("@/features/profile/profile-dialog").then((m) => m.ProfileDialog),
);

export function UserMenu() {
  // null until first opened; then it stays mounted so closing can animate.
  const [localeSettingsOpen, setLocaleSettingsOpen] = useState<boolean | null>(
    null,
  );
  const [profileOpen, setProfileOpen] = useState(false);
  const router = useRouter();
  const { user } = useEffectiveDemoUser();
  const profileImage = useProfileImage(user);
  const role = roles.find((candidate) => candidate.id === user?.roleId);
  const method = loginMethods.find(
    (entry) => entry.id === methodForRole(role?.id ?? ""),
  );
  const RoleIcon = icons[method?.icon ?? "User"];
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
                <UserAvatar
                  name={user?.name ?? ""}
                  image={profileImage}
                  className="size-10"
                />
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
          <DropdownMenuLabel className="flex items-start gap-3 py-3 font-normal">
            <span className="bg-brand/10 text-brand-ink mt-0.5 grid size-9 shrink-0 place-items-center rounded-full">
              <RoleIcon className="size-4" aria-hidden="true" />
            </span>
            <span className="min-w-0 leading-tight">
              <span className="text-foreground block truncate text-sm font-semibold">
                {role?.name ?? messages.userMenu.demoUser}
              </span>
              <span className="text-muted-foreground mt-0.5 block truncate text-xs">
                {user?.name}
              </span>
              <span className="text-muted-foreground mt-0.5 block truncate text-xs">
                {user?.email}
              </span>
            </span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setProfileOpen(true)}>
            <icons.User className="size-4" aria-hidden="true" />
            {messages.userMenu.myProfile}
          </DropdownMenuItem>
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
      {profileOpen ? (
        <ProfileDialog open={profileOpen} onOpenChange={setProfileOpen} />
      ) : null}
      {localeSettingsOpen === null ? null : (
        <LocaleSettingsDialog
          open={localeSettingsOpen}
          onOpenChange={setLocaleSettingsOpen}
        />
      )}
    </>
  );
}
