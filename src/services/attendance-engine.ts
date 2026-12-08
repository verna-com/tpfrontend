/**
 * Attendance calculations (TP One Attendance PDF §2.3, §3.3, §4.2, §7).
 * Pure functions shared by the mock server and the screens, so the live
 * running time and the stored daily totals follow the same rules.
 */
import type { AttendanceDay, LeaveRequest } from "@/types/attendance";

/** PDF §3.3: a day is complete at 8 effective hours. */
export const WORKDAY_MINUTES = 8 * 60;
/** Weekly off: Sunday. Not counted as leave (PDF §4.2). */
export const WEEKLY_OFF_WEEKDAY = 0;
/** Leave accrual: one leave is credited to every employee each month. */
export const LEAVE_CREDIT_PER_MONTH = 1;
/** Permission rules: 2 hours each, at most twice a month, 2 hours in all. */
export const PERMISSION_MAX_MINUTES = 120;
export const PERMISSION_MAX_PER_MONTH = 2;
/** The leave year runs April to March (Indian financial year). */
export const LEAVE_YEAR_START_MONTH = 4;

export function minutesBetween(startIso: string, endIso: string): number {
  return Math.max(
    0,
    Math.round(
      (new Date(endIso).getTime() - new Date(startIso).getTime()) / 60000,
    ),
  );
}

/**
 * Stored totals for one day. While the employee is still working (no
 * punch-out) the totals stay null; Live Track uses {@link liveTotalMinutes}.
 */
export function dayTotals(
  punchIn: string | null,
  punchOut: string | null,
  breakMinutes: number,
  unpaidPermissionMinutes: number,
): {
  totalMinutes: number | null;
  effectiveMinutes: number | null;
  completed8h: boolean;
} {
  if (!punchIn || !punchOut)
    return { totalMinutes: null, effectiveMinutes: null, completed8h: false };
  const totalMinutes = minutesBetween(punchIn, punchOut);
  const effectiveMinutes = Math.max(
    0,
    totalMinutes - breakMinutes - unpaidPermissionMinutes,
  );
  return {
    totalMinutes,
    effectiveMinutes,
    completed8h: effectiveMinutes >= WORKDAY_MINUTES,
  };
}

/** PDF §2.3: running total while punch-out is not yet available. */
export function liveTotalMinutes(punchIn: string, now: Date): number {
  return minutesBetween(punchIn, now.toISOString());
}

/** yyyy-mm-dd in local time, the format every attendance date uses. */
export function dateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function monthKey(date: string): string {
  return date.slice(0, 7);
}

export function isWeeklyOff(date: string): boolean {
  return new Date(`${date}T00:00:00`).getDay() === WEEKLY_OFF_WEEKDAY;
}

