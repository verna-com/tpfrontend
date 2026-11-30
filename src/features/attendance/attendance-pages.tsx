"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import { Button, Card, CardContent } from "@/components/ui/primitives";
import { columns } from "@/components/shared/columns";
import { DataTable } from "@/components/shared/data-table";
import {
  ListScreen,
  ModuleScreen,
  useServerTable,
} from "@/components/shared/module-screen";
import { StatusPill } from "@/components/shared/status-pill";
import { usePermission } from "@/components/shared/can";
import {
  ExportButtons,
  dayRowClass,
  timeOf,
  useEmployeeMap,
} from "@/features/attendance/attendance-shared";
import {
  CompOffApplyDialog,
  LeaveApplyDialog,
  PermissionApplyDialog,
  PunchDialog,
} from "@/features/attendance/attendance-workflows";
import {
  useAttendanceDays,
  useAttendanceEmployees,
  useCompOffRequests,
  useDecideCompOff,
  useDecideLeave,
  useDecidePermission,
  useHolidays,
  useLeaveRequests,
  usePermissionRequests,
} from "@/hooks/use-attendance";
import { useEffectiveDemoUser } from "@/hooks/use-org-context";
import { workflowSelectClass } from "@/components/shared/workflow-form";
import {
  dateKey,
  formatMinutes,
  liveTotalMinutes,
  summarizeMonth,
  type MonthlySummary,
} from "@/services/attendance-engine";
import type {
  AttendanceDay,
  CompOffRequest,
  LeaveRequest,
  PermissionRequest,
} from "@/types/attendance";

const currentMonth = () => dateKey(new Date()).slice(0, 7);

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
          {label}
        </p>
        <p className="mt-1 text-2xl font-semibold">{value}</p>
      </CardContent>
    </Card>
  );
}

