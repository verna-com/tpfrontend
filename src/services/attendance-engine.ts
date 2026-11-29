/**
 * Attendance calculations (TP One Attendance PDF §2.3, §3.3, §4.2, §7).
 * Pure functions shared by the mock server and the screens, so the live
 * running time and the stored daily totals follow the same rules.
 */
import type { AttendanceDay } from "@/types/attendance";

/** PDF §3.3: a day is complete at 8 effective hours. */
export const WORKDAY_MINUTES = 8 * 60;
/** Weekly off: Sunday. Not counted as leave (PDF §4.2). */
export const WEEKLY_OFF_WEEKDAY = 0;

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
