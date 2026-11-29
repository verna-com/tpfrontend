"use client";
import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import { Button } from "@/components/ui/primitives";
import { columns } from "@/components/shared/columns";
import { ListScreen, useServerTable } from "@/components/shared/module-screen";
import { StatusPill } from "@/components/shared/status-pill";
import { workflowSelectClass } from "@/components/shared/workflow-form";
import { ExportButtons } from "@/features/attendance/attendance-shared";
import { HolidayFormDialog } from "@/features/attendance/attendance-workflows";
import { useDeleteHoliday, useHolidays } from "@/hooks/use-attendance";
import type { Holiday } from "@/types/attendance";

const thisYear = String(new Date().getFullYear());

/** PDF §7: the public holiday calendar for the year, active or inactive. */
export function HolidayPage() {
  const table = useServerTable();
  const [year, setYear] = useState(thisYear);
  const query = useHolidays({
    ...table.options,
    sort: table.options.sort ?? { id: "date", desc: false },
    ...(year ? { filters: { year } } : {}),
  });
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Holiday | undefined>(undefined);
  const remove = useDeleteHoliday(() => toast.success("Holiday removed"));

  const holidayColumns = useMemo<ColumnDef<Holiday>[]>(
    () => [
      ...columns<Holiday>(
        ["date", "Date"],
        ["name", "Holiday"],
        ["year", "Year"],
        {
          id: "active",
          header: "Status",
          enableSorting: false,
          cell: ({ row }) => (
            <StatusPill value={row.original.active ? "active" : "inactive"} />
          ),
        },
        {
          id: "actions",
          header: "Manage",
          enableSorting: false,
          meta: { permission: "attendance:manage" },
          cell: ({ row }) => (
            <div className="flex flex-wrap gap-1.5">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setEditing(row.original);
                  setFormOpen(true);
                }}
              >
                Edit
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={remove.isPending}
                onClick={() => {
                  if (
                    window.confirm(
                      `Remove ${row.original.name} on ${row.original.date}?`,
                    )
                  )
                    remove.mutate(row.original.id);
                }}
              >
                Delete
              </Button>
            </div>
          ),
        },
      ),
    ],
    [remove],
  );

  return (
    <>
      <ListScreen
        title="Holidays"
        description="Public holidays for the year. Only active holidays are excluded from leave counting and working-day totals."
        query={query}
        table={table}
        columns={holidayColumns}
        action={{
          label: "Add holiday",
          permission: "attendance:manage",
          onClick: () => {
            setEditing(undefined);
            setFormOpen(true);
          },
        }}
        actions={
          <ExportButtons
            title="Holiday report"
            columns={[
              { key: "date", label: "Date" },
              { key: "name", label: "Holiday" },
              { key: "year", label: "Year" },
              { key: "status", label: "Status" },
            ]}
            rows={(query.data?.rows ?? []).map((holiday) => ({
              date: holiday.date,
              name: holiday.name,
              year: holiday.year,
              status: holiday.active ? "active" : "inactive",
            }))}
          />
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="holiday-year" className="text-sm font-medium">
            Year
          </label>
          <select
            id="holiday-year"
            className={`${workflowSelectClass} w-32`}
            value={year}
            onChange={(event) => setYear(event.target.value)}
          >
            <option value="">All years</option>
            <option value={String(Number(thisYear) - 1)}>
              {Number(thisYear) - 1}
            </option>
            <option value={thisYear}>{thisYear}</option>
            <option value={String(Number(thisYear) + 1)}>
              {Number(thisYear) + 1}
            </option>
          </select>
        </div>
      </ListScreen>
      <HolidayFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        {...(editing ? { holiday: editing } : {})}
        key={editing?.id ?? "new"}
      />
    </>
  );
}