/** Every date from `from` to `to` inclusive, as yyyy-mm-dd keys. */
export function dateRange(from: string, to: string): string[] {
  const dates: string[] = [];
  const cursor = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  while (cursor <= end) {
    dates.push(dateKey(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

/**
 * PDF §4.2: leave days counted between dates, excluding public holidays and
 * weekly offs. Half days are counted by the caller as 0.5.
 */
export function countLeaveDays(
  from: string,
  to: string,
  holidayDates: ReadonlySet<string>,
): number {
  return dateRange(from, to).filter(
    (date) => !isWeeklyOff(date) && !holidayDates.has(date),
  ).length;
}

/** Working days in a month: all days minus weekly offs and holidays. */
export function workingDaysInMonth(
  month: string,
  holidayDates: ReadonlySet<string>,
): number {
  const [year, mon] = month.split("-").map(Number);
  const last = new Date(year!, mon!, 0).getDate();
  let count = 0;
  for (let day = 1; day <= last; day += 1) {
    const date = `${month}-${String(day).padStart(2, "0")}`;
    if (!isWeeklyOff(date) && !holidayDates.has(date)) count += 1;
  }
  return count;
}

/** "Monday", used by the daily attendance chart. */
export function weekdayName(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    weekday: "long",
  });
}

/** "2026-12" → the leave year it belongs to: April to March. */
export function leaveYear(month: string): { start: string; end: string } {
  const [year, mon] = month.split("-").map(Number);
  const startYear = mon! >= LEAVE_YEAR_START_MONTH ? year! : year! - 1;
  return {
    start: `${startYear}-${String(LEAVE_YEAR_START_MONTH).padStart(2, "0")}`,
    end: `${startYear + 1}-03`,
  };
}

/** Whole months from the leave year start to `month`, inclusive. */
export function creditedMonths(start: string, month: string): number {
  const [startYear, startMonth] = start.split("-").map(Number);
  const [year, mon] = month.split("-").map(Number);
  return Math.max(0, (year! - startYear!) * 12 + (mon! - startMonth!) + 1);
}

/** Dates a leave request covers; holidays and weekly offs are excluded. */
export function leaveRequestDates(
  request: Pick<
    LeaveRequest,
    "durationType" | "leaveDate" | "fromDate" | "toDate"
  >,
  holidayDates: ReadonlySet<string>,
): string[] {
  if (request.durationType === "multi-day")
    return request.fromDate && request.toDate
      ? dateRange(request.fromDate, request.toDate).filter(
          (date) => !isWeeklyOff(date) && !holidayDates.has(date),
        )
      : [];
  return request.leaveDate ? [request.leaveDate] : [];
}

/** One row of the leave balance table on the Leave screen. */
export interface LeaveLedgerRow {
  employeeId: string;
  employeeName: string;
  month: string;
  /** Leave credited for this month alone. */
  monthlyCredit: number;
  /** Every leave credited from the leave year start to this month. */
  creditedToDate: number;
  /** Approved leave days taken up to this month, loss of pay included. */
  taken: number;
  /** Credit less what was taken; never negative. */
  balance: number;
  /** Days taken beyond the credit; posted as loss of pay. */
  lopDays: number;
}

/**
 * Leave balance for one employee in one month. One leave is credited every
 * month of the leave year; approved leave reduces the balance and anything
 * beyond the credit is loss of pay.
 */
export function leaveLedger(
  employee: { id: string; name: string },
  leaves: readonly LeaveRequest[],
  month: string,
  holidayDates: ReadonlySet<string>,
): LeaveLedgerRow {
  const year = leaveYear(month);
  let taken = 0;
  for (const leave of leaves) {
    if (leave.employeeId !== employee.id || leave.status !== "approved")
      continue;
    const fraction = leave.durationType === "half-day" ? 0.5 : 1;
    for (const date of leaveRequestDates(leave, holidayDates)) {
      const dateMonth = monthKey(date);
      if (dateMonth < year.start || dateMonth > month) continue;
      taken += fraction;
    }
  }
  const creditedToDate =
    creditedMonths(year.start, month) * LEAVE_CREDIT_PER_MONTH;
  return {
    employeeId: employee.id,
    employeeName: employee.name,
    month,
    monthlyCredit: LEAVE_CREDIT_PER_MONTH,
    creditedToDate,
    taken,
    balance: Math.max(0, creditedToDate - taken),
    lopDays: Math.max(0, taken - creditedToDate),
  };
}

/** "8h 10m"; an em dash for null (still working). */
export function formatMinutes(minutes: number | null): string {
  if (minutes === null) return "—";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours ? `${hours}h ${String(rest).padStart(2, "0")}m` : `${rest}m`;
}

/** PDF §3.1: employee-wise monthly summary row. */
export interface MonthlySummary {
  employeeId: string;
  employeeName: string;
  month: string;
  workingDays: number;
  daysWorked: number;
  totalMinutes: number;
  effectiveMinutes: number;
  completedDays: number;
  shortDays: number;
}

export function summarizeMonth(
  employee: { id: string; name: string },
  days: AttendanceDay[],
  month: string,
  holidayDates: ReadonlySet<string>,
): MonthlySummary {
  const mine = days.filter(
    (day) => day.employeeId === employee.id && monthKey(day.date) === month,
  );
  const worked = mine.filter((day) => day.punchIn);
  return {
    employeeId: employee.id,
    employeeName: employee.name,
    month,
    workingDays: workingDaysInMonth(month, holidayDates),
    daysWorked: worked.length,
    totalMinutes: worked.reduce((sum, day) => sum + (day.totalMinutes ?? 0), 0),
    effectiveMinutes: worked.reduce(
      (sum, day) => sum + (day.effectiveMinutes ?? 0),
      0,
    ),
    completedDays: mine.filter((day) => day.completed8h).length,
    shortDays: mine.filter((day) => day.punchOut && !day.completed8h).length,
  };
}
