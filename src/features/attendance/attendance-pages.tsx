"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import {
  Button,
  Card,
  CardContent,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Input,
} from "@/components/ui/primitives";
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
  DayColourLegend,
  ExportButtons,
  dayRowClass,
  timeOf,
  useEmployeeMap,
} from "@/features/attendance/attendance-shared";
import {
  LeaveApplyDialog,
  PermissionApplyDialog,
  PunchDialog,
} from "@/features/attendance/attendance-workflows";
import {
  useAttendanceDays,
  useAttendanceEmployees,
  useAttendancePunches,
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
  dateRange,
  formatMinutes,
  isWeeklyOff,
  leaveLedger,
  liveTotalMinutes,
  summarizeMonth,
  weekdayName,
  type MonthlySummary,
} from "@/services/attendance-engine";
import type {
  AttendanceDay,
  AttendancePunch,
  LeaveRequest,
  PermissionRequest,
} from "@/types/attendance";

const currentMonth = () => dateKey(new Date()).slice(0, 7);

/**
 * A supervisor (approve or manage) sees every login; everyone else sees only
 * their own attendance and leave balance.
 */
function useSeesEveryone() {
  const canApprove = usePermission("attendance:approve");
  const canManage = usePermission("attendance:manage");
  return canApprove || canManage;
}

/** Every punch of one employee on one day, in time order. */
function usePunchesByEmployee(date: string) {
  const punches = useAttendancePunches({ pageSize: 2000 });
  return useMemo(() => {
    const map = new Map<string, AttendancePunch[]>();
    for (const punch of punches.data?.rows ?? []) {
      if (dateKey(new Date(punch.punchedAt)) !== date) continue;
      map.set(punch.employeeId, [...(map.get(punch.employeeId) ?? []), punch]);
    }
    for (const list of map.values())
      list.sort((a, b) => a.punchedAt.localeCompare(b.punchedAt));
    return map;
  }, [punches.data, date]);
}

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
  const [viewing, setViewing] = useState<AttendanceDay | null>(null);
  const [now, setNow] = useState(() => new Date());
  const { user } = useEffectiveDemoUser();
  const seesEveryone = useSeesEveryone();
  const punchesByEmployee = usePunchesByEmployee(today);
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  // Your own day unless you supervise the module.
  const rows = useMemo(() => {
    const all = query.data?.rows ?? [];
    return seesEveryone
      ? all
      : all.filter((day) => day.employeeId === user?.id);
  }, [query.data, seesEveryone, user?.id]);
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
          // The list shows the day's in and out; the view lists every punch.
          id: "punches",
          header: "In / Out",
          enableSorting: false,
          cell: ({ row }) => {
            const count =
              punchesByEmployee.get(row.original.employeeId)?.length ?? 0;
            return (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setViewing(row.original)}
              >
                View ({count})
              </Button>
            );
          },
        },
        {
          accessorKey: "status",
          header: "Status",
          cell: ({ row }) => <StatusPill value={row.original.status} />,
        },
      ),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [employees, now, punchesByEmployee],
  );

  return (
    <>
      <ModuleScreen
        title="Live track"
        description={`Biometric punch feed for ${today}. ${seesEveryone ? "Every employee" : "Your own"} in and out for the day; open View for each punch.`}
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
      {viewing ? (
        <PunchLogDialog
          key={viewing.id}
          day={viewing}
          punches={punchesByEmployee.get(viewing.employeeId) ?? []}
          onClose={() => setViewing(null)}
        />
      ) : null}
    </>
  );
}

