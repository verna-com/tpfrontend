/**
 * Attendance mock server (TP One Attendance PDF). One attendance record per
 * employee per day; punches are append-only device data; leave, permission
 * and comp-off effects apply only after approval. Holidays and weekly offs
 * are never counted as leave.
 */
import {
  attendanceDays,
  attendanceEmployees,
  attendanceHolidays,
  attendancePunches,
  seededCompOffs,
  seededLeaves,
  seededPermissions,
} from "@/mocks/attendance-seed";
import { hasPermission } from "@/lib/permissions";
import {
  countLeaveDays,
  dateKey,
  dayTotals,
  leaveLedger,
  leaveRequestDates,
  minutesBetween,
  monthKey,
  PERMISSION_MAX_MINUTES,
  PERMISSION_MAX_PER_MONTH,
} from "@/services/attendance-engine";
import { resolveDemoIdentity } from "@/services/demo-session";
import { mockDelay } from "@/services/mock-latency";
import {
  pageOf,
  rowInScope,
  scopedPage,
  type MockListParams,
} from "@/services/mock-list";
import { useAppStore } from "@/store/use-app-store";
import type { Permission, User } from "@/types/domain";
import type {
  AttendanceDecisionRequest,
  AttendanceDay,
  AttendanceEmployee,
  CompOffApplyRequest,
  CompOffRequest,
  Holiday,
  LeaveApplyRequest,
  LeaveRequest,
  PermissionApplyRequest,
  PermissionRequest,
  PunchRequest,
} from "@/types/attendance";

const wait = () => mockDelay(160, 160);
const clone = <T>(value: T): T => structuredClone(value);

const store = {
  employees: clone(attendanceEmployees),
  days: clone(attendanceDays),
  punches: clone(attendancePunches),
  leaves: clone(seededLeaves),
  permissions: clone(seededPermissions),
  compOffs: clone(seededCompOffs),
  holidays: clone(attendanceHolidays),
};

function actor(): User {
  const user = resolveDemoIdentity(useAppStore.getState()).user;
  if (!user) throw new Error("Sign in to use attendance");
  return user;
}

function requirePermission(user: User, permission: Permission, action: string) {
  if (!hasPermission(user, permission))
    throw new Error(`You do not have permission to ${action}`);
}

/** Applicants act for themselves; managers may act for any employee. */
function requireSelfOrManager(user: User, employeeId: string, action: string) {
  if (employeeId !== user.id && !hasPermission(user, "attendance:manage"))
    throw new Error(`You do not have permission to ${action} for others`);
}

function employeeOrThrow(id: string): AttendanceEmployee {
  const employee = store.employees.find((item) => item.id === id);
  if (!employee) throw new Error("Employee not found");
  return employee;
}

function assertScope(row: object, params: MockListParams) {
  if (!rowInScope(row, params))
    throw new Error("Outside the permitted scope for this employee");
}

function activeHolidayDates(): Set<string> {
  return new Set(
    store.holidays
      .filter((holiday) => holiday.active)
      .map((holiday) => holiday.date),
  );
}

/** The one record per employee per day (PDF §8); created absent on demand. */
function dayFor(employee: AttendanceEmployee, date: string): AttendanceDay {
  const existing = store.days.find(
    (day) => day.employeeId === employee.id && day.date === date,
  );
  if (existing) return existing;
  const day: AttendanceDay = {
    id: `att-${employee.id}-${date}`,
    employeeId: employee.id,
    employeeName: employee.name,
    companyId: employee.companyId,
    branchId: employee.branchId,
    date,
    punchIn: null,
    punchOut: null,
    breakMinutes: 0,
    unpaidPermissionMinutes: 0,
    totalMinutes: null,
    effectiveMinutes: null,
    completed8h: false,
    status: "absent",
  };
  store.days.push(day);
  return day;
}

function recompute(day: AttendanceDay) {
  Object.assign(
    day,
    dayTotals(
      day.punchIn,
      day.punchOut,
      day.breakMinutes,
      day.unpaidPermissionMinutes,
    ),
  );
}

