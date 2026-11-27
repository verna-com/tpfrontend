"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Can, useCanOpen } from "@/components/shared/can";
import { ModuleScreen } from "@/components/shared/module-screen";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Button,
  Skeleton,
} from "@/components/ui/primitives";
import { settingsRegistry } from "@/types/settings";
import {
  useAudit,
  useAuditVerification,
  useRecordAudit,
} from "@/hooks/use-audit";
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
const settingHref = (key: string) =>
  key.startsWith("workflow")
    ? "/settings/workflow"
    : key.startsWith("group")
      ? "/settings/group"
      : "/settings";

export function SettingsHub() {
  const [search, setSearch] = useState("");
  const canOpen = useCanOpen();
  // Only settings whose page this role can open.
  const items = settingsRegistry.filter(
    (x) =>
      canOpen(settingHref(x.key)) &&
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
          "Workflow",
          "Group",
          "Reports",
          "Notifications",
          "Appearance and Localisation",
          "Security",
          "Data and Backup",
          "Audit and Retention",
          "About and System",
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
                      href={settingHref(x.key)}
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
export function AuditPage() {
  const recordAudit = useRecordAudit();
  const q = useAudit();
  const verification = useAuditVerification();
  return (
    <Frame title="Audit trail">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => void verification.refetch()}>
          Verify audit integrity
        </Button>
        <Can permission="audit:export">
          <Button
            variant="outline"
            onClick={() =>
              recordAudit.mutate({
                entityType: "audit",
                entityId: "audit",
                action: "export",
                actorId: "demo",
                actorRole: "admin",
                changedFields: [],
                source: "ui",
                correlationId: "audit-export",
                at: new Date().toISOString(),
                result: "success",
              })
            }
          >
            Export filtered log
          </Button>
        </Can>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>
            {verification.data?.valid ? "Chain verified" : "Chain needs review"}{" "}
            · {q.data?.total ?? 0} entries
          </CardTitle>
        </CardHeader>
        <CardContent>
          {q.isLoading ? (
            <Skeleton className="h-80 w-full" />
          ) : (
            <div className="space-y-2">
              {q.data?.rows.map((x) => (
                <div
                  key={x.id}
                  className="grid grid-cols-2 gap-2 rounded-lg border p-3 text-sm md:grid-cols-5"
                >
                  <span>{x.at}</span>
                  <span>{x.action}</span>
                  <span>{x.entityType}</span>
                  <span>{x.actorId}</span>
                  <span>{x.result}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </Frame>
  );
}
export function ProfilePage() {
  const recordAudit = useRecordAudit();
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
          <Button
            onClick={() =>
              recordAudit.mutate({
                entityType: "profile",
                entityId: "demo",
                action: "update",
                actorId: "demo",
                actorRole: "user",
                changedFields: ["preferences"],
                source: "ui",
                correlationId: "profile-update",
                at: new Date().toISOString(),
                result: "success",
              })
            }
          >
            Save preferences
          </Button>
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
            Accounts, Workflow, Group and Reports.
          </p>
          <p>
            Glossary: Goods Received (GRN), post-dated cheque (PDC), ageing, HSN
            and inter-company elimination.
          </p>
          <p>
            Need help? Record feedback locally from this page; no information
            leaves the app.
          </p>
        </CardContent>
      </Card>
    </Frame>
  );
}
