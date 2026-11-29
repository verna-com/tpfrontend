"use client";
import { useMemo } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/primitives";
import { workflowSelectClass } from "@/components/shared/workflow-form";
import { useAttendanceEmployees } from "@/hooks/use-attendance";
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

/** PDF §3.3: green at 8 effective hours, red below once punched out. */
export function dayRowClass(day: AttendanceDay): string {
  if (day.completed8h) return "bg-success-soft/50";
  if (day.status === "punched-out") return "bg-danger-soft/50";
  return "";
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
