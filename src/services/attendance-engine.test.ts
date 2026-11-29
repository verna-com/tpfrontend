// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  WORKDAY_MINUTES,
  countLeaveDays,
  dateRange,
  dayTotals,
  formatMinutes,
  isWeeklyOff,
  liveTotalMinutes,
  minutesBetween,
  summarizeMonth,
  workingDaysInMonth,
} from "@/services/attendance-engine";
import type { AttendanceDay } from "@/types/attendance";

const day = (patch: Partial<AttendanceDay>): AttendanceDay => ({
  id: `att-${patch.employeeId ?? "emp"}-${patch.date ?? "2026-11-02"}`,
  employeeId: "emp-1",
  employeeName: "Demo",
  companyId: "company-tp",
  branchId: "branch-klp",
  date: "2026-11-02",
  punchIn: null,
  punchOut: null,
  breakMinutes: 0,
  unpaidPermissionMinutes: 0,
  totalMinutes: null,
  effectiveMinutes: null,
  completed8h: false,
  status: "absent",
  ...patch,
});

describe("total and effective time (PDF §2.3, §3.2)", () => {
  it("computes punch-out minus punch-in", () => {
    const totals = dayTotals(
      "2026-11-02T09:30:00",
      "2026-11-02T18:30:00",
      0,
      0,
    );
    expect(totals.totalMinutes).toBe(540);
    expect(totals.effectiveMinutes).toBe(540);
  });

  it("deducts break and unpaid permission time from effective time", () => {
    const totals = dayTotals(
      "2026-11-02T09:00:00",
      "2026-11-02T18:00:00",
      30,
      120,
    );
    expect(totals.totalMinutes).toBe(540);
    expect(totals.effectiveMinutes).toBe(390);
    expect(totals.completed8h).toBe(false);
  });

  it("keeps totals null while the employee is still working", () => {
    const totals = dayTotals("2026-11-02T09:30:00", null, 0, 0);
    expect(totals.totalMinutes).toBeNull();
    expect(totals.effectiveMinutes).toBeNull();
    expect(totals.completed8h).toBe(false);
  });

  it("runs the live clock from punch-in to now (PDF example: 09:30 → 13:30 = 4h)", () => {
    expect(
      liveTotalMinutes("2026-11-02T09:30:00", new Date("2026-11-02T13:30:00")),
    ).toBe(240);
  });

  it("never returns negative minutes", () => {
    expect(minutesBetween("2026-11-02T18:00:00", "2026-11-02T09:00:00")).toBe(
      0,
    );
  });
});

describe("8-hour colour rule (PDF §3.3)", () => {
  it("marks 8h 10m effective as completed (green)", () => {
    const totals = dayTotals(
      "2026-11-02T09:00:00",
      "2026-11-02T17:40:00",
      30,
      0,
    );
    expect(totals.effectiveMinutes).toBe(WORKDAY_MINUTES + 10);
    expect(totals.completed8h).toBe(true);
  });

  it("marks 6h 30m effective as not completed (red)", () => {
    const totals = dayTotals(
      "2026-11-02T09:00:00",
      "2026-11-02T15:30:00",
      0,
      0,
    );
    expect(totals.completed8h).toBe(false);
  });

  it("counts exactly 8 hours as completed", () => {
    expect(
      dayTotals("2026-11-02T09:00:00", "2026-11-02T17:00:00", 0, 0).completed8h,
    ).toBe(true);
  });
});

describe("leave day counting (PDF §4.2, §7)", () => {
  it("excludes weekly offs (Sunday) and public holidays", () => {
    // 2026-11-02 (Mon) .. 2026-11-08 (Sun): 6 working days minus one holiday.
    const holidays = new Set(["2026-11-04"]);
    expect(countLeaveDays("2026-11-02", "2026-11-08", holidays)).toBe(5);
  });

  it("counts a single working day as 1", () => {
    expect(countLeaveDays("2026-11-02", "2026-11-02", new Set())).toBe(1);
  });

  it("counts a holiday or weekly off as 0 leave days", () => {
    expect(countLeaveDays("2026-11-01", "2026-11-01", new Set())).toBe(0); // Sunday
    expect(
      countLeaveDays("2026-11-04", "2026-11-04", new Set(["2026-11-04"])),
    ).toBe(0);
  });

  it("knows Sundays are weekly offs", () => {
    expect(isWeeklyOff("2026-11-01")).toBe(true);
    expect(isWeeklyOff("2026-11-02")).toBe(false);
  });

  it("computes working days in a month minus holidays", () => {
    // November 2026 has 30 days and 5 Sundays.
    expect(workingDaysInMonth("2026-11", new Set())).toBe(25);
    expect(workingDaysInMonth("2026-11", new Set(["2026-11-04"]))).toBe(24);
  });

  it("lists inclusive date ranges", () => {
    expect(dateRange("2026-11-02", "2026-11-04")).toEqual([
      "2026-11-02",
      "2026-11-03",
      "2026-11-04",
    ]);
  });
});

describe("monthly summary (PDF §3.1)", () => {
  it("sums totals and counts completed and short days per employee", () => {
    const days = [
      day({
        date: "2026-11-02",
        punchIn: "2026-11-02T09:00:00",
        punchOut: "2026-11-02T18:00:00",
        totalMinutes: 540,
        effectiveMinutes: 540,
        completed8h: true,
        status: "punched-out",
      }),
      day({
        date: "2026-11-03",
        punchIn: "2026-11-03T09:00:00",
        punchOut: "2026-11-03T15:30:00",
        totalMinutes: 390,
        effectiveMinutes: 390,
        completed8h: false,
        status: "punched-out",
      }),
      day({ date: "2026-11-04", status: "leave", leaveKind: "leave" }),
      day({ employeeId: "emp-2", date: "2026-11-02" }),
    ];
    const summary = summarizeMonth(
      { id: "emp-1", name: "Demo" },
      days,
      "2026-11",
      new Set(),
    );
    expect(summary.daysWorked).toBe(2);
    expect(summary.totalMinutes).toBe(930);
    expect(summary.effectiveMinutes).toBe(930);
    expect(summary.completedDays).toBe(1);
    expect(summary.shortDays).toBe(1);
    expect(summary.workingDays).toBe(25);
  });
});

describe("formatting", () => {
  it("formats minutes as hours and minutes", () => {
    expect(formatMinutes(490)).toBe("8h 10m");
    expect(formatMinutes(45)).toBe("45m");
    expect(formatMinutes(null)).toBe("—");
  });
});
