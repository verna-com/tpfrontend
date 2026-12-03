"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useTheme } from "next-themes";
import { ModuleScreen } from "@/components/shared/module-screen";
import { UserAvatar } from "@/components/shared/user-avatar";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";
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

/** The signed-in user: who they are, what they can reach, how they like it. */
export function ProfilePage() {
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
    <ModuleScreen
      title={messages.profile.title}
      description={messages.profile.description}
      small
    >
      <Card>
        <CardContent className="space-y-4 p-6">
          <div className="flex flex-wrap items-center gap-4">
            <UserAvatar
              name={user.name}
              image={profileImage}
              className="size-16"
              fallbackClassName="text-lg"
            />
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-xl font-semibold">{user.name}</h2>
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
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{messages.profile.details}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <ReadOnlyField
              id="profile-name"
              label={messages.profile.fullName}
              value={user.name}
            />
            <ReadOnlyField
              id="profile-email"
              label={messages.profile.email}
              value={user.email}
            />
            <ReadOnlyField
              id="profile-role"
              label={messages.profile.role}
              value={role?.name ?? messages.profile.noRole}
            />
            <ReadOnlyField
              id="profile-discount"
              label={messages.profile.discountCap}
              value={
                user.maxDiscountPct === undefined
                  ? messages.profile.unlimited
                  : `${user.maxDiscountPct}%`
              }
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{messages.profile.access}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <ReadOnlyField
              id="profile-companies"
              label={messages.profile.companies}
              value={joined(
                accessibleCompanies.map((company) => company.name),
                messages.profile.noCompanies,
              )}
            />
            <ReadOnlyField
              id="profile-branches"
              label={messages.profile.branches}
              value={joined(branchNames, messages.profile.noBranches)}
            />
            <ReadOnlyField
              id="profile-divisions"
              label={messages.profile.divisions}
              value={joined(
                accessibleDivisions.map((division) => division.name),
                messages.profile.noDivisions,
              )}
            />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{messages.profile.preferences}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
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
        </CardContent>
      </Card>

      {localeOpen ? (
        <LocaleSettingsDialog open={localeOpen} onOpenChange={setLocaleOpen} />
      ) : null}
    </ModuleScreen>
  );
}
