"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useTheme } from "next-themes";
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/primitives";
import { UserAvatar } from "@/components/shared/user-avatar";
import { ReadOnlyField, Segmented } from "@/features/profile/profile-fields";
import { ProfilePhotoActions } from "@/features/profile/profile-photo";
import {
  useCompany,
  useDivision,
  useEffectiveDemoUser,
  useOrganization,
} from "@/hooks/use-org-context";
import { useProfileImage } from "@/hooks/use-profile-image";
import { icons } from "@/lib/icons";
import { loginMethods, methodForRole } from "@/lib/login-methods";
import { messages } from "@/lib/messages";
import { roles } from "@/lib/permissions";
import { useAppStore } from "@/store/use-app-store";

// The dialog's form pulls in zod and react-hook-form: load it on first open.
const LocaleSettingsDialog = dynamic(() =>
  import("@/components/shared/locale-settings-dialog").then(
    (m) => m.LocaleSettingsDialog,
  ),
);

/** The signed-in user's profile, opened from the account menu as a card. */
export function ProfileDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { user } = useEffectiveDemoUser();
  const { accessibleCompanies } = useCompany();
  const { accessibleDivisions } = useDivision();
  const { branches } = useOrganization();
  const density = useAppStore((state) => state.density);
  const setDensity = useAppStore((state) => state.setDensity);
  const { resolvedTheme, setTheme } = useTheme();
  const [localeOpen, setLocaleOpen] = useState(false);
  const profileImage = useProfileImage(user);
  if (!user) return null;

  const role = roles.find((candidate) => candidate.id === user.roleId);
  const method = loginMethods.find(
    (candidate) => candidate.id === methodForRole(user.roleId),
  );
  const MethodIcon = icons[method?.icon ?? "User"];
  const branchNames = branches
    .filter(
      (branch) =>
        user.branchAccess.includes(branch.id) &&
        accessibleCompanies.some((company) => company.id === branch.companyId),
    )
    .map((branch) => branch.name);
  const joined = (items: string[], empty: string) =>
    items.length ? items.join(", ") : empty;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85vh] max-w-2xl flex-col p-0">
        <div className="shrink-0 px-6 pt-6 pr-14">
          <DialogTitle className="text-lg font-semibold">
            {messages.profile.title}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground mt-1 text-sm">
            {messages.profile.description}
          </DialogDescription>
        </div>

        <div className="scroll-shadow-y min-h-0 flex-1 overflow-y-auto px-6 py-4">
          <div className="space-y-5">
            <div className="bg-muted/40 space-y-4 rounded-2xl p-4">
              <div className="flex flex-wrap items-center gap-4">
                <UserAvatar
                  name={user.name}
                  image={profileImage}
                  className="size-14"
                  fallbackClassName="text-base"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-lg font-semibold">{user.name}</p>
                  <p className="text-muted-foreground truncate text-sm">
                    {user.email}
                  </p>
                </div>
                <Badge variant="info">
                  <MethodIcon className="size-3.5" aria-hidden="true" />
                  {role?.name ?? messages.profile.noRole}
                </Badge>
              </div>
              <ProfilePhotoActions user={user} />
            </div>

            <section className="space-y-3">
              <h3 className="text-sm font-semibold">
                {messages.profile.details}
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <ReadOnlyField
                  id="profile-dialog-name"
                  label={messages.profile.fullName}
                  value={user.name}
                />
                <ReadOnlyField
                  id="profile-dialog-email"
                  label={messages.profile.email}
                  value={user.email}
                />
                <ReadOnlyField
                  id="profile-dialog-role"
                  label={messages.profile.role}
                  value={role?.name ?? messages.profile.noRole}
                />
                <ReadOnlyField
                  id="profile-dialog-discount"
                  label={messages.profile.discountCap}
                  value={
                    user.maxDiscountPct === undefined
                      ? messages.profile.unlimited
                      : `${user.maxDiscountPct}%`
                  }
                />
              </div>
            </section>

            <section className="border-border/60 space-y-3 border-t pt-4">
              <h3 className="text-sm font-semibold">
                {messages.profile.access}
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <ReadOnlyField
                  id="profile-dialog-companies"
                  label={messages.profile.companies}
                  value={joined(
                    accessibleCompanies.map((company) => company.name),
                    messages.profile.noCompanies,
                  )}
                />
                <ReadOnlyField
                  id="profile-dialog-branches"
                  label={messages.profile.branches}
                  value={joined(branchNames, messages.profile.noBranches)}
                />
                <ReadOnlyField
                  id="profile-dialog-divisions"
                  label={messages.profile.divisions}
                  value={joined(
                    accessibleDivisions.map((division) => division.name),
                    messages.profile.noDivisions,
                  )}
                />
              </div>
            </section>

            <section className="border-border/60 space-y-3 border-t pt-4">
              <h3 className="text-sm font-semibold">
                {messages.profile.preferences}
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <Segmented<"light" | "dark">
                  label={messages.profile.appearance}
                  value={resolvedTheme === "dark" ? "dark" : "light"}
                  options={[
                    { value: "light", label: messages.sections.light },
                    { value: "dark", label: messages.sections.dark },
                  ]}
                  onChange={(next) => setTheme(next)}
                />
                <Segmented<"compact" | "comfortable">
                  label={messages.profile.rowDensity}
                  value={density}
                  options={[
                    { value: "compact", label: messages.common.compactDensity },
                    {
                      value: "comfortable",
                      label: messages.common.comfortableDensity,
                    },
                  ]}
                  onChange={setDensity}
                />
                <div className="border-border/60 flex items-center justify-between gap-3 border-t pt-4 sm:col-span-2">
                  <span className="text-sm">{messages.profile.regional}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setLocaleOpen(true)}
                  >
                    {messages.profile.editRegional}
                  </Button>
                </div>
              </div>
            </section>
          </div>
        </div>

        <div className="border-border/70 flex shrink-0 justify-end border-t px-6 py-4">
          <Button onClick={() => onOpenChange(false)}>
            {messages.common.close}
          </Button>
        </div>
      </DialogContent>
      {localeOpen ? (
        <LocaleSettingsDialog open={localeOpen} onOpenChange={setLocaleOpen} />
      ) : null}
    </Dialog>
  );
}