function markLeaveDay(
  employee: AttendanceEmployee,
  date: string,
  kind: "leave" | "comp-off",
  fraction: number,
) {
  const day = dayFor(employee, date);
  day.status = "leave";
  day.leaveKind = kind;
  day.leaveDayFraction = fraction;
}

/** Working days a leave request covers; holidays/weekly offs excluded. */
function leaveDates(request: LeaveRequest): string[] {
  return leaveRequestDates(request, activeHolidayDates());
}

/** PDF §8: no second pending/approved request may cover the same day. */
function assertDaysFree(employeeId: string, dates: string[]) {
  const covered = new Set(dates);
  const clash =
    store.leaves.some(
      (leave) =>
        leave.employeeId === employeeId &&
        (leave.status === "pending" || leave.status === "approved") &&
        leaveDates(leave).some((date) => covered.has(date)),
    ) ||
    store.compOffs.some(
      (comp) =>
        comp.employeeId === employeeId &&
        (comp.status === "pending" || comp.status === "approved") &&
        covered.has(comp.date),
    );
  if (clash)
    throw new Error("A leave or comp-off request already covers this date");
}

function decideGuards(
  request: { employeeId: string; status: string },
  decision: AttendanceDecisionRequest["decision"],
  params: MockListParams,
  label: string,
): User {
  assertScope(request, params);
  if (request.status !== "pending")
    throw new Error(`Only pending ${label} requests can be decided`);
  const user = actor();
  if (decision === "cancelled") {
    if (
      request.employeeId !== user.id &&
      !hasPermission(user, "attendance:manage")
    )
      throw new Error("You do not have permission to cancel this request");
  } else {
    requirePermission(user, "attendance:approve", `approve ${label} requests`);
  }
  return user;
}

// Replay the approved seeded requests so the daily records already show
// their effects, exactly as if they had been approved through the API.
for (const leave of store.leaves) {
  if (leave.status !== "approved") continue;
  const employee = employeeOrThrow(leave.employeeId);
  for (const date of leaveDates(leave))
    markLeaveDay(
      employee,
      date,
      "leave",
      leave.durationType === "half-day" ? 0.5 : 1,
    );
}
for (const permission of store.permissions) {
  if (permission.status !== "approved" || !permission.unpaid) continue;
  const day = dayFor(employeeOrThrow(permission.employeeId), permission.date);
  day.unpaidPermissionMinutes += permission.minutes;
  recompute(day);
}
for (const comp of store.compOffs) {
  if (comp.status !== "approved") continue;
  markLeaveDay(
    employeeOrThrow(comp.employeeId),
    comp.date,
    "comp-off",
    comp.dayType === "half-day" ? 0.5 : 1,
  );
}

export const employeeService = {
  async list(params: MockListParams) {
    await wait();
    return scopedPage(store.employees, params);
  },
  async get(id: string, params: MockListParams = {}) {
    await wait();
    const row = store.employees.find((item) => item.id === id);
    return row && rowInScope(row, params) ? clone(row) : null;
  },
};

export const dayService = {
  async list(params: MockListParams) {
    await wait();
    const filters = params.filters ?? {};
    const employeeId = filters.employeeId ? String(filters.employeeId) : null;
    const date = filters.date ? String(filters.date) : null;
    const month = filters.month ? String(filters.month) : null;
    const rows = store.days.filter(
      (day) =>
        rowInScope(day, params) &&
        (!employeeId || day.employeeId === employeeId) &&
        (!date || day.date === date) &&
        (!month || day.date.startsWith(month)),
    );
    return pageOf(rows, params);
  },
  async get(id: string, params: MockListParams = {}) {
    await wait();
    const row = store.days.find((item) => item.id === id);
    return row && rowInScope(row, params) ? clone(row) : null;
  },
};

