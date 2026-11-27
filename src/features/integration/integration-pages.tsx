"use client";
import { useState, type ReactNode } from "react";
import { ModuleScreen } from "@/components/shared/module-screen";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
  Progress,
} from "@/components/ui/primitives";
import { apiConfig } from "@/lib/api/client";
import { env } from "@/lib/env";
import { useRecordAudit } from "@/hooks/use-audit";
function Frame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <ModuleScreen
      title={title}
      description="Contract and release tooling only; production backend enforcement is required."
    >
      {children}
    </ModuleScreen>
  );
}
export function RuntimeConfigPage() {
  return (
    <Frame title="Runtime configuration">
      <Card>
        <CardHeader>
          <CardTitle>Current mode</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p>Data mode: {apiConfig.mode}</p>
          <p>API base: {apiConfig.baseUrl}</p>
          <p>Version: {env.NEXT_PUBLIC_APP_VERSION}</p>
          <p className="text-muted-foreground">
            Sensitive configuration is redacted for non-admin users.
          </p>
        </CardContent>
      </Card>
    </Frame>
  );
}
export function MigrationPage() {
  const recordAudit = useRecordAudit();
  const [progress, setProgress] = useState(0);
  return (
    <Frame title="Data migration">
      <Card>
        <CardHeader>
          <CardTitle>Dry-run import wizard</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm">
            Upload a CSV/XLSX template, map columns, validate, preview warnings,
            then stage an idempotent import job.
          </p>
          <Progress value={progress} aria-label="Migration progress" />
          <div className="flex gap-2">
            <Button onClick={() => setProgress(Math.min(progress + 25, 100))}>
              Run dry run
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                recordAudit.mutate({
                  entityType: "migration",
                  entityId: "demo",
                  action: "import",
                  actorId: "demo",
                  actorRole: "admin",
                  changedFields: [],
                  source: "import",
                  correlationId: "migration-demo",
                  at: new Date().toISOString(),
                  result: "success",
                })
              }
            >
              Record sign-off
            </Button>
          </div>
        </CardContent>
      </Card>
    </Frame>
  );
}
export function ReadinessPage() {
  const recordAudit = useRecordAudit();
  const checks = [
    "API reachable and version compatible",
    "Scope and permissions loaded",
    "Number series configured",
    "Opening balances signed off",
    "Backups configured",
    "Print templates reviewed",
    "Test document posted and reversed",
  ];
  return (
    <Frame title="Go-live readiness">
      <Card>
        <CardHeader>
          <CardTitle>Readiness checklist</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {checks.map((check) => (
            <label
              key={check}
              className="flex items-center gap-3 rounded-lg border p-3 text-sm"
            >
              <input type="checkbox" />
              {check}
            </label>
          ))}
          <Button
            onClick={() =>
              recordAudit.mutate({
                entityType: "readiness",
                entityId: "demo",
                action: "update",
                actorId: "demo",
                actorRole: "admin",
                changedFields: ["checklist"],
                source: "ui",
                correlationId: "readiness",
                at: new Date().toISOString(),
                result: "success",
              })
            }
          >
            Save readiness evidence
          </Button>
        </CardContent>
      </Card>
    </Frame>
  );
}
