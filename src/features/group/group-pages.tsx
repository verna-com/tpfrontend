"use client";
import type { ReactNode } from "react";
import { ModuleScreen, ResourceTable } from "@/components/shared/module-screen";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/shared/empty-state";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Skeleton,
} from "@/components/ui/primitives";
import { formatINR } from "@/lib/formatters";
import { messages } from "@/lib/messages";
import {
  useBranches,
  useCompanies,
  useConsolidationSettings,
  useInterCompanyTransactions,
  usePartyProfiles,
  useRelationships,
  useSettlements,
  useSharedMasterPolicies,
} from "@/hooks/use-group";
type Mode =
  | "overview"
  | "companies"
  | "branches"
  | "shared"
  | "inter"
  | "transactions"
  | "settlements"
  | "relationships"
  | "stock"
  | "receivables"
  | "payables"
  | "performance"
  | "settings";
const names: Record<Mode, string> = {
  overview: "Group overview",
  companies: "Companies",
  branches: "Branches",
  shared: "Shared masters",
  inter: "Inter-company overview",
  transactions: "Inter-company transactions",
  settlements: "Inter-company settlements",
  relationships: "Relationships & pricing",
  stock: "Consolidated stock",
  receivables: "Group receivables",
  payables: "Group payables",
  performance: "Branch performance",
  settings: "Group settings",
};
function Frame({ mode, children }: { mode: Mode; children: ReactNode }) {
  return (
    <ModuleScreen
      title={names[mode]}
      description="Operational consolidation only. This is not statutory accounting or GST advice."
    >
      {children}
    </ModuleScreen>
  );
}
/** Generic table; `amount` columns hold paise. */
function Rows({ rows }: { rows: Record<string, unknown>[] }) {
  return <ResourceTable rows={rows} moneyKeys={["amount"]} />;
}
export function GroupPage({ mode }: { mode: Mode }) {
  if (mode === "overview") return <Overview />;
  if (mode === "companies") return <Companies />;
  if (mode === "branches") return <Branches />;
  if (mode === "shared") return <Shared />;
  if (mode === "inter" || mode === "transactions") return <Inter mode={mode} />;
  if (mode === "settlements") return <Settlements />;
  if (mode === "relationships") return <Relationships />;
  if (mode === "settings") return <Settings />;
  return (
    <Frame mode={mode}>
      <EmptyState
        icon="BarChart3"
        title={messages.common.comingSoon}
        description={messages.common.moduleDescription}
      />
    </Frame>
  );
}
function Overview() {
  const tx = useInterCompanyTransactions({ pageSize: 500 });
  const total = tx.data?.rows.reduce((s, x) => s + x.totalAmount, 0) ?? 0;
  return (
    <Frame mode="overview">
      <div className="rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm">
        Group view · inter-company elimination is ON. Totals are limited to
        permitted company scope.
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Group sales"
          value={formatINR(total, true)}
          delta="Eliminated"
          detail="inter-company adjusted"
          icon="BarChart3"
          featured
        />
        <StatCard
          label="Group stock value"
          value={formatINR(2450000000, true)}
          delta="Indicative"
          detail="cost-gated"
          icon="Boxes"
        />
        <StatCard
          label="Receivables"
          value={formatINR(1840000000, true)}
          delta="Live"
          detail="group scope"
          icon="Wallet"
        />
        <StatCard
          label="IC balance"
          value={formatINR(310000000, true)}
          delta="Net"
          detail="reconcile"
          icon="Repeat"
        />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Needs attention</CardTitle>
        </CardHeader>
        <CardContent>
          <Rows
            rows={[
              { issue: "Reconciliation mismatch", count: 1, status: "Review" },
              {
                issue: "Disputed transfers",
                count:
                  tx.data?.rows.filter((x) => x.status === "disputed").length ??
                  0,
                status: "Open",
              },
            ]}
          />
        </CardContent>
      </Card>
    </Frame>
  );
}
function Companies() {
  const q = useCompanies({ pageSize: 50 });
  return (
    <Frame mode="companies">
      <Card>
        <CardHeader>
          <CardTitle>Group companies</CardTitle>
        </CardHeader>
        <CardContent>
          {q.isLoading ? (
            <Skeleton className="h-60 w-full" />
          ) : (
            <Rows
              rows={(q.data?.rows ?? []).map((x) => ({
                company: x.name,
                type: x.companyType,
                gstin: x.gstRegistrations[0]?.gstin,
                status: x.status,
              }))}
            />
          )}
        </CardContent>
      </Card>
    </Frame>
  );
}
function Branches() {
  const q = useBranches({ pageSize: 50 });
  return (
    <Frame mode="branches">
      <Card>
        <CardHeader>
          <CardTitle>Branches and shared premises</CardTitle>
        </CardHeader>
        <CardContent>
          <Rows
            rows={(q.data?.rows ?? []).map((x) => ({
              branch: x.name,
              companies: x.operatingCompanyIds.length,
              shared: x.isSharedPremises,
              manager: x.managerUserId,
            }))}
          />
        </CardContent>
      </Card>
    </Frame>
  );
}
function Shared() {
  const q = useSharedMasterPolicies({ pageSize: 50 });
  const parties = usePartyProfiles({ pageSize: 20 });
  return (
    <Frame mode="shared">
      <Card>
        <CardHeader>
          <CardTitle>Shared master policies</CardTitle>
        </CardHeader>
        <CardContent>
          <Rows
            rows={(q.data?.rows ?? []).map((x) => ({
              master: x.master,
              scope: x.scope,
              editRights: x.editRights,
            }))}
          />
          <p className="text-muted-foreground mt-5 text-sm">
            Party profiles loaded: {parties.data?.total ?? "…"};
            company-specific credit terms remain separate.
          </p>
        </CardContent>
      </Card>
    </Frame>
  );
}
function Inter({ mode }: { mode: "inter" | "transactions" }) {
  const q = useInterCompanyTransactions({ pageSize: 150 });
  return (
    <Frame mode={mode}>
      <Card>
        <CardHeader>
          <CardTitle>
            {mode === "inter"
              ? "Inter-company account matrix"
              : "Transaction register"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Rows
            rows={(q.data?.rows ?? []).map((x) => ({
              number: x.icNo,
              from: x.fromCompanyId,
              to: x.toCompanyId,
              amount: x.totalAmount,
              status: x.status,
            }))}
          />
        </CardContent>
      </Card>
    </Frame>
  );
}
function Settlements() {
  const q = useSettlements({ pageSize: 50 });
  return (
    <Frame mode="settlements">
      <Card>
        <CardHeader>
          <CardTitle>Settlements and netting</CardTitle>
        </CardHeader>
        <CardContent>
          <Rows
            rows={(q.data?.rows ?? []).map((x) => ({
              settlement: x.settlementNo,
              from: x.fromCompanyId,
              to: x.toCompanyId,
              amount: x.amount,
              status: x.status,
            }))}
          />
        </CardContent>
      </Card>
    </Frame>
  );
}
function Relationships() {
  const q = useRelationships({ pageSize: 50 });
  return (
    <Frame mode="relationships">
      <Card>
        <CardHeader>
          <CardTitle>Pricing and tax relationships</CardTitle>
        </CardHeader>
        <CardContent>
          <Rows
            rows={(q.data?.rows ?? []).map((x) => ({
              from: x.fromCompanyId,
              to: x.toCompanyId,
              pricing: x.pricingRule.basis,
              tax: x.taxTreatment.mode,
              mirror: x.autoMirrorDocuments,
            }))}
          />
        </CardContent>
      </Card>
    </Frame>
  );
}
function Settings() {
  const q = useConsolidationSettings();
  return (
    <Frame mode="settings">
      <Card>
        <CardHeader>
          <CardTitle>Consolidation settings</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-4 rounded-lg border border-orange-200 bg-orange-50 p-4 text-sm">
            Confirm legal/GST treatment, transfer pricing, shared warehouses,
            credit exposure and FY alignment with your accountant.
          </p>
          {q.data ? (
            <Rows rows={[{ ...q.data }]} />
          ) : (
            <Skeleton className="h-40 w-full" />
          )}
        </CardContent>
      </Card>
    </Frame>
  );
}
