"use client";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AccessDenied } from "@/components/shared/access-denied";
import { ModuleScreen, ResourceTable } from "@/components/shared/module-screen";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";
import { formatINR } from "@/lib/formatters";
import { useReport, useReportDefinitions } from "@/hooks/use-reporting";
import { reportDefinitions } from "@/lib/report-definitions";
function Frame({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <ModuleScreen
      title={title}
      description="Management information only — not statutory accounts or GST returns."
    >
      {children}
      <p className="text-muted-foreground text-xs">
        Generated in IST · permitted scope only · management information, not
        statutory accounts.
      </p>
    </ModuleScreen>
  );
}
export function ReportsHome() {
  const defs = useReportDefinitions();
  return (
    <Frame title="Report library">
      <Card>
        <CardHeader>
          <CardTitle>Reports</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          {defs.map((d) => (
            <Link
              key={d.id}
              href={`/reports/${d.id}`}
              className="hover:bg-muted rounded-xl border p-4"
            >
              <div className="font-medium">{d.name}</div>
              <div className="text-muted-foreground mt-1 text-sm">
                {d.description}
              </div>
              <div className="text-brand mt-3 text-xs uppercase">
                {d.category}
              </div>
            </Link>
          ))}
        </CardContent>
      </Card>
    </Frame>
  );
}
export function ReportViewer({ id }: { id: string }) {
  const allowed = useReportDefinitions().some((d) => d.id === id);
  const q = useReport(id, {}, allowed);
  if (!reportDefinitions.some((d) => d.id === id)) notFound();
  if (!allowed) return <AccessDenied />;
  const rows = q.data?.rows ?? [];
  const keys = Object.keys(rows[0] ?? {});
  return (
    <Frame title={q.data ? id.replaceAll("-", " ") : "Report viewer"}>
      <Card>
        <CardHeader>
          <CardTitle>
            {q.isLoading ? "Loading report…" : `${rows.length} rows`}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResourceTable
            rows={rows.slice(0, 100)}
            columns={keys.map((key) => ({
              key,
              label: key,
              render: (value: unknown) =>
                typeof value === "number" &&
                (key.toLowerCase().includes("amount") ||
                  key === "total" ||
                  key === "outstanding")
                  ? formatINR(value)
                  : String(value ?? "—"),
            }))}
            loading={q.isLoading}
            total={rows.length}
          />
          {q.data?.warnings.map((warning) => (
            <p
              key={warning}
              className="mt-4 rounded-lg border border-orange-200 bg-orange-50 p-3 text-xs"
            >
              {warning}
            </p>
          ))}
        </CardContent>
      </Card>
    </Frame>
  );
}
export function ReportsDashboard() {
  const q = useReport("sales-register");
  return (
    <Frame title="Management dashboard">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <div className="text-muted-foreground text-sm">Net sales</div>
            <div className="mt-2 text-3xl font-semibold">
              {formatINR(q.data?.totals.total ?? 0)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="text-muted-foreground text-sm">
              Receivables report
            </div>
            <div className="mt-2 text-3xl font-semibold">Ready</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="text-muted-foreground text-sm">Data freshness</div>
            <div className="mt-2 text-3xl font-semibold">Live</div>
          </CardContent>
        </Card>
      </div>
    </Frame>
  );
}
