"use client";
import { useMemo } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/primitives";
import { workflowSelectClass } from "@/components/shared/workflow-form";
import { useAttendanceEmployees } from "@/hooks/use-attendance";
import {
  isWeeklyOff,
  weekdayName,
  WORKDAY_MINUTES,
} from "@/services/attendance-engine";
import { exportReportToExcel, exportReportToPdf } from "@/lib/export-utils";
import { formatDate } from "@/lib/formatters";
import type { AttendanceDay, AttendanceEmployee } from "@/types/attendance";

/** Employee roster lookup for codes and biometric IDs on every screen. */
export function useEmployeeMap() {
  const employees = useAttendanceEmployees({ pageSize: 200 });
  return useMemo(
    () =>
      new Map<string, AttendanceEmployee>(
        (employees.data?.rows ?? []).map((employee) => [employee.id, employee]),
      ),
    [employees.data],
  );
}

export function EmployeeSelect({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (employeeId: string) => void;
}) {
  const employees = useAttendanceEmployees({ pageSize: 200 });
  return (
    <select
      id={id}
      className={workflowSelectClass}
      value={value}
      required
      onChange={(event) => onChange(event.target.value)}
    >
      <option value="">Select an employee</option>
      {(employees.data?.rows ?? [])
        .filter((employee) => employee.active)
        .map((employee) => (
          <option key={employee.id} value={employee.id}>
            {employee.code} · {employee.name}
          </option>
        ))}
    </select>
  );
}

/** Punch timestamps as clock times; a dash while not yet punched. */
export const timeOf = (iso: string | null) =>
  iso ? formatDate(iso, "h:mm a") : "—";

/**
 * Row colours for the daily chart: yellow for Saturday/Sunday, red below the
 * 8 mandatory hours (and for an absent day), blue for a half day, green at 8
 * effective hours or more.
 */
export function dayRowClass(day: AttendanceDay): string {
  if (
    day.status === "week-off" ||
    isWeeklyOff(day.date) ||
    weekdayName(day.date) === "Saturday"
  )
    return "bg-warning-soft/50";
  if (day.leaveDayFraction === 0.5) return "bg-info/10";
  if (day.effectiveMinutes !== null && day.effectiveMinutes < WORKDAY_MINUTES)
    return "bg-danger-soft/50";
  if (day.completed8h) return "bg-success-soft/50";
  if (!day.punchIn) return "bg-danger-soft/50";
  return "";
}

/** The four row colours, explained under the daily chart. */
export function DayColourLegend() {
  const items = [
    { label: "8 hours or more", className: "bg-success-soft" },
    { label: "Under 8 hours", className: "bg-danger-soft" },
    { label: "Half day", className: "bg-info/20" },
    { label: "Saturday / Sunday", className: "bg-warning-soft" },
  ];
  return (
    <div className="text-muted-foreground flex flex-wrap items-center gap-4 text-xs">
      {items.map((item) => (
        <span key={item.label} className="flex items-center gap-1.5">
          <span className={`size-3 rounded-sm ${item.className}`} />
          {item.label}
        </span>
      ))}
    </div>
  );
}

export interface ExportColumn {
  key: string;
  label: string;
}

/** The PDF's per-screen reports: printable PDF and Excel downloads. */
export function ExportButtons({
  title,
  columns,
  rows,
}: {
  title: string;
  columns: ExportColumn[];
  rows: Record<string, unknown>[];
}) {
  const filename = title.toLowerCase().replace(/\s+/g, "-");
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() =>
          void exportReportToPdf(title, columns, rows)
            .then(() => toast.success(`${title} PDF downloaded`))
            .catch(() => toast.error("The PDF could not be generated"))
        }
      >
        PDF
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() =>
          void exportReportToExcel(filename, columns, rows)
            .then(() => toast.success(`${title} Excel downloaded`))
            .catch(() => toast.error("The Excel file could not be generated"))
        }
      >
        Excel
      </Button>
    </>
  );
}
