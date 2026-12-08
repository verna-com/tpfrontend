"use client";

import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { Button, Card, CardContent } from "@/components/ui/primitives";
import { columns } from "@/components/shared/columns";
import { ListScreen, useServerTable } from "@/components/shared/module-screen";
import { PageHeader } from "@/components/shared/page-header";
import { HrStatGrid } from "@/features/hr/hr-shared";
import { useAuditLogs } from "@/hooks/use-administration";
import {
  useAdminBranches,
  useAdminCompanies,
  useAdminUsers,
} from "@/hooks/use-admin";
import { formatDate, formatRelative } from "@/lib/formatters";
import type { AuditEntry } from "@/types/administration";

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1);

const quickLinks = [
  {
    label: "Branches",
    description: "Company branches, showrooms and stock locations",
    href: "/masters/branches",
  },
  {
    label: "Users & roles",
    description: "System accounts, roles and permissions",
    href: "/users-roles",
  },
  {
    label: "Audit log",
    description: "Recorded user actions across every module",
    href: "/administration/audit",
  },
  {
    label: "Settings",
    description: "Company general, accounts and data settings",
    href: "/settings",
  },
  {
    label: "Security center",
    description: "Passwords, sessions and device policy",
    href: "/administration/security",
  },
  {
    label: "System status",
    description: "Service health and diagnostics",
    href: "/administration/system",
  },
];

/** Landing page for the Administration section: org numbers, quick links and
 * the tail of the audit trail. */
export function AdministrationHub() {
  const companies = useAdminCompanies();
  const branches = useAdminBranches();
  const users = useAdminUsers();
  const audit = useAuditLogs({ pageSize: 5 });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Administration"
        description="System-wide controls: organization, security, data and the audit trail."
      />
      <HrStatGrid
        items={[
          { label: "Companies", value: companies.data?.length ?? 0 },
          { label: "Branches", value: branches.data?.length ?? 0 },
          { label: "Users", value: users.data?.length ?? 0 },
          {
            label: "Audit events",
            value: audit.data?.total ?? 0,
            hint: "Recorded user actions",
          },
        ]}
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {quickLinks.map((item) => (
          <Link key={item.href} href={item.href}>
            <Card className="hover:border-primary/40 h-full transition">
              <CardContent className="p-4">
                <p className="text-sm font-semibold">{item.label}</p>
                <p className="text-muted-foreground mt-1 text-xs">
                  {item.description}
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
      {audit.data?.rows.length ? (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold">Recent activity</p>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/administration/audit">View all</Link>
              </Button>
            </div>
            <ul className="mt-2 divide-y">
              {audit.data.rows.map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-baseline justify-between gap-3 py-2 text-sm"
                >
                  <span className="min-w-0 truncate">
                    <span className="font-medium">{entry.actorName}</span>{" "}
                    <span className="text-muted-foreground">
                      {entry.summary}
                    </span>
                  </span>
                  <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
                    {formatRelative(entry.timestamp)}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

/** Read-only, paginated trail of user actions across modules. */
export function AuditLogPage() {
  const table = useServerTable();
  const query = useAuditLogs(table.options);
  const tableColumns: ColumnDef<AuditEntry>[] = [
    ...columns<AuditEntry>(
      {
        accessorKey: "timestamp",
        header: "Time",
        cell: ({ row }) =>
          formatDate(row.original.timestamp, "d MMM yyyy, HH:mm"),
      },
      ["actorName", "Actor"],
      ["role", "Role"],
      {
        accessorKey: "module",
        header: "Module",
        cell: ({ row }) => capitalize(row.original.module),
      },
      {
        accessorKey: "action",
        header: "Action",
        cell: ({ row }) => capitalize(row.original.action),
      },
      {
        accessorKey: "entityType",
        header: "Entity",
        cell: ({ row }) => capitalize(row.original.entityType),
      },
      ["summary", "Summary"],
    ),
  ];

  return (
    <ListScreen
      title="Audit log"
      description="Recorded user actions across every module, newest first."
      query={query}
      table={table}
      columns={tableColumns}
    />
  );
}
