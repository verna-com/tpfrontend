"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useCanOpen } from "@/components/shared/can";
import { ModuleScreen } from "@/components/shared/module-screen";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui/primitives";
import { settingsRegistry } from "@/types/settings";
function Frame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <ModuleScreen
      title={title}
      description="Prototype controls are audited. Production permissions must be enforced on the server."
    >
      {children}
    </ModuleScreen>
  );
}
const settingHref = () => "/settings";

export function SettingsHub() {
  const [search, setSearch] = useState("");
  const canOpen = useCanOpen();
  // Only settings whose page this role can open.
  const items = settingsRegistry.filter(
    (x) =>
      canOpen(settingHref()) &&
      (!search ||
        `${x.key} ${x.label} ${x.description}`
          .toLowerCase()
          .includes(search.toLowerCase())),
  );
  return (
    <Frame title="Settings hub">
      <Input
        aria-label="Search settings"
        placeholder="Search settings"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <div className="grid gap-4 md:grid-cols-2">
        {[
          "Organisation",
          "Users and Access",
          "Masters",
          "Sales",
          "Purchasing",
          "Inventory",
          "Accounts",
          "Workspace",
          "Data and Backup",
        ].map((section) => (
          <Card key={section}>
            <CardHeader>
              <CardTitle>{section}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {items
                  .filter((x) =>
                    x.affects.some((a) =>
                      a
                        .toLowerCase()
                        .includes(
                          (section.split(" ")[0] ?? section).toLowerCase(),
                        ),
                    ),
                  )
                  .map((x) => (
                    <Link
                      key={x.key}
                      href={settingHref()}
                      className="hover:bg-muted block rounded-lg border p-3"
                    >
                      <div className="font-medium">{x.label}</div>
                      <div className="text-muted-foreground text-xs">
                        Owner of setting: Admin · Requires approval:{" "}
                        {x.requiresApproval ? "Yes" : "No"}
                      </div>
                    </Link>
                  ))}
                {items.filter((x) =>
                  x.affects.some((a) =>
                    a
                      .toLowerCase()
                      .includes(
                        (section.split(" ")[0] ?? section).toLowerCase(),
                      ),
                  ),
                ).length === 0 ? (
                  <p className="text-muted-foreground text-sm">
                    Use the existing module links and search to find settings
                    for this area.
                  </p>
                ) : null}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </Frame>
  );
}
export function ProfilePage() {
  return (
    <Frame title="My profile">
      <Card>
        <CardHeader>
          <CardTitle>Profile and preferences</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p>
            Name, contact, default company/branch/division and landing page are
            stored in demo memory.
          </p>
          <p>
            Theme, density, locale, accessibility, keyboard shortcuts and
            notification preferences are available through the workspace
            controls.
          </p>
        </CardContent>
      </Card>
    </Frame>
  );
}
export function HelpPage() {
  return (
    <Frame title="Help centre">
      <Card>
        <CardHeader>
          <CardTitle>Getting started</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p>
            Use the sidebar to move between Sales, Inventory, Purchasing,
            Finance, Reports and Admin.
          </p>
          <p>Glossary: Goods Received (GRN), HSN and shade/batch lots.</p>
          <p>
            Need help? Record feedback locally from this page; no information
            leaves the app.
          </p>
        </CardContent>
      </Card>
    </Frame>
  );
}
