"use client";
import type { ReactNode } from "react";
import { ModuleScreen, ResourceTable } from "@/components/shared/module-screen";
import { StatCard } from "@/components/shared/stat-card";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Skeleton,
} from "@/components/ui/primitives";
import {
  useApprovalPolicies,
  useApprovalRequests,
  useAutomationRules,
  useDelegations,
  useNotifications,
  useRuleRuns,
  useWorkflowSettings,
} from "@/hooks/use-workflow";
type Mode =
  | "inbox"
  | "mine"
  | "policies"
  | "delegation"
  | "automation"
  | "runs"
  | "notifications"
  | "insights"
  | "settings";
const title: Record<Mode, string> = {
  inbox: "Approvals inbox",
  mine: "My requests",
  policies: "Approval policies",
  delegation: "Delegation & out of office",
  automation: "Automation rules",
  runs: "Rule run log",
  notifications: "Notification centre",
  insights: "Approval insights",
  settings: "Workflow settings",
};
function Frame({ mode, children }: { mode: Mode; children: ReactNode }) {
  return (
    <ModuleScreen
      title={title[mode]}
      description="Demo workflow data. Server-side enforcement is required before production use."
    >
      {children}
    </ModuleScreen>
  );
}
/** Generic table; `amount` columns hold paise. */
function Rows({ rows }: { rows: Record<string, unknown>[] }) {
  return <ResourceTable rows={rows} moneyKeys={["amount"]} />;
}
export function WorkflowPage({ mode }: { mode: Mode }) {
  if (mode === "inbox" || mode === "mine") return <Inbox mode={mode} />;
  if (mode === "policies") return <Policies />;
  if (mode === "delegation") return <Delegation />;
  if (mode === "automation" || mode === "runs")
    return <Automation mode={mode} />;
  if (mode === "notifications") return <Notifications />;
  if (mode === "settings") return <Settings />;
  return <Insights />;
}
function Inbox({ mode }: { mode: "inbox" | "mine" }) {
  const q = useApprovalRequests({ pageSize: 100 });
  const rows = (q.data?.rows ?? []).filter((r) =>
    mode === "inbox"
      ? ["pending", "escalated"].includes(r.status)
      : r.requestedBy === "user-1",
  );
  return (
    <Frame mode={mode}>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Waiting for me"
          value={String(rows.length)}
          delta="Live"
          detail="pending decisions"
          icon="BadgeCheck"
          featured
        />
        <StatCard
          label="Overdue / escalated"
          value={String(rows.filter((r) => r.status === "escalated").length)}
          delta="Review"
          detail="needs attention"
          icon="AlertTriangle"
          tone="warning"
        />
        <StatCard
          label="Approved this week"
          value="65"
          delta="Tracked"
          detail="demo history"
          icon="CheckCircle2"
        />
        <StatCard
          label="Avg decision time"
          value="4.2h"
          delta="Indicative"
          detail="historical demo"
          icon="Clock"
        />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Approval requests · {q.data?.total ?? "…"}</CardTitle>
        </CardHeader>
        <CardContent>
          {q.isLoading ? (
            <Skeleton className="h-80 w-full" />
          ) : (
            <Rows
              rows={rows.map((r) => ({
                request: r.requestNo,
                type: r.documentType,
                amount: r.amount,
                status: r.status,
                link: r.id,
              }))}
            />
          )}
        </CardContent>
      </Card>
    </Frame>
  );
}
function Policies() {
  const q = useApprovalPolicies({ pageSize: 100 });
  return (
    <Frame mode="policies">
      <Card>
        <CardHeader>
          <CardTitle>Policy builder catalogue</CardTitle>
        </CardHeader>
        <CardContent>
          <Rows
            rows={(q.data?.rows ?? []).map((r) => ({
              name: r.name,
              document: r.documentType,
              priority: r.priority,
              steps: r.steps.length,
            }))}
          />
        </CardContent>
      </Card>
    </Frame>
  );
}
function Delegation() {
  const q = useDelegations({ pageSize: 100 });
  return (
    <Frame mode="delegation">
      <Card>
        <CardHeader>
          <CardTitle>Delegations and out-of-office coverage</CardTitle>
        </CardHeader>
        <CardContent>
          <Rows
            rows={(q.data?.rows ?? []).map((r) => ({
              from: r.fromUserId,
              to: r.toUserId,
              scope: Array.isArray(r.scope) ? r.scope.join(", ") : r.scope,
              status: r.status,
            }))}
          />
        </CardContent>
      </Card>
    </Frame>
  );
}
function Automation({ mode }: { mode: "automation" | "runs" }) {
  const rules = useAutomationRules({ pageSize: 100 });
  const runLogs = useRuleRuns({ pageSize: 100 });
  const rows =
    mode === "automation"
      ? (rules.data?.rows ?? []).map((r) => ({
          name: r.name,
          trigger: r.trigger,
          dryRun: r.dryRun,
          active: r.isActive,
        }))
      : (runLogs.data?.rows ?? []).map((r) => ({
          rule: r.ruleId,
          record: r.recordRef,
          status: r.status,
          actions: r.actionsPerformed.length,
        }));
  return (
    <Frame mode={mode}>
      <Card>
        <CardHeader>
          <CardTitle>
            {mode === "automation"
              ? "Automation rule catalogue"
              : "Execution history"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Rows rows={rows} />
        </CardContent>
      </Card>
    </Frame>
  );
}
function Notifications() {
  const q = useNotifications({ pageSize: 100 });
  return (
    <Frame mode="notifications">
      <Card>
        <CardHeader>
          <CardTitle>Notifications</CardTitle>
        </CardHeader>
        <CardContent>
          <Rows
            rows={(q.data?.rows ?? []).map((r) => ({
              type: r.type,
              title: r.title,
              priority: r.priority,
              created: r.createdAt,
            }))}
          />
        </CardContent>
      </Card>
    </Frame>
  );
}
function Insights() {
  const q = useApprovalRequests({ pageSize: 500 });
  return (
    <Frame mode="insights">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Requests"
          value={String(q.data?.total ?? "…")}
          delta="Tracked"
          detail="all statuses"
          icon="BarChart3"
        />
        <StatCard
          label="Rejected"
          value="65"
          delta="Indicative"
          detail="demo history"
          icon="XCircle"
          tone="warning"
        />
        <StatCard
          label="Policy health"
          value="Good"
          delta="Review"
          detail="threshold hints"
          icon="Activity"
        />
      </div>
    </Frame>
  );
}
function Settings() {
  const q = useWorkflowSettings();
  return (
    <Frame mode="settings">
      <Card>
        <CardHeader>
          <CardTitle>Workflow settings</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          <p className="rounded-lg border border-orange-200 bg-orange-50 p-4 text-sm md:col-span-2">
            Security note: this frontend demonstrates approval behavior. Every
            gate must be enforced on the server in production.
          </p>
          {q.data ? (
            Object.entries(q.data).map(([k, v]) => (
              <div key={k} className="rounded-lg border p-3 text-sm">
                <span className="text-muted-foreground">{k}</span>
                <div>{String(v)}</div>
              </div>
            ))
          ) : (
            <Skeleton className="h-40 w-full" />
          )}
        </CardContent>
      </Card>
    </Frame>
  );
}
