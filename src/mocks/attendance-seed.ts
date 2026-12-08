/**
 * Attendance prototype seed (TP One Attendance PDF). The employee roster is
 * a read-only projection of the demo staff plus three branch staff without
 * logins; Employee Management stays out of scope. Punches are simulated
 * biometric feed data, deterministic per employee and day.
 */
import { branches, demoUsers } from "@/mocks/seed";
import {
  countLeaveDays,
  dateKey,
  dayTotals,
  isWeeklyOff,
} from "@/services/attendance-engine";
import type {
  AttendanceDay,
  AttendanceEmployee,
  AttendancePunch,
  CompOffRequest,
  Holiday,
  LeaveRequest,
  PermissionRequest,
} from "@/types/attendance";

/** Stable pseudo-random number so mock and HTTP answers never drift. */
function hash(text: string): number {
  let value = 0;
  for (let index = 0; index < text.length; index += 1)
    value = (value * 31 + text.charCodeAt(index)) >>> 0;
  return value;
}

const branchFor = [
  "branch-klp",
  "branch-sby",
  "branch-klp",
  "branch-sby",
  "branch-klp",
  "branch-clt",
  "branch-klp",
];

/** Staff without a login: numbered after the demo users so IDs stay unique. */
const extraStaff = [
  { id: "emp-08", name: "Rijesh Nair", branchId: "branch-klp" },
  { id: "emp-09", name: "Fathima Rasheed", branchId: "branch-sby" },
  { id: "emp-10", name: "Praveen Das", branchId: "branch-clt" },
];

export const attendanceEmployees: AttendanceEmployee[] = [
  ...demoUsers.map((user, index) => ({
    id: user.id,
    code: `EMP${String(index + 1).padStart(4, "0")}`,
    name: user.name,
    biometricId: `BIO-${1001 + index}`,
    companyId: "company-tp",
    branchId: branchFor[index] ?? branches[0]!.id,
    active: true,
  })),
  ...extraStaff.map((person, index) => ({
    id: person.id,
    code: `EMP${String(demoUsers.length + index + 1).padStart(4, "0")}`,
    name: person.name,
    biometricId: `BIO-${1001 + demoUsers.length + index}`,
    companyId: "company-tp",
    branchId: person.branchId,
    active: true,
  })),
];

/** Public holidays only (PDF §7). Onam/Vishu dates are placeholders to confirm. */
const holidayDates: Array<[string, string]> = [
  ["2026-01-26", "Republic Day"],
  ["2026-04-14", "Vishu"],
  ["2026-05-01", "May Day"],
  ["2026-08-15", "Independence Day"],
  ["2026-08-26", "Thiruvonam (Onam)"],
  ["2026-10-02", "Gandhi Jayanti"],
  ["2026-11-01", "Kerala Piravi"],
  ["2026-12-25", "Christmas"],
  ["2027-01-26", "Republic Day"],
  ["2027-04-15", "Vishu"],
  ["2027-05-01", "May Day"],
  ["2027-08-15", "Independence Day"],
  ["2027-09-15", "Thiruvonam (Onam)"],
  ["2027-10-02", "Gandhi Jayanti"],
  ["2027-11-01", "Kerala Piravi"],
  ["2027-12-25", "Christmas"],
];

export const attendanceHolidays: Holiday[] = holidayDates.map(
  ([date, name]) => ({
    id: `hol-${date}`,
    year: Number(date.slice(0, 4)),
    date,
    name,
    type: "public",
    companyId: "company-tp",
    active: true,
  }),
);

const holidaySet = new Set(attendanceHolidays.map((holiday) => holiday.date));

const today = new Date();
const todayKey = dateKey(today);

function at(date: string, hour: number, minute: number): string {
  return `${date}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00`;
}

/** The next working day on or after `date`, skipping weekly offs/holidays. */
function workingDayOnOrAfter(date: Date): string {
  const cursor = new Date(date);
  let key = dateKey(cursor);
  while (isWeeklyOff(key) || holidaySet.has(key)) {
    cursor.setDate(cursor.getDate() + 1);
    key = dateKey(cursor);
  }
  return key;
}

function shiftDays(days: number): Date {
  const cursor = new Date(today);
  cursor.setDate(cursor.getDate() + days);
  return cursor;
}

export const attendanceDays: AttendanceDay[] = [];
export const attendancePunches: AttendancePunch[] = [];

function pushDay(
  employee: AttendanceEmployee,
  date: string,
  punchIn: string | null,
  punchOut: string | null,
  breakMinutes: number,
): AttendanceDay {
  const totals = dayTotals(punchIn, punchOut, breakMinutes, 0);
  const status = !punchIn ? "absent" : punchOut ? "punched-out" : "working";
  const day: AttendanceDay = {
    id: `att-${employee.id}-${date}`,
    employeeId: employee.id,
    employeeName: employee.name,
    companyId: employee.companyId,
    branchId: employee.branchId,
    date,
    punchIn,
    punchOut,
    breakMinutes,
    unpaidPermissionMinutes: 0,
    ...totals,
    status,
  };
  attendanceDays.push(day);
  for (const [suffix, time] of [
    ["in", punchIn],
    ["out", punchOut],
  ] as const) {
    if (time)
      attendancePunches.push({
        id: `punch-${employee.id}-${date}-${suffix}`,
        employeeId: employee.id,
        companyId: employee.companyId,
        branchId: employee.branchId,
        punchedAt: time,
        source: "biometric",
      });
  }
  return day;
}

