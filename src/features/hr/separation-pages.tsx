"use client";

import { useState, type FormEvent } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import { Button } from "@/components/ui/primitives";
import { moneyColumn } from "@/components/shared/columns";
import { ListScreen, useServerTable } from "@/components/shared/module-screen";
import {
  WorkflowDialog,
  WorkflowField,
  WorkflowFormActions,
  workflowInputClass,
  workflowSelectClass,
} from "@/components/shared/workflow-form";
import { usePermission } from "@/components/shared/can";
import {
  DateCell,
  Detail,
  DetailList,
  HrStatGrid,
  StatusCell,
} from "@/features/hr/hr-shared";
import {
  useCalculateSettlement,
  useCompleteSeparation,
  useHrEmployees,
  useHrSeparations,
  useInitiateSeparation,
} from "@/hooks/use-hr";
import { formatINR } from "@/lib/formatters";
import type { Separation } from "@/types/employee-management";

const newSeparation = {
  employeeId: "",
  separationType: "resignation" as Separation["separationType"],
  lastWorkingDate: new Date().toISOString().slice(0, 10),
  reasonForLeaving: "better-opportunity" as Separation["reasonForLeaving"],
  detailedReason: "",
};

export function SeparationPage() {
  const table = useServerTable();
  const query = useHrSeparations(table.options);
  const employees = useHrEmployees({ pageSize: 500 });
  const initiateSeparation = useInitiateSeparation();
  const calculateSettlement = useCalculateSettlement();
  const completeSeparation = useCompleteSeparation();
  const canOffboard = usePermission("employees:offboard");
  const canSettle = usePermission("employees:settlement");
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState(newSeparation);
  const rows = query.data?.rows ?? [];
  const selected = rows.find((item) => item.id === selectedId) ?? null;

  const inNotice = rows.filter(
    (separation) => separation.status === "notice-period",
  ).length;
  const inProcess = rows.filter(
    (separation) => separation.status === "exit-process",
  ).length;
  const settled = rows
    .filter((separation) => separation.status === "completed")
    .reduce((sum, separation) => sum + separation.settlementAmount, 0);

  const tableColumns: ColumnDef<Separation>[] = [
    { accessorKey: "separationNumber", header: "Case" },
    { accessorKey: "employeeName", header: "Employee" },
    {
      accessorKey: "separationType",
      header: "Type",
      cell: ({ row }) => <StatusCell value={row.original.separationType} />,
    },
    {
      accessorKey: "lastWorkingDate",
      header: "Last working day",
      cell: ({ row }) => <DateCell value={row.original.lastWorkingDate} />,
    },
    {
      accessorKey: "noticePeriodServed",
      header: "Notice served",
      cell: ({ row }) =>
        `${row.original.noticePeriodServed}/${row.original.noticePeriodDays} days`,
    },
    moneyColumn<Separation>("settlementAmount", "Settlement"),
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusCell value={row.original.status} />,
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      meta: { exportable: false },
      cell: ({ row }) => (
        <div className="flex justify-end">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setSelectedId(row.original.id)}
          >
            Open
          </Button>
        </div>
      ),
    },
  ];

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    initiateSeparation.mutate(
      {
        employeeId: form.employeeId,
        separationType: form.separationType,
        lastWorkingDate: form.lastWorkingDate,
        reasonForLeaving: form.reasonForLeaving,
        detailedReason: form.detailedReason || undefined,
      },
      {
        onSuccess: () => {
          toast.success("Separation initiated");
          setCreateOpen(false);
          setForm(newSeparation);
        },
        onError: (error) =>
          toast.error(
            error instanceof Error
              ? error.message
              : "Could not initiate separation",
          ),
      },
    );
  }

  return (
    <>
      <ListScreen
        title="Separation"
        description="Resignations, contract endings, clearance checklists and full-and-final settlement."
        action={{
          label: "Initiate exit",
          permission: "employees:offboard",
          onClick: () => setCreateOpen(true),
        }}
        query={query}
        table={table}
        columns={tableColumns}
      >
        <HrStatGrid
          items={[
            { label: "Exit cases", value: query.data?.total ?? 0 },
            { label: "In notice period", value: inNotice },
            { label: "In exit process", value: inProcess },
            { label: "Settlements paid", value: formatINR(settled) },
          ]}
        />
      </ListScreen>

      <WorkflowDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Initiate separation"
        description="Starts the exit checklist and notice-period tracking."
      >
        <form className="space-y-4" onSubmit={submit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <WorkflowField label="Employee" htmlFor="sep-employee">
              <select
                id="sep-employee"
                className={workflowSelectClass}
                required
                value={form.employeeId}
                onChange={(event) =>
                  setForm({ ...form, employeeId: event.target.value })
                }
              >
                <option value="">Select employee</option>
                {(employees.data?.rows ?? [])
                  .filter(
                    (employee) =>
                      employee.employmentStatus === "active" ||
                      employee.employmentStatus === "on-leave",
                  )
                  .map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employee.employeeCode} · {employee.fullName}
                    </option>
                  ))}
              </select>
            </WorkflowField>
            <WorkflowField label="Separation type" htmlFor="sep-type">
              <select
                id="sep-type"
                className={workflowSelectClass}
                value={form.separationType}
                onChange={(event) =>
                  setForm({
                    ...form,
                    separationType: event.target
                      .value as Separation["separationType"],
                  })
                }
              >
                <option value="resignation">Resignation</option>
                <option value="termination">Termination</option>
                <option value="retirement">Retirement</option>
                <option value="end-of-contract">End of contract</option>
                <option value="abandonment">Abandonment</option>
              </select>
            </WorkflowField>
            <WorkflowField label="Last working day" htmlFor="sep-lwd">
              <input
                id="sep-lwd"
                type="date"
                className={workflowInputClass}
                required
                value={form.lastWorkingDate}
                onChange={(event) =>
                  setForm({ ...form, lastWorkingDate: event.target.value })
                }
              />
            </WorkflowField>
            <WorkflowField label="Reason" htmlFor="sep-reason">
              <select
                id="sep-reason"
                className={workflowSelectClass}
                value={form.reasonForLeaving}
                onChange={(event) =>
                  setForm({
                    ...form,
                    reasonForLeaving: event.target
                      .value as Separation["reasonForLeaving"],
                  })
                }
              >
                <option value="better-opportunity">Better opportunity</option>
                <option value="higher-studies">Higher studies</option>
                <option value="personal-reasons">Personal reasons</option>
                <option value="health">Health</option>
                <option value="retirement">Retirement</option>
                <option value="contract-completion">Contract completion</option>
                <option value="performance">Performance</option>
                <option value="misconduct">Misconduct</option>
              </select>
            </WorkflowField>
          </div>
          <WorkflowField label="Notes" htmlFor="sep-notes">
            <textarea
              id="sep-notes"
              className={`${workflowInputClass} h-20 py-2`}
              value={form.detailedReason}
              onChange={(event) =>
                setForm({ ...form, detailedReason: event.target.value })
              }
            />
          </WorkflowField>
          <WorkflowFormActions
            pending={initiateSeparation.isPending}
            submitLabel="Initiate exit"
            onCancel={() => setCreateOpen(false)}
          />
        </form>
      </WorkflowDialog>

      <WorkflowDialog
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelectedId(null)}
        title={selected ? `Exit · ${selected.employeeName}` : "Exit case"}
        description={
          selected
            ? `${selected.separationNumber} · last working day ${selected.lastWorkingDate}`
            : undefined
        }
      >
        {selected ? (
          <div className="space-y-5">
            <DetailList>
              <Detail label="Type">
                <StatusCell value={selected.separationType} />
              </Detail>
              <Detail label="Status">
                <StatusCell value={selected.status} />
              </Detail>
              <Detail label="Reason">
                <StatusCell
                  value={selected.reasonForLeaving ?? "not-specified"}
                />
              </Detail>
              <Detail label="Notice served">
                {selected.noticePeriodServed}/{selected.noticePeriodDays} days
              </Detail>
              <Detail label="Exit interview">
                {selected.exitInterviewScheduled
                  ? selected.exitInterviewDate
                  : "Not scheduled"}
              </Detail>
              <Detail label="Rehire eligible">
                {selected.rehireEligible ? "Yes" : "No"}
              </Detail>
            </DetailList>

            <div className="rounded-2xl border p-4">
              <p className="text-sm font-semibold">Exit checklist</p>
              <ul className="mt-3 space-y-2">
                {selected.exitChecklist.map((task) => (
                  <li
                    key={task.task}
                    className="flex flex-wrap items-center justify-between gap-2 text-sm"
                  >
                    <span>{task.task}</span>
                    <StatusCell value={task.status} />
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold">
                  Full and final settlement
                </p>
                <span className="text-sm font-semibold">
                  {selected.settlementCalculated
                    ? formatINR(selected.settlementAmount)
                    : "Not calculated"}
                </span>
              </div>
              {selected.settlementBreakdown ? (
                <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                  <Detail label="Salary due">
                    {formatINR(selected.settlementBreakdown.salaryDue)}
                  </Detail>
                  <Detail label="Leave encashment">
                    {formatINR(selected.settlementBreakdown.leaveEncashment)}
                  </Detail>
                  <Detail label="Gratuity">
                    {formatINR(selected.settlementBreakdown.gratuity)}
                  </Detail>
                  <Detail label="Net amount">
                    {formatINR(selected.settlementBreakdown.netAmount)}
                  </Detail>
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              {canSettle && !selected.settlementCalculated ? (
                <Button
                  variant="outline"
                  disabled={calculateSettlement.isPending}
                  onClick={() =>
                    calculateSettlement.mutate(selected.id, {
                      onSuccess: () => toast.success("Settlement calculated"),
                      onError: (error) =>
                        toast.error(
                          error instanceof Error
                            ? error.message
                            : "Could not calculate settlement",
                        ),
                    })
                  }
                >
                  Calculate settlement
                </Button>
              ) : null}
              {canOffboard && selected.status !== "completed" ? (
                <Button
                  disabled={
                    completeSeparation.isPending ||
                    !selected.settlementCalculated
                  }
                  onClick={() =>
                    completeSeparation.mutate(selected.id, {
                      onSuccess: () => toast.success("Exit completed"),
                      onError: (error) =>
                        toast.error(
                          error instanceof Error
                            ? error.message
                            : "Could not complete exit",
                        ),
                    })
                  }
                >
                  Complete exit
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
      </WorkflowDialog>
    </>
  );
}