export const punchService = {
  async list(params: MockListParams) {
    await wait();
    return scopedPage(store.punches, params);
  },
  /** Simulated biometric feed: first punch in, next punch out (PDF §2). */
  async record(request: PunchRequest, params: MockListParams) {
    await wait();
    const user = actor();
    requirePermission(user, "attendance:manage", "record biometric punches");
    const employee = store.employees.find(
      (item) => item.biometricId === request.biometricId,
    );
    if (!employee) throw new Error("Employee not found for this biometric ID");
    assertScope(employee, params);
    const punchedAt = request.punchedAt ?? new Date().toISOString();
    const date = dateKey(new Date(punchedAt));
    const day = dayFor(employee, date);
    let suffix: "in" | "out";
    if (!day.punchIn) {
      day.punchIn = punchedAt;
      day.status = "working";
      suffix = "in";
    } else if (!day.punchOut) {
      if (punchedAt <= day.punchIn)
        throw new Error("Punch-out must be after punch-in");
      day.punchOut = punchedAt;
      recompute(day);
      day.status = "punched-out";
      suffix = "out";
    } else {
      throw new Error("Both punches are already recorded for this day");
    }
    store.punches.push({
      id: `punch-${employee.id}-${date}-${suffix}`,
      employeeId: employee.id,
      companyId: employee.companyId,
      branchId: employee.branchId,
      punchedAt,
      source: "biometric",
    });
    return clone(day);
  },
};

function requestList<T extends { id: string }>(rows: T[]) {
  return {
    async list(params: MockListParams) {
      await wait();
      return scopedPage(rows, params);
    },
    async get(id: string, params: MockListParams = {}) {
      await wait();
      const row = rows.find((item) => item.id === id);
      return row && rowInScope(row, params) ? clone(row) : null;
    },
  };
}

export const leaveService = {
  ...requestList(store.leaves),
  async apply(request: LeaveApplyRequest, params: MockListParams) {
    await wait();
    const user = actor();
    requirePermission(user, "attendance:apply", "apply for leave");
    requireSelfOrManager(user, request.employeeId, "apply for leave");
    const employee = employeeOrThrow(request.employeeId);
    assertScope(employee, params);
    if (!request.reason.trim()) throw new Error("A reason is required");
    const holidays = activeHolidayDates();
    let days: number;
    let leaveDate: string | null = null;
    let fromDate: string | null = null;
    let toDate: string | null = null;
    if (request.durationType === "multi-day") {
      if (!request.fromDate || !request.toDate)
        throw new Error("Select the from and to dates");
      if (request.toDate < request.fromDate)
        throw new Error("The to date must be on or after the from date");
      fromDate = request.fromDate;
      toDate = request.toDate;
      days = countLeaveDays(fromDate, toDate, holidays);
    } else {
      if (!request.leaveDate) throw new Error("Select the leave date");
      leaveDate = request.leaveDate;
      days =
        request.durationType === "half-day"
          ? 0.5 * countLeaveDays(leaveDate, leaveDate, holidays)
          : countLeaveDays(leaveDate, leaveDate, holidays);
    }
    if (days === 0)
      throw new Error("Leave falls entirely on holidays or weekly offs");
    // One leave is credited every month. Days above the balance are posted as
    // loss of pay instead of drawing the balance further down.
    const ledgerMonth = monthKey(
      request.durationType === "multi-day" ? fromDate! : leaveDate!,
    );
    const ledger = leaveLedger(
      { id: employee.id, name: employee.name },
      store.leaves,
      ledgerMonth,
      holidays,
    );
    const lopDays = Math.max(0, days - ledger.balance);
    const draft: LeaveRequest = {
      id: `leave-${store.leaves.length + 1}`,
      employeeId: employee.id,
      employeeName: employee.name,
      companyId: employee.companyId,
      branchId: employee.branchId,
      leaveType: request.leaveType,
      durationType: request.durationType,
      leaveDate,
      fromDate,
      toDate,
      days,
      ...(lopDays > 0 ? { lopDays } : {}),
      reason: request.reason.trim(),
      ...(request.attachmentName
        ? { attachmentName: request.attachmentName }
        : {}),
      status: "pending",
      appliedAt: new Date().toISOString(),
    };
    assertDaysFree(employee.id, leaveDates(draft));
    store.leaves.push(draft);
    return clone(draft);
  },
  async decide(
    id: string,
    request: AttendanceDecisionRequest,
    params: MockListParams,
  ) {
    await wait();
    const leave = store.leaves.find((item) => item.id === id);
    if (!leave) throw new Error("Leave request not found");
    const user = decideGuards(leave, request.decision, params, "leave");
    leave.status = request.decision;
    leave.decidedBy = user.id;
    leave.decidedAt = new Date().toISOString();
    if (request.decision === "approved") {
      const employee = employeeOrThrow(leave.employeeId);
      const fraction = leave.durationType === "half-day" ? 0.5 : 1;
      for (const date of leaveDates(leave))
        markLeaveDay(employee, date, "leave", fraction);
    }
    return clone(leave);
  },
};