// Past days of the current month (weekly offs and holidays excluded), then
// today for every employee so Live Track always has a current-day feed.
const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
for (const employee of attendanceEmployees) {
  for (
    let cursor = new Date(monthStart);
    dateKey(cursor) < todayKey;
    cursor.setDate(cursor.getDate() + 1)
  ) {
    const date = dateKey(cursor);
    if (isWeeklyOff(date) || holidaySet.has(date)) continue;
    const value = hash(`${employee.id}:${date}`);
    if (value % 13 === 0) {
      pushDay(employee, date, null, null, 0);
      continue;
    }
    const punchIn = at(date, 9, value % 40);
    const worked = 420 + (value % 150); // 7h .. 9h29m
    const out = new Date(new Date(punchIn).getTime() + worked * 60000);
    pushDay(employee, date, punchIn, out.toISOString(), value % 2 ? 30 : 0);
  }
  const value = hash(`${employee.id}:${todayKey}:live`);
  if (value % 4 === 3) {
    pushDay(employee, todayKey, null, null, 0);
  } else if (value % 4 === 2) {
    const punchIn = at(todayKey, 9, value % 30);
    const out = new Date(new Date(punchIn).getTime() + 540 * 60000);
    pushDay(employee, todayKey, punchIn, out.toISOString(), 30);
  } else {
    pushDay(employee, todayKey, at(todayKey, 9, value % 30), null, 0);
  }
}

const pastWorkingDay = workingDayOnOrAfter(shiftDays(-4));
const earlierWorkingDay = workingDayOnOrAfter(shiftDays(-7));
const upcomingWorkingDay = workingDayOnOrAfter(shiftDays(1));
const laterWorkingDay = workingDayOnOrAfter(shiftDays(3));

export const seededLeaves: LeaveRequest[] = [
  {
    id: "leave-1",
    employeeId: "user-03",
    employeeName: "Vineeth T",
    companyId: "company-tp",
    branchId: "branch-klp",
    leaveType: "casual",
    durationType: "one-day",
    leaveDate: upcomingWorkingDay,
    fromDate: null,
    toDate: null,
    days: 1,
    reason: "Family function at home",
    status: "pending",
    appliedAt: at(todayKey, 8, 45),
  },
  {
    id: "leave-2",
    employeeId: "user-05",
    employeeName: "Shahina M",
    companyId: "company-tp",
    branchId: "branch-klp",
    leaveType: "sick",
    durationType: "one-day",
    leaveDate: pastWorkingDay,
    fromDate: null,
    toDate: null,
    days: 1,
    reason: "Fever, doctor advised rest",
    attachmentName: "medical-certificate.pdf",
    status: "approved",
    appliedAt: at(pastWorkingDay, 8, 15),
    decidedBy: "user-02",
    decidedAt: at(pastWorkingDay, 9, 0),
  },
  {
    id: "leave-3",
    employeeId: "user-04",
    employeeName: "Anand P",
    companyId: "company-tp",
    branchId: "branch-sby",
    leaveType: "earned",
    durationType: "multi-day",
    leaveDate: null,
    fromDate: workingDayOnOrAfter(shiftDays(5)),
    toDate: dateKey(shiftDays(7)),
    days: countLeaveDays(
      workingDayOnOrAfter(shiftDays(5)),
      dateKey(shiftDays(7)),
      holidaySet,
    ),
    reason: "Trip to hometown",
    status: "rejected",
    appliedAt: at(todayKey, 9, 10),
    decidedBy: "user-02",
    decidedAt: at(todayKey, 10, 0),
  },
  {
    id: "leave-4",
    employeeId: "user-06",
    employeeName: "Binu George",
    companyId: "company-tp",
    branchId: "branch-clt",
    leaveType: "unpaid",
    durationType: "half-day",
    leaveDate: laterWorkingDay,
    fromDate: null,
    toDate: null,
    days: 0.5,
    reason: "Bank work in the morning",
    status: "pending",
    appliedAt: at(todayKey, 9, 30),
  },
];

export const seededPermissions: PermissionRequest[] = [
  {
    id: "perm-1",
    employeeId: "user-06",
    employeeName: "Binu George",
    companyId: "company-tp",
    branchId: "branch-clt",
    date: upcomingWorkingDay,
    fromTime: "14:00",
    toTime: "16:00",
    minutes: 120,
    unpaid: true,
    reason: "Pick up family from the railway station",
    status: "pending",
    appliedAt: at(todayKey, 9, 5),
  },
  {
    id: "perm-2",
    employeeId: "user-03",
    employeeName: "Vineeth T",
    companyId: "company-tp",
    branchId: "branch-klp",
    date: pastWorkingDay,
    fromTime: "15:00",
    toTime: "16:00",
    minutes: 60,
    unpaid: true,
    reason: "School meeting for my child",
    status: "approved",
    appliedAt: at(pastWorkingDay, 10, 0),
    decidedBy: "user-02",
    decidedAt: at(pastWorkingDay, 11, 0),
  },
];

export const seededCompOffs: CompOffRequest[] = [
  {
    id: "comp-1",
    employeeId: "user-04",
    employeeName: "Anand P",
    companyId: "company-tp",
    branchId: "branch-sby",
    date: laterWorkingDay,
    dayType: "full-day",
    reason: "Worked the stock count Sunday",
    status: "pending",
    appliedAt: at(todayKey, 9, 20),
  },
  {
    id: "comp-2",
    employeeId: "user-05",
    employeeName: "Shahina M",
    companyId: "company-tp",
    branchId: "branch-klp",
    date: earlierWorkingDay,
    dayType: "half-day",
    reason: "Covered the counter on the holiday",
    status: "approved",
    appliedAt: at(earlierWorkingDay, 9, 0),
    decidedBy: "user-01",
    decidedAt: at(earlierWorkingDay, 9, 30),
  },
];
