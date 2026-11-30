"use client";
import { useState } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AccessDenied } from "@/components/shared/access-denied";
import { ModuleScreen, ResourceTable } from "@/components/shared/module-screen";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui/primitives";
import { formatINR } from "@/lib/formatters";
import { exportReportToExcel, exportReportToPdf } from "@/lib/export-utils";
import { useReport, useReportDefinitions } from "@/hooks/use-reporting";
import { reportDefinitions } from "@/lib/report-definitions";

function Frame({
  title,
  actions,
  children,
}: {
  title: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <ModuleScreen
      title={title}
      description="Management information only — not statutory accounts or GST returns."
      actions={actions}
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
              <div className="text-brand-ink mt-3 text-xs uppercase">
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
  const def = reportDefinitions.find((d) => d.id === id);
  const allowed = useReportDefinitions().some((d) => d.id === id);
  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [groupBy, setGroupBy] = useState("");

  const q = useReport(
    id,
    {
      ...(search ? { search } : {}),
      ...(fromDate ? { dateFrom: fromDate } : {}),
      ...(toDate ? { dateTo: toDate } : {}),
      ...(groupBy ? { groupBy } : {}),
    },
    allowed,
  );
  if (!def) notFound();
  if (!allowed) return <AccessDenied />;

  const rawRows = q.data?.rows ?? [];
  const rows = groupBy
    ? Object.values(
        rawRows.reduce<Record<string, Record<string, unknown>>>((acc, row) => {
          const keyVal = String(row[groupBy] ?? "Other");
          const existing = acc[keyVal] ?? {
            [groupBy]: keyVal,
            count: 0,
            total: 0,
          };
          existing.count = Number(existing.count) + 1;
          existing.total =
            Number(existing.total) +
            Number(row.total ?? row.amount ?? row.outstanding ?? 0);
          acc[keyVal] = existing;
          return acc;
        }, {}),
      )
    : rawRows;

  const keys = Object.keys(rows[0] ?? {});
  const cols = keys.map((key) => ({
    key,
    label: key,
    render: (value: unknown) =>
      typeof value === "number" &&
      (key.toLowerCase().includes("amount") ||
        key === "total" ||
        key === "outstanding")
        ? formatINR(value)
        : String(value ?? "—"),
  }));

  return (
    <Frame
      title={def.name}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!rows.length}
            onClick={() => void exportReportToPdf(def.name, cols, rows)}
          >
            Export PDF
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!rows.length}
            onClick={() => void exportReportToExcel(def.id, cols, rows)}
          >
            Export Excel
          </Button>
        </div>
      }
    >
      <Card>
        <CardHeader className="space-y-3">
          <CardTitle>
            {q.isLoading ? "Loading report…" : `${rows.length} rows`}
          </CardTitle>
          <div className="grid gap-3 sm:grid-cols-4">
            <Input
              placeholder="Filter rows…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Filter report"
            />
            <Input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              aria-label="From date"
            />
            <Input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              aria-label="To date"
            />
            <select
              aria-label="Group by"
              className="border-border bg-background h-10 rounded-full border px-3 text-sm"
              value={groupBy}
              onChange={(e) => setGroupBy(e.target.value)}
            >
              <option value="">No grouping</option>
              {def.columns
                .filter((c) => c.type === "text")
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    Group by {c.label}
                  </option>
                ))}
            </select>
          </div>
        </CardHeader>
        <CardContent>
          <ResourceTable
            rows={rows.slice(0, 100)}
            columns={cols}
            loading={q.isLoading}
            total={rows.length}
          />
          {q.data?.warnings.map((warning) => (
            <p
              key={warning}
              className="mt-4 rounded-lg border border-orange-200 bg-orange-50 p-3 text-xs dark:border-orange-900 dark:bg-orange-950/30"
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