export const permissionService = {
  ...requestList(store.permissions),
  async apply(request: PermissionApplyRequest, params: MockListParams) {
    await wait();
    const user = actor();
    requirePermission(user, "attendance:apply", "apply for permission");
    requireSelfOrManager(user, request.employeeId, "apply for permission");
    const employee = employeeOrThrow(request.employeeId);
    assertScope(employee, params);
    if (!request.date) throw new Error("Select the permission date");
    if (!request.reason.trim()) throw new Error("A reason is required");
    const minutes = minutesBetween(
      `${request.date}T${request.fromTime}:00`,
      `${request.date}T${request.toTime}:00`,
    );
    if (minutes <= 0)
      throw new Error("Permission end time must be after the start time");
    // PDF §5 limits: 2 hours per permission, twice a month, 2 hours in all.
    if (minutes > PERMISSION_MAX_MINUTES)
      throw new Error("A permission can be at most 2 hours");
    const permissionMonth = monthKey(request.date);
    const monthPermissions = store.permissions.filter(
      (item) =>
        item.employeeId === employee.id &&
        monthKey(item.date) === permissionMonth &&
        (item.status === "pending" || item.status === "approved"),
    );
    if (monthPermissions.length >= PERMISSION_MAX_PER_MONTH)
      throw new Error("Only two permissions are allowed in a month");
    const usedMinutes = monthPermissions.reduce(
      (sum, item) => sum + item.minutes,
      0,
    );
    if (usedMinutes + minutes > PERMISSION_MAX_MINUTES)
      throw new Error("Only two hours of permission are allowed in a month");
    const clash = store.permissions.some(
      (item) =>
        item.employeeId === employee.id &&
        item.date === request.date &&
        (item.status === "pending" || item.status === "approved"),
    );
    if (clash)
      throw new Error("A permission request already exists for this date");
    const draft: PermissionRequest = {
      id: `perm-${store.permissions.length + 1}`,
      employeeId: employee.id,
      employeeName: employee.name,
      companyId: employee.companyId,
      branchId: employee.branchId,
      date: request.date,
      fromTime: request.fromTime,
      toTime: request.toTime,
      minutes,
      unpaid: request.unpaid ?? true,
      reason: request.reason.trim(),
      status: "pending",
      appliedAt: new Date().toISOString(),
    };
    store.permissions.push(draft);
    return clone(draft);
  },
  async decide(
    id: string,
    request: AttendanceDecisionRequest,
    params: MockListParams,
  ) {
    await wait();
    const permission = store.permissions.find((item) => item.id === id);
    if (!permission) throw new Error("Permission request not found");
    const user = decideGuards(
      permission,
      request.decision,
      params,
      "permission",
    );
    if (request.decision === "cancelled")
      throw new Error("Permission requests cannot be cancelled");
    permission.status = request.decision;
    permission.decidedBy = user.id;
    permission.decidedAt = new Date().toISOString();
    // PDF §5: approved unpaid time is deducted from effective time.
    if (request.decision === "approved" && permission.unpaid) {
      const day = dayFor(
        employeeOrThrow(permission.employeeId),
        permission.date,
      );
      day.unpaidPermissionMinutes += permission.minutes;
      recompute(day);
    }
    return clone(permission);
  },
};