/** PDF §2: today's biometric feed with running totals while working. */
export function LiveTrackPage() {
  const today = dateKey(new Date());
  const employees = useEmployeeMap();
  const query = useAttendanceDays({
    filters: { date: today },
    pageSize: 200,
    sort: { id: "employeeName", desc: false },
  });
  const [punchOpen, setPunchOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const rows = query.data?.rows ?? [];
  const count = (status: AttendanceDay["status"]) =>
    rows.filter((day) => day.status === status).length;

  const runningTotal = (day: AttendanceDay): number | null =>
    day.punchOut
      ? day.totalMinutes
      : day.punchIn
        ? liveTotalMinutes(day.punchIn, now)
        : null;
  const runningEffective = (day: AttendanceDay): number | null => {
    const total = runningTotal(day);
    if (total === null) return null;
    return day.punchOut
      ? day.effectiveMinutes
      : Math.max(0, total - day.breakMinutes - day.unpaidPermissionMinutes);
  };

  const dayColumns = useMemo<ColumnDef<AttendanceDay>[]>(
    () => [
      ...columns<AttendanceDay>(
        ["employeeName", "Employee"],
        {
          id: "code",
          header: "Code",
          enableSorting: false,
          cell: ({ row }) =>
            employees.get(row.original.employeeId)?.code ?? "—",
        },
        {
          id: "punchIn",
          header: "Punch in",
          enableSorting: false,
          cell: ({ row }) => timeOf(row.original.punchIn),
        },
        {
          id: "punchOut",
          header: "Punch out",
          enableSorting: false,
          cell: ({ row }) => timeOf(row.original.punchOut),
        },
        {
          id: "total",
          header: "Total time",
          enableSorting: false,
          cell: ({ row }) => formatMinutes(runningTotal(row.original)),
        },
        {
          id: "effective",
          header: "Effective time",
          enableSorting: false,
          cell: ({ row }) => formatMinutes(runningEffective(row.original)),
        },
        {
          accessorKey: "status",
          header: "Status",
          cell: ({ row }) => <StatusPill value={row.original.status} />,
        },
      ),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [employees, now],
  );

  return (
    <>
      <ModuleScreen
        title="Live track"
        description={`Biometric punch feed for ${today}. Running time updates while an employee is still working.`}
        query={query}
        action={{
          label: "Simulate punch",
          permission: "attendance:manage",
          onClick: () => setPunchOpen(true),
        }}
        actions={
          <ExportButtons
            title="Live attendance"
            columns={[
              { key: "employee", label: "Employee" },
              { key: "punchIn", label: "Punch in" },
              { key: "punchOut", label: "Punch out" },
              { key: "total", label: "Total" },
              { key: "effective", label: "Effective" },
              { key: "status", label: "Status" },
            ]}
            rows={rows.map((day) => ({
              employee: day.employeeName,
              punchIn: timeOf(day.punchIn),
              punchOut: timeOf(day.punchOut),
              total: formatMinutes(runningTotal(day)),
              effective: formatMinutes(runningEffective(day)),
              status: day.status,
            }))}
          />
        }
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Working" value={count("working")} />
          <StatCard label="Punched out" value={count("punched-out")} />
          <StatCard label="Absent" value={count("absent")} />
          <StatCard label="On leave" value={count("leave")} />
        </div>
        <DataTable
          columns={dayColumns}
          data={rows}
          isLoading={query.isLoading}
          manualPagination={false}
          initialPageSize={50}
          rowClassName={dayRowClass}
          emptyTitle="No punches today"
          emptyDescription="Punches appear here as the biometric device reports them."
        />
      </ModuleScreen>
      <PunchDialog open={punchOpen} onOpenChange={setPunchOpen} />
    </>
  );
}

/** PDF §3.1: employee-wise monthly summary with a daily drill-down. */
export function AttendanceDetailsPage() {
  const [month, setMonth] = useState(currentMonth);
  const days = useAttendanceDays({ filters: { month }, pageSize: 2000 });
  const employees = useAttendanceEmployees({ pageSize: 200 });
  const holidays = useHolidays({ pageSize: 200 });

  const summaries = useMemo<MonthlySummary[]>(() => {
    const holidayDates = new Set(
      (holidays.data?.rows ?? [])
        .filter((holiday) => holiday.active)
        .map((holiday) => holiday.date),
    );
    return (employees.data?.rows ?? []).map((employee) =>
      summarizeMonth(employee, days.data?.rows ?? [], month, holidayDates),
    );
  }, [employees.data, days.data, holidays.data, month]);

  const summaryColumns = useMemo<ColumnDef<MonthlySummary>[]>(
    () => [
      ...columns<MonthlySummary>(
        ["employeeName", "Employee"],
        ["workingDays", "Working days"],
        ["daysWorked", "Days worked"],
        {
          id: "total",
          header: "Total time",
          enableSorting: false,
          cell: ({ row }) => formatMinutes(row.original.totalMinutes),
        },
        {
          id: "effective",
          header: "Effective time",
          enableSorting: false,
          cell: ({ row }) => formatMinutes(row.original.effectiveMinutes),
        },
        {
          accessorKey: "completedDays",
          header: "≥ 8h days",
          cell: ({ row }) => (
            <span className="text-success font-medium">
              {row.original.completedDays}
            </span>
          ),
        },
        {
          accessorKey: "shortDays",
          header: "Short days",
          cell: ({ row }) => (
            <span className="text-destructive font-medium">
              {row.original.shortDays}
            </span>
          ),
        },
        {
          id: "actions",
          header: "Daily view",
          enableSorting: false,
          cell: ({ row }) => (
            <Link
              href={`/attendance/details/${row.original.employeeId}?month=${month}`}
              className="text-brand-ink text-sm font-medium hover:underline"
            >
              View days
            </Link>
          ),
        },
      ),
    ],
    [month],
  );

  return (
    <ModuleScreen
      title="Attendance details"
      description="Monthly summary per employee. Green rows completed 8 effective hours; red rows fell short."
      query={days}
      actions={
        <ExportButtons
          title="Monthly attendance"
          columns={[
            { key: "employeeName", label: "Employee" },
            { key: "workingDays", label: "Working days" },
            { key: "daysWorked", label: "Days worked" },
            { key: "total", label: "Total" },
            { key: "effective", label: "Effective" },
            { key: "completedDays", label: "≥8h days" },
            { key: "shortDays", label: "Short days" },
          ]}
          rows={summaries.map((summary) => ({
            ...summary,
            total: formatMinutes(summary.totalMinutes),
            effective: formatMinutes(summary.effectiveMinutes),
          }))}
        />
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="attendance-month" className="text-sm font-medium">
          Month
        </label>
        <input
          id="attendance-month"
          type="month"
          className={`${workflowSelectClass} w-48`}
          value={month}
          onChange={(event) =>
            event.target.value && setMonth(event.target.value)
          }
        />
      </div>
      <DataTable
        columns={summaryColumns}
        data={summaries}
        isLoading={days.isLoading || employees.isLoading}
        manualPagination={false}
        initialPageSize={50}
        emptyTitle="No employees in scope"
        emptyDescription="Change the working scope to see attendance."
      />
    </ModuleScreen>
  );
}

/** PDF §3.2: one employee's daily records for the selected month. */
export function EmployeeDailyPage() {
  const params = useParams<{ employeeId: string }>();
  const search = useSearchParams();
  const employeeId = params.employeeId;
  const month = search.get("month") ?? currentMonth();
  const employees = useEmployeeMap();
  const employee = employees.get(employeeId);
  const query = useAttendanceDays({
    filters: { employeeId, month },
    pageSize: 100,
    sort: { id: "date", desc: false },
  });
  const rows = query.data?.rows ?? [];

  const dayColumns = useMemo<ColumnDef<AttendanceDay>[]>(
    () =>
      columns<AttendanceDay>(
        ["date", "Date"],
        {
          id: "punchIn",
          header: "Punch in",
          enableSorting: false,
          cell: ({ row }) => timeOf(row.original.punchIn),
        },
        {
          id: "punchOut",
          header: "Punch out",
          enableSorting: false,
          cell: ({ row }) => timeOf(row.original.punchOut),
        },
        ["breakMinutes", "Break (min)"],
        ["unpaidPermissionMinutes", "Unpaid permission (min)"],
        {
          id: "total",
          header: "Total time",
          enableSorting: false,
          cell: ({ row }) => formatMinutes(row.original.totalMinutes),
        },
        {
          id: "effective",
          header: "Effective time",
          enableSorting: false,
          cell: ({ row }) => formatMinutes(row.original.effectiveMinutes),
        },
        {
          accessorKey: "status",
          header: "Status",
          cell: ({ row }) => (
            <StatusPill
              value={
                row.original.leaveKind === "comp-off"
                  ? "comp-off"
                  : row.original.status
              }
            />
          ),
        },
      ),
    [],
  );

  return (
    <ModuleScreen
      title={`${employee?.name ?? "Employee"} · daily attendance`}
      description={`${employee?.code ?? employeeId} · ${month}. Weekly offs and public holidays are not listed.`}
      query={query}
      actions={
        <>
          <Button variant="outline" size="sm" asChild>
            <Link href="/attendance">Back to summary</Link>
          </Button>
          <ExportButtons
            title="Daily attendance"
            columns={[
              { key: "date", label: "Date" },
              { key: "punchIn", label: "Punch in" },
              { key: "punchOut", label: "Punch out" },
              { key: "total", label: "Total" },
              { key: "effective", label: "Effective" },
              { key: "status", label: "Status" },
            ]}
            rows={rows.map((day) => ({
              date: day.date,
              punchIn: timeOf(day.punchIn),
              punchOut: timeOf(day.punchOut),
              total: formatMinutes(day.totalMinutes),
              effective: formatMinutes(day.effectiveMinutes),
              status: day.status,
            }))}
          />
        </>
      }
    >
      <DataTable
        columns={dayColumns}
        data={rows}
        isLoading={query.isLoading}
        manualPagination={false}
        initialPageSize={50}
        rowClassName={dayRowClass}
        emptyTitle="No records this month"
        emptyDescription="Days appear once the biometric feed reports punches."
      />
    </ModuleScreen>
  );
}

/** Approve / reject / cancel controls shared by the request screens. */
function useDecisionButtons() {
  const { user } = useEffectiveDemoUser();
  const canApprove = usePermission("attendance:approve");
  const canManage = usePermission("attendance:manage");
  return { user, canApprove, canManage };
}

const statusFilter = (
  value: string,
  onChange: (value: string) => void,
  options: string[],
) => (
  <div className="flex flex-wrap items-center gap-2">
    <label htmlFor="request-status" className="text-sm font-medium">
      Status
    </label>
    <select
      id="request-status"
      className={`${workflowSelectClass} w-44`}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      <option value="">All</option>
      {options.map((option) => (
        <option key={option} value={option}>
          {option.charAt(0).toUpperCase() + option.slice(1)}
        </option>
      ))}
    </select>
  </div>
);

/** PDF §4: leave applications with manager/admin approval. */
export function LeavePage() {
  const table = useServerTable();
  const [status, setStatus] = useState("");
  const query = useLeaveRequests({
    ...table.options,
    sort: table.options.sort ?? { id: "appliedAt", desc: true },
    ...(status ? { filters: { status } } : {}),
  });
  const { user, canApprove, canManage } = useDecisionButtons();
  const [applyOpen, setApplyOpen] = useState(false);
  const decide = useDecideLeave((leave) =>
    toast.success(`Leave request ${leave.status}`),
  );

  const actionColumn = useMemo<ColumnDef<LeaveRequest>>(
    () => ({
      id: "actions",
      header: "Decision",
      enableSorting: false,
      cell: ({ row }) => {
        const leave = row.original;
        if (leave.status !== "pending")
          return <span className="text-muted-foreground">—</span>;
        const canCancel = leave.employeeId === user?.id || canManage;
        return (
          <div className="flex flex-wrap gap-1.5">
            {canApprove ? (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={decide.isPending}
                  onClick={() =>
                    decide.mutate({
                      id: leave.id,
                      request: { decision: "approved" },
                    })
                  }
                >
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={decide.isPending}
                  onClick={() =>
                    decide.mutate({
                      id: leave.id,
                      request: { decision: "rejected" },
                    })
                  }
                >
                  Reject
                </Button>
              </>
            ) : null}
            {canCancel ? (
              <Button
                size="sm"
                variant="ghost"
                disabled={decide.isPending}
                onClick={() =>
                  decide.mutate({
                    id: leave.id,
                    request: { decision: "cancelled" },
                  })
                }
              >
                Cancel
              </Button>
            ) : null}
          </div>
        );
      },
    }),
    [canApprove, canManage, user?.id, decide],
  );

  const leaveColumns = useMemo<ColumnDef<LeaveRequest>[]>(
    () => [
      ...columns<LeaveRequest>(
        ["employeeName", "Employee"],
        ["leaveType", "Type"],
        ["durationType", "Duration"],
        {
          id: "dates",
          header: "Date(s)",
          enableSorting: false,
          cell: ({ row }) =>
            row.original.durationType === "multi-day"
              ? `${row.original.fromDate} → ${row.original.toDate}`
              : (row.original.leaveDate ?? "—"),
        },
        ["days", "Days"],
        ["reason", "Reason"],
        ["status", "Status"],
      ),
      actionColumn,
    ],
    [actionColumn],
  );

  return (
    <>
      <ListScreen
        title="Leave"
        description="One day, half day or multi-day leave. Holidays and weekly offs are excluded from the day count."
        action={{
          label: "Apply leave",
          permission: "attendance:apply",
          onClick: () => setApplyOpen(true),
        }}
        actions={
          <ExportButtons
            title="Leave report"
            columns={[
              { key: "employeeName", label: "Employee" },
              { key: "leaveType", label: "Type" },
              { key: "durationType", label: "Duration" },
              { key: "days", label: "Days" },
              { key: "status", label: "Status" },
            ]}
            rows={
              (query.data?.rows ?? []) as unknown as Record<string, unknown>[]
            }
          />
        }
        query={query}
        table={table}
        columns={leaveColumns}
      >
        {statusFilter(status, setStatus, [
          "pending",
          "approved",
          "rejected",
          "cancelled",
        ])}
      </ListScreen>
      <LeaveApplyDialog open={applyOpen} onOpenChange={setApplyOpen} />
    </>
  );
}

/** PDF §5: short-time permissions; unpaid time reduces effective time. */
export function PermissionPage() {
  const table = useServerTable();
  const [status, setStatus] = useState("");
  const query = usePermissionRequests({
    ...table.options,
    sort: table.options.sort ?? { id: "appliedAt", desc: true },
    ...(status ? { filters: { status } } : {}),
  });
  const { canApprove } = useDecisionButtons();
  const [applyOpen, setApplyOpen] = useState(false);
  const decide = useDecidePermission((permission) =>
    toast.success(`Permission request ${permission.status}`),
  );

  const actionColumn = useMemo<ColumnDef<PermissionRequest>>(
    () => ({
      id: "actions",
      header: "Decision",
      enableSorting: false,
      cell: ({ row }) => {
        const permission = row.original;
        if (permission.status !== "pending" || !canApprove)
          return <span className="text-muted-foreground">—</span>;
        return (
          <div className="flex flex-wrap gap-1.5">
            <Button
              size="sm"
              variant="outline"
              disabled={decide.isPending}
              onClick={() =>
                decide.mutate({
                  id: permission.id,
                  request: { decision: "approved" },
                })
              }
            >
              Approve
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={decide.isPending}
              onClick={() =>
                decide.mutate({
                  id: permission.id,
                  request: { decision: "rejected" },
                })
              }
            >
              Reject
            </Button>
          </div>
        );
      },
    }),
    [canApprove, decide],
  );

  const permissionColumns = useMemo<ColumnDef<PermissionRequest>[]>(
    () => [
      ...columns<PermissionRequest>(
        ["employeeName", "Employee"],
        ["date", "Date"],
        ["fromTime", "From"],
        ["toTime", "To"],
        {
          id: "minutes",
          header: "Duration",
          enableSorting: false,
          cell: ({ row }) => formatMinutes(row.original.minutes),
        },
        ["unpaid", "Unpaid"],
        ["reason", "Reason"],
        ["status", "Status"],
      ),
      actionColumn,
    ],
    [actionColumn],
  );

  return (
    <>
      <ListScreen
        title="Permission"
        description="Short-time permission during working hours. Approved unpaid time is deducted from effective time."
        action={{
          label: "Apply permission",
          permission: "attendance:apply",
          onClick: () => setApplyOpen(true),
        }}
        actions={
          <ExportButtons
            title="Permission report"
            columns={[
              { key: "employeeName", label: "Employee" },
              { key: "date", label: "Date" },
              { key: "fromTime", label: "From" },
              { key: "toTime", label: "To" },
              { key: "minutes", label: "Minutes" },
              { key: "status", label: "Status" },
            ]}
            rows={
              (query.data?.rows ?? []) as unknown as Record<string, unknown>[]
            }
          />
        }
        query={query}
        table={table}
        columns={permissionColumns}
      >
        {statusFilter(status, setStatus, ["pending", "approved", "rejected"])}
      </ListScreen>
      <PermissionApplyDialog open={applyOpen} onOpenChange={setApplyOpen} />
    </>
  );
}

/** PDF §6: comp-off requests, separate from the leave balance. */
export function CompOffPage() {
  const table = useServerTable();
  const [status, setStatus] = useState("");
  const query = useCompOffRequests({
    ...table.options,
    sort: table.options.sort ?? { id: "appliedAt", desc: true },
    ...(status ? { filters: { status } } : {}),
  });
  const { canApprove } = useDecisionButtons();
  const [applyOpen, setApplyOpen] = useState(false);
  const decide = useDecideCompOff((comp) =>
    toast.success(`Comp-off request ${comp.status}`),
  );

  const actionColumn = useMemo<ColumnDef<CompOffRequest>>(
    () => ({
      id: "actions",
      header: "Decision",
      enableSorting: false,
      cell: ({ row }) => {
        const comp = row.original;
        if (comp.status !== "pending" || !canApprove)
          return <span className="text-muted-foreground">—</span>;
        return (
          <div className="flex flex-wrap gap-1.5">
            <Button
              size="sm"
              variant="outline"
              disabled={decide.isPending}
              onClick={() =>
                decide.mutate({
                  id: comp.id,
                  request: { decision: "approved" },
                })
              }
            >
              Approve
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={decide.isPending}
              onClick={() =>
                decide.mutate({
                  id: comp.id,
                  request: { decision: "rejected" },
                })
              }
            >
              Reject
            </Button>
          </div>
        );
      },
    }),
    [canApprove, decide],
  );

  const compColumns = useMemo<ColumnDef<CompOffRequest>[]>(
    () => [
      ...columns<CompOffRequest>(
        ["employeeName", "Employee"],
        ["date", "Date"],
        ["dayType", "Day type"],
        ["reason", "Reason"],
        ["status", "Status"],
      ),
      actionColumn,
    ],
    [actionColumn],
  );

  return (
    <>
      <ListScreen
        title="Comp-off"
        description="Compensatory off for work on holidays or weekly offs. Kept separate from normal leave."
        action={{
          label: "Apply comp-off",
          permission: "attendance:apply",
          onClick: () => setApplyOpen(true),
        }}
        actions={
          <ExportButtons
            title="Comp-off report"
            columns={[
              { key: "employeeName", label: "Employee" },
              { key: "date", label: "Date" },
              { key: "dayType", label: "Day type" },
              { key: "status", label: "Status" },
            ]}
            rows={
              (query.data?.rows ?? []) as unknown as Record<string, unknown>[]
            }
          />
        }
        query={query}
        table={table}
        columns={compColumns}
      >
        {statusFilter(status, setStatus, ["pending", "approved", "rejected"])}
      </ListScreen>
      <CompOffApplyDialog open={applyOpen} onOpenChange={setApplyOpen} />
    </>
  );
}
