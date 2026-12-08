/**
 * Attendance Management module (TP One Attendance PDF, 29 Nov 2026).
 * Six sub-divisions only: Live Track, Attendance Details, Leave, Permission,
 * Comp-off and Holiday. Employee Management and Payroll are out of scope, so
 * the employee roster is a read-only projection of the seeded staff with
 * their biometric IDs.
 */

/** PDF §2: employee mapped from the biometric device ID. */
export interface AttendanceEmployee {
  id: string;
  /** Employee identifier shown on every screen, e.g. EMP0001. */
  code: string;
  name: string;
  /** ID stored in the biometric device; punches arrive keyed by it. */
  biometricId: string;
  companyId: string;
  branchId: string;
  active: boolean;
}

/** One biometric punch from the device feed; never editable by employees. */
export interface AttendancePunch {
  id: string;
  employeeId: string;
  companyId: string;
  branchId: string;
  /** ISO timestamp recorded by the device/server. */
  punchedAt: string;
  source: "biometric";
}

export type AttendanceDayStatus =
  | "working"
  | "punched-out"
  | "absent"
  | "leave"
  /** Weekly off (Sunday): shown in the month chart without punches. */
  | "week-off";

/**
 * PDF §3.2: one attendance record per employee per day. While the employee
 * is still working, totals stay null in the data and the Live Track screen
 * computes running hours from the current time (PDF §2.3).
 */
export interface AttendanceDay {
  id: string;
  employeeId: string;
  employeeName: string;
  companyId: string;
  branchId: string;
  /** yyyy-mm-dd. */
  date: string;
  /** First biometric punch of the day, ISO. */
  punchIn: string | null;
  /** Last biometric punch of the day, ISO; null while still working. */
  punchOut: string | null;
  breakMinutes: number;
  /** Approved unpaid permission time deducted from effective time (PDF §5). */
  unpaidPermissionMinutes: number;
  /** Punch-out minus punch-in; null until the employee punches out. */
  totalMinutes: number | null;
  /** Total minus break and unpaid permission time; null while working. */
  effectiveMinutes: number | null;
  /** PDF §3.3: effective time >= 8 hours. */
  completed8h: boolean;
  status: AttendanceDayStatus;
  /** Set when an approved leave or comp-off covers this day. */
  leaveKind?: "leave" | "comp-off";
  /** 1 for a full day, 0.5 for a half day. */
  leaveDayFraction?: number;
}

export type LeaveType = "casual" | "sick" | "earned" | "unpaid" | "comp-off";
export type LeaveDurationType = "one-day" | "half-day" | "multi-day";
export type LeaveStatus = "pending" | "approved" | "rejected" | "cancelled";

/** PDF §4: leave application. */
export interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  companyId: string;
  branchId: string;
  leaveType: LeaveType;
  durationType: LeaveDurationType;
  /** Required for one-day and half-day. */
  leaveDate: string | null;
  /** Required for more-than-one-day. */
  fromDate: string | null;
  toDate: string | null;
  /** Working days counted, excluding holidays and weekly offs. */
  days: number;
  /**
   * Days beyond the monthly leave credit. They are posted as loss of pay on
   * the leave page instead of reducing the balance.
   */
  lopDays?: number;
  reason: string;
  /** Supporting document file name; optional. */
  attachmentName?: string;
  status: LeaveStatus;
  appliedAt: string;
  decidedBy?: string | null;
  decidedAt?: string | null;
}

/** PDF §5: short-time permission during working hours. */
export interface PermissionRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  companyId: string;
  branchId: string;
  date: string;
  /** HH:mm, e.g. 14:00. */
  fromTime: string;
  toTime: string;
  /** Derived: to time minus from time, in minutes. */
  minutes: number;
  /** Unpaid permission time is deducted from effective time when approved. */
  unpaid: boolean;
  reason: string;
  status: "pending" | "approved" | "rejected";
  appliedAt: string;
  decidedBy?: string | null;
  decidedAt?: string | null;
}

/** PDF §6: compensatory off, separate from normal leave. */
export interface CompOffRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  companyId: string;
  branchId: string;
  date: string;
  dayType: "full-day" | "half-day";
  reason: string;
  status: "pending" | "approved" | "rejected";
  appliedAt: string;
  decidedBy?: string | null;
  decidedAt?: string | null;
}

/** PDF §7: public holidays only, entered by the organization for the year. */
export interface Holiday {
  id: string;
  year: number;
  /** yyyy-mm-dd. */
  date: string;
  name: string;
  type: "public";
  companyId: string;
  active: boolean;
}

/* ---------- action request bodies ---------- */

export interface PunchRequest {
  biometricId: string;
  /** Device timestamp; defaults to the server clock. */
  punchedAt?: string;
}

export interface LeaveApplyRequest {
  employeeId: string;
  leaveType: LeaveType;
  durationType: LeaveDurationType;
  leaveDate?: string;
  fromDate?: string;
  toDate?: string;
  reason: string;
  attachmentName?: string;
}

export interface PermissionApplyRequest {
  employeeId: string;
  date: string;
  fromTime: string;
  toTime: string;
  unpaid?: boolean;
  reason: string;
}

export interface CompOffApplyRequest {
  employeeId: string;
  date: string;
  dayType: "full-day" | "half-day";
  reason: string;
}

/** Approve / reject by a manager or admin; cancel by the applicant. */
export interface AttendanceDecisionRequest {
  decision: "approved" | "rejected" | "cancelled";
  note?: string;
}