export const compOffService = {
  ...requestList(store.compOffs),
  async apply(request: CompOffApplyRequest, params: MockListParams) {
    await wait();
    const user = actor();
    requirePermission(user, "attendance:apply", "apply for comp-off");
    requireSelfOrManager(user, request.employeeId, "apply for comp-off");
    const employee = employeeOrThrow(request.employeeId);
    assertScope(employee, params);
    if (!request.date) throw new Error("Select the comp-off date");
    if (!request.reason.trim()) throw new Error("A reason is required");
    assertDaysFree(employee.id, [request.date]);
    const draft: CompOffRequest = {
      id: `comp-${store.compOffs.length + 1}`,
      employeeId: employee.id,
      employeeName: employee.name,
      companyId: employee.companyId,
      branchId: employee.branchId,
      date: request.date,
      dayType: request.dayType,
      reason: request.reason.trim(),
      status: "pending",
      appliedAt: new Date().toISOString(),
    };
    store.compOffs.push(draft);
    return clone(draft);
  },
  async decide(
    id: string,
    request: AttendanceDecisionRequest,
    params: MockListParams,
  ) {
    await wait();
    const comp = store.compOffs.find((item) => item.id === id);
    if (!comp) throw new Error("Comp-off request not found");
    const user = decideGuards(comp, request.decision, params, "comp-off");
    if (request.decision === "cancelled")
      throw new Error("Comp-off requests cannot be cancelled");
    comp.status = request.decision;
    comp.decidedBy = user.id;
    comp.decidedAt = new Date().toISOString();
    if (request.decision === "approved")
      markLeaveDay(
        employeeOrThrow(comp.employeeId),
        comp.date,
        "comp-off",
        comp.dayType === "half-day" ? 0.5 : 1,
      );
    return clone(comp);
  },
};

export const holidayService = {
  async list(params: MockListParams) {
    await wait();
    const year = params.filters?.year ? String(params.filters.year) : null;
    const rows = store.holidays.filter(
      (holiday) =>
        rowInScope(holiday, params) && (!year || String(holiday.year) === year),
    );
    return pageOf(rows, params);
  },
  async get(id: string, params: MockListParams = {}) {
    await wait();
    const row = store.holidays.find((item) => item.id === id);
    return row && rowInScope(row, params) ? clone(row) : null;
  },
  async create(data: Omit<Holiday, "id">, params: MockListParams) {
    await wait();
    requirePermission(actor(), "attendance:manage", "manage holidays");
    if (!data.date) throw new Error("Select the holiday date");
    if (!data.name.trim()) throw new Error("A holiday name is required");
    if (store.holidays.some((item) => item.date === data.date))
      throw new Error("A holiday already exists on this date");
    const row: Holiday = {
      ...data,
      id: `hol-${data.date}`,
      year: Number(data.date.slice(0, 4)),
      name: data.name.trim(),
      type: "public",
    };
    assertScope(row, params);
    store.holidays.push(row);
    return clone(row);
  },
  async update(id: string, patch: Partial<Holiday>, params: MockListParams) {
    await wait();
    requirePermission(actor(), "attendance:manage", "manage holidays");
    const index = store.holidays.findIndex((item) => item.id === id);
    if (index === -1) throw new Error("Holiday not found");
    assertScope(store.holidays[index]!, params);
    if (
      patch.date &&
      store.holidays.some((item) => item.date === patch.date && item.id !== id)
    )
      throw new Error("A holiday already exists on this date");
    const row = { ...store.holidays[index]!, ...patch, id };
    row.year = Number(row.date.slice(0, 4));
    store.holidays[index] = row;
    return clone(row);
  },
  async delete(id: string, params: MockListParams) {
    await wait();
    requirePermission(actor(), "attendance:manage", "manage holidays");
    const index = store.holidays.findIndex((item) => item.id === id);
    if (index === -1) throw new Error("Holiday not found");
    assertScope(store.holidays[index]!, params);
    store.holidays.splice(index, 1);
  },
};