/** Every access-card punch of one day: in, out, and any in and out after it. */
function PunchLogDialog({
  day,
  punches,
  onClose,
}: {
  day: AttendanceDay;
  punches: AttendancePunch[];
  onClose: () => void;
}) {
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="max-w-md">
        <DialogTitle>
          {day.employeeName} · {day.date}
        </DialogTitle>
        <DialogDescription>
          Every punch on the access card for this day. The list keeps the
          running totals; the in and out times are here.
        </DialogDescription>
        <ol className="mt-4 space-y-2 text-sm">
          {punches.map((punch, index) => (
            <li
              key={punch.id}
              className="flex items-center justify-between rounded-xl border px-3 py-2"
            >
              <span className="font-medium">
                {index % 2 === 0 ? "In" : "Out"}
              </span>
              <span className="tabular-nums">{timeOf(punch.punchedAt)}</span>
            </li>
          ))}
          {punches.length === 0 ? (
            <li className="text-muted-foreground">
              No punches recorded for this day.
            </li>
          ) : null}
        </ol>
        <div className="mt-4 flex items-center justify-between gap-3 text-sm">
          <span className="text-muted-foreground">
            Total {formatMinutes(day.totalMinutes)} · Effective{" "}
            {formatMinutes(day.effectiveMinutes)}
          </span>
          <Button onClick={onClose}>Close</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** PDF §3.1: employee-wise monthly summary with a daily drill-down. */
export function AttendanceDetailsPage() {
  const [month, setMonth] = useState(currentMonth);
  const days = useAttendanceDays({ filters: { month }, pageSize: 2000 });
  const employees = useAttendanceEmployees({ pageSize: 200 });
  const employeeCodes = useEmployeeMap();
  const holidays = useHolidays({ pageSize: 200 });
  const { user } = useEffectiveDemoUser();
  const seesEveryone = useSeesEveryone();

  const summaries = useMemo<MonthlySummary[]>(() => {
    const holidayDates = new Set(
      (holidays.data?.rows ?? [])
        .filter((holiday) => holiday.active)
        .map((holiday) => holiday.date),
    );
    const all = (employees.data?.rows ?? []).map((employee) =>
      summarizeMonth(employee, days.data?.rows ?? [], month, holidayDates),
    );
    // Your own month unless you supervise the module.
    return seesEveryone
      ? all
      : all.filter((row) => row.employeeId === user?.id);
  }, [employees.data, days.data, holidays.data, month, seesEveryone, user?.id]);

  const summaryColumns = useMemo<ColumnDef<MonthlySummary>[]>(
    () => [
      ...columns<MonthlySummary>(
        {
          id: "employeeCode",
          header: "Employee ID",
          enableSorting: false,
          cell: ({ row }) =>
            employeeCodes.get(row.original.employeeId)?.code ?? "—",
        },
        ["employeeName", "Name"],
        {
          id: "total",
          header: "Total hours",
          enableSorting: false,
          cell: ({ row }) => formatMinutes(row.original.totalMinutes),
        },
        {
          id: "effective",
          header: "Effective hours",
          enableSorting: false,
          cell: ({ row }) => formatMinutes(row.original.effectiveMinutes),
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
    [employeeCodes, month],
  );

  return (
    <ModuleScreen
      title="Attendance details"
      description={`Access-card (biometric) hours for ${seesEveryone ? "the month: employee ID, name, total hours and effective hours" : "your month"}. 8 hours a day is mandatory; open View days for the in and out of every day.`}
      query={days}
      actions={
        <ExportButtons
          title="Monthly attendance"
          columns={[
            { key: "employeeId", label: "Employee ID" },
            { key: "employeeName", label: "Name" },
            { key: "total", label: "Total hours" },
            { key: "effective", label: "Effective hours" },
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
  const { user } = useEffectiveDemoUser();
  const seesEveryone = useSeesEveryone();
  const allowed = seesEveryone || employeeId === user?.id;
  const query = useAttendanceDays({
    filters: { employeeId, month },
    pageSize: 100,
    sort: { id: "date", desc: false },
  });
  // The month reads as a chart: weekly offs appear too, marked, without
  // punches, so Saturday and Sunday are visible in the day column.
  const chartRows = useMemo<AttendanceDay[]>(() => {
    const merged = [...(query.data?.rows ?? [])];
    const [year, monthNumber] = month.split("-").map(Number);
    const lastDay = new Date(year!, monthNumber!, 0).getDate();
    const range = dateRange(
      `${month}-01`,
      `${month}-${String(lastDay).padStart(2, "0")}`,
    );
    for (const date of range) {
      if (!isWeeklyOff(date) || merged.some((day) => day.date === date))
        continue;
      merged.push({
        id: `att-${employeeId}-${date}`,
        employeeId,
        employeeName: employee?.name ?? "",
        companyId: employee?.companyId ?? "",
        branchId: employee?.branchId ?? "",
        date,
        punchIn: null,
        punchOut: null,
        breakMinutes: 0,
        unpaidPermissionMinutes: 0,
        totalMinutes: null,
        effectiveMinutes: null,
        completed8h: false,
        status: "week-off",
      });
    }
    return merged.sort((a, b) => a.date.localeCompare(b.date));
  }, [query.data, month, employeeId, employee]);

  const dayColumns = useMemo<ColumnDef<AttendanceDay>[]>(
    () =>
      columns<AttendanceDay>(
        ["date", "Date"],
        {
          // The day of the week, with Saturday and Sunday marked, so the month
          // reads as a chart of in and out times.
          id: "day",
          header: "Day",
          enableSorting: false,
          cell: ({ row }) => {
            const date = row.original.date;
            const weekday = weekdayName(date);
            return (
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                {weekday}
                {isWeeklyOff(date) ? (
                  <span className="text-muted-foreground text-xs">
                    week off
                  </span>
                ) : weekday === "Saturday" ? (
                  <span className="text-muted-foreground text-xs">weekend</span>
                ) : null}
              </span>
            );
          },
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
      description={`${employee?.code ?? employeeId} · ${month}. Biometric in and out for every day; weekly offs are shown as week off.`}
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
              { key: "day", label: "Day" },
              { key: "punchIn", label: "Punch in" },
              { key: "punchOut", label: "Punch out" },
              { key: "total", label: "Total" },
              { key: "effective", label: "Effective" },
              { key: "status", label: "Status" },
            ]}
            rows={chartRows.map((day) => ({
              date: day.date,
              day: weekdayName(day.date),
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
      {allowed ? (
        <>
          <DataTable
            columns={dayColumns}
            data={chartRows}
            isLoading={query.isLoading}
            manualPagination={false}
            initialPageSize={50}
            rowClassName={dayRowClass}
            emptyTitle="No records this month"
            emptyDescription="Days appear once the biometric feed reports punches."
          />
          <div className="mt-3">
            <DayColourLegend />
          </div>
        </>
      ) : (
        <Card>
          <CardContent className="text-muted-foreground p-6 text-sm">
            You can open only your own attendance. Use Attendance details to see
            your month.
          </CardContent>
        </Card>
      )}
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

/**
 * Leave balance per employee: one leave credited a month, approved leave drawn
 * down from it, and anything above the credit posted as loss of pay.
 */
function LeaveBalanceTable({ month }: { month: string }) {
  const { user } = useEffectiveDemoUser();
  const seesEveryone = useSeesEveryone();
  const [search, setSearch] = useState("");
  const employees = useAttendanceEmployees({ pageSize: 200 });
  const leaves = useLeaveRequests({ pageSize: 2000 });
  const holidays = useHolidays({ pageSize: 200 });
  const rows = useMemo(() => {
    const holidayDates = new Set(
      (holidays.data?.rows ?? [])
        .filter((holiday) => holiday.active)
        .map((holiday) => holiday.date),
    );
    const allLeaves = leaves.data?.rows ?? [];
    const term = search.trim().toLowerCase();
    // Your own balance unless you supervise the module; supervisors can
    // search every login.
    return (employees.data?.rows ?? [])
      .filter((employee) => {
        if (!seesEveryone) return employee.id === user?.id;
        if (!term) return true;
        return (
          employee.name.toLowerCase().includes(term) ||
          employee.code.toLowerCase().includes(term)
        );
      })
      .map((employee) => leaveLedger(employee, allLeaves, month, holidayDates));
  }, [
    employees.data,
    holidays.data,
    leaves.data,
    month,
    search,
    seesEveryone,
    user?.id,
  ]);

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold">
              {seesEveryone ? "Leave balance" : "Your leave balance"}
            </p>
            <p className="text-muted-foreground text-xs">
              One leave is credited every month of the leave year (April to
              March). Approved leave reduces the balance; days beyond it are
              posted as loss of pay.
            </p>
          </div>
          <div className="flex items-end gap-3">
            {seesEveryone ? (
              <div>
                <label
                  htmlFor="leave-balance-search"
                  className="text-muted-foreground text-xs"
                >
                  Search employee
                </label>
                <Input
                  id="leave-balance-search"
                  value={search}
                  placeholder="Name or employee ID"
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
            ) : null}
            <p className="text-muted-foreground text-xs">{month}</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-sm">
            <thead>
              <tr className="text-muted-foreground border-b text-left text-xs uppercase">
                <th className="px-2 py-2 font-medium">Employee</th>
                <th className="px-2 py-2 font-medium">Monthly open</th>
                <th className="px-2 py-2 font-medium">Credited limit</th>
                <th className="px-2 py-2 font-medium">Leave taken</th>
                <th className="px-2 py-2 font-medium">Balance</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.employeeId} className="border-b last:border-b-0">
                  <td className="px-2 py-2">{row.employeeName}</td>
                  <td className="px-2 py-2 tabular-nums">
                    {row.monthlyCredit}
                  </td>
                  <td className="px-2 py-2 tabular-nums">
                    {row.creditedToDate}
                  </td>
                  <td className="px-2 py-2 tabular-nums">
                    {row.taken}
                    {row.lopDays ? (
                      <span className="text-destructive ml-1 text-xs">
                        ({row.lopDays} LOP)
                      </span>
                    ) : null}
                  </td>
                  <td className="px-2 py-2 font-semibold tabular-nums">
                    {row.balance}
                  </td>
                </tr>
              ))}
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="text-muted-foreground px-2 py-4 text-sm"
                  >
                    No employees in scope.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

/** PDF §4: leave applications with manager/admin approval. */
export function LeavePage() {
  const table = useServerTable();
  const [status, setStatus] = useState("");
  const [month, setMonth] = useState(currentMonth);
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
        {
          id: "lop",
          header: "Loss of pay",
          enableSorting: false,
          cell: ({ row }) =>
            row.original.lopDays ? (
              <span className="text-destructive font-medium">
                {row.original.lopDays} day
                {row.original.lopDays === 1 ? "" : "s"}
              </span>
            ) : (
              <span className="text-muted-foreground">—</span>
            ),
        },
        ["reason", "Reason"],
        ["status", "Status"],
      ),
      actionColumn,
    ],
    [actionColumn],
  );

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <label htmlFor="leave-month" className="text-sm font-medium">
            Leave month
          </label>
          <input
            id="leave-month"
            type="month"
            className={`${workflowSelectClass} ml-2 w-44`}
            value={month}
            onChange={(event) =>
              event.target.value && setMonth(event.target.value)
            }
          />
        </div>
      </div>
      <div className="mb-4">
        <LeaveBalanceTable month={month} />
      </div>
      <ListScreen
        title="Leave"
        description="One day, half day or multi-day leave. Holidays and weekly offs are excluded from the day count. Leave beyond the monthly credit is loss of pay."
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
