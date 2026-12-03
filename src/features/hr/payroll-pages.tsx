"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import { Button, Skeleton } from "@/components/ui/primitives";
import { moneyColumn } from "@/components/shared/columns";
import {
  ListScreen,
  ModuleScreen,
  useServerTable,
} from "@/components/shared/module-screen";
import { ResourceTable } from "@/components/shared/module-screen";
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
  useApprovePayroll,
  useHrPayrollCycles,
  useHrPayrollRecords,
  useHrSalaryStructures,
  useHrStatutory,
  useMarkPayrollPaid,
  useMarkStatutoryFiled,
  useReviseSalary,
  useRunPayroll,
} from "@/hooks/use-hr";
import { formatDate, formatINR } from "@/lib/formatters";
import { toPaise } from "@/lib/money";
import type {
  PayrollCycle,
  PayrollRecord,
  SalaryStructure,
} from "@/types/employee-management";

const monthLabel = (month: string) => formatDate(`${month}-01`, "MMM yyyy");

const nextMonth = () => {
  const date = new Date();
  date.setMonth(date.getMonth() + 1);
  return date.toISOString().slice(0, 7);
};

export function PayrollRunPage() {
  const table = useServerTable();
  const query = useHrPayrollCycles(table.options);
  const runPayroll = useRunPayroll();
  const approvePayroll = useApprovePayroll();
  const markPaid = useMarkPayrollPaid();
  const canApprove = usePermission("payroll:approve");
  const [runOpen, setRunOpen] = useState(false);
  const [month, setMonth] = useState(nextMonth);

  const rows = query.data?.rows ?? [];
  const latest = [...rows].sort((a, b) => b.month.localeCompare(a.month))[0];
  const pendingNet = rows
    .filter((cycle) => cycle.status !== "paid")
    .reduce((sum, cycle) => sum + cycle.totalNetPayable, 0);

  const tableColumns: ColumnDef<PayrollCycle>[] = [
    {
      accessorKey: "month",
      header: "Payroll month",
      cell: ({ row }) => monthLabel(row.original.month),
    },
    { accessorKey: "employeeCount", header: "Employees" },
    moneyColumn<PayrollCycle>("totalGross", "Gross"),
    moneyColumn<PayrollCycle>("totalDeductions", "Deductions"),
    moneyColumn<PayrollCycle>("totalNetPayable", "Net payable"),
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
        <div className="flex justify-end gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/payroll/payslips?cycle=${row.original.id}`}>
              Payslips
            </Link>
          </Button>
          {canApprove && row.original.status === "calculated" ? (
            <Button
              size="sm"
              disabled={approvePayroll.isPending}
              onClick={() =>
                approvePayroll.mutate(row.original.id, {
                  onSuccess: () => toast.success("Payroll approved"),
                  onError: (error) =>
                    toast.error(
                      error instanceof Error
                        ? error.message
                        : "Could not approve payroll",
                    ),
                })
              }
            >
              Approve
            </Button>
          ) : null}
          {canApprove && row.original.status === "approved" ? (
            <Button
              size="sm"
              disabled={markPaid.isPending}
              onClick={() =>
                markPaid.mutate(row.original.id, {
                  onSuccess: () => toast.success("Payroll marked paid"),
                  onError: (error) =>
                    toast.error(
                      error instanceof Error
                        ? error.message
                        : "Could not mark payroll paid",
                    ),
                })
              }
            >
              Mark paid
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    runPayroll.mutate(month, {
      onSuccess: () => {
        toast.success(`Payroll calculated for ${monthLabel(month)}`);
        setRunOpen(false);
      },
      onError: (error) =>
        toast.error(
          error instanceof Error ? error.message : "Could not run payroll",
        ),
    });
  }

  return (
    <>
      <ListScreen
        title="Run payroll"
        description="Monthly payroll cycles from calculation through approval and payment."
        action={{
          label: "Run payroll",
          permission: "payroll:process",
          onClick: () => setRunOpen(true),
        }}
        query={query}
        table={table}
        columns={tableColumns}
      >
        <HrStatGrid
          items={[
            {
              label: "Latest net payable",
              value: latest ? formatINR(latest.totalNetPayable) : "—",
              hint: latest ? monthLabel(latest.month) : undefined,
            },
            {
              label: "Employees in latest run",
              value: latest?.employeeCount ?? 0,
            },
            { label: "Awaiting payment", value: formatINR(pendingNet) },
            { label: "Payroll cycles", value: query.data?.total ?? 0 },
          ]}
        />
      </ListScreen>

      <WorkflowDialog
        open={runOpen}
        onOpenChange={setRunOpen}
        title="Run payroll"
        description="Calculates salary from the latest structure and marks attendance."
        className="max-w-xl"
      >
        <form className="space-y-4" onSubmit={submit}>
          <WorkflowField
            label="Payroll month"
            htmlFor="payroll-month"
            hint="A month can be run only once."
          >
            <input
              id="payroll-month"
              type="month"
              className={workflowInputClass}
              required
              value={month}
              onChange={(event) => setMonth(event.target.value)}
            />
          </WorkflowField>
          <WorkflowFormActions
            pending={runPayroll.isPending}
            submitLabel="Calculate payroll"
            onCancel={() => setRunOpen(false)}
          />
        </form>
      </WorkflowDialog>
    </>
  );
}

export function PayslipsPage() {
  const searchParams = useSearchParams();
  const table = useServerTable();
  const cycles = useHrPayrollCycles({ pageSize: 500 });
  const [chosenCycle, setChosenCycle] = useState(
    searchParams.get("cycle") ?? "",
  );
  const sortedCycles = [...(cycles.data?.rows ?? [])].sort((a, b) =>
    b.month.localeCompare(a.month),
  );
  const activeCycleId = chosenCycle || sortedCycles[0]?.id || "";
  const query = useHrPayrollRecords({
    ...table.options,
    ...(activeCycleId ? { filters: { payrollCycleId: activeCycleId } } : {}),
  });
  const [selected, setSelected] = useState<PayrollRecord | null>(null);

  const rows = query.data?.rows ?? [];
  const gross = rows.reduce((sum, record) => sum + record.earnings.total, 0);
  const deductions = rows.reduce(
    (sum, record) => sum + record.deductions.total,
    0,
  );

  const tableColumns: ColumnDef<PayrollRecord>[] = [
    { accessorKey: "employeeCode", header: "Code" },
    { accessorKey: "employeeName", header: "Employee" },
    { accessorKey: "daysPresent", header: "Days present" },
    moneyColumn<PayrollRecord>("earnings.total", "Gross"),
    moneyColumn<PayrollRecord>("deductions.total", "Deductions"),
    moneyColumn<PayrollRecord>("netPayable", "Net pay"),
    {
      accessorKey: "paymentStatus",
      header: "Payment",
      cell: ({ row }) => <StatusCell value={row.original.paymentStatus} />,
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
            onClick={() => setSelected(row.original)}
          >
            View
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <ListScreen
        title="Payslips"
        description="Employee-wise salary breakdown for a payroll cycle."
        query={query}
        table={table}
        columns={tableColumns}
        actions={
          <select
            aria-label="Payroll cycle"
            className={`${workflowSelectClass} w-44`}
            value={activeCycleId}
            onChange={(event) => setChosenCycle(event.target.value)}
          >
            {sortedCycles.map((cycle) => (
              <option key={cycle.id} value={cycle.id}>
                {monthLabel(cycle.month)}
              </option>
            ))}
          </select>
        }
      >
        <HrStatGrid
          items={[
            { label: "Payslips", value: query.data?.total ?? 0 },
            { label: "Gross earnings", value: formatINR(gross) },
            { label: "Deductions", value: formatINR(deductions) },
            {
              label: "Net payable",
              value: formatINR(
                rows.reduce((sum, record) => sum + record.netPayable, 0),
              ),
            },
          ]}
        />
      </ListScreen>

      <WorkflowDialog
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
        title={selected ? `Payslip · ${selected.employeeName}` : "Payslip"}
        description={
          selected
            ? `${selected.employeeCode} · ${monthLabel(selected.month)}`
            : undefined
        }
      >
        {selected ? (
          <div className="space-y-5">
            <div className="rounded-2xl border">
              <div className="border-b px-4 py-3 text-sm font-semibold">
                Earnings
              </div>
              <div className="space-y-2 p-4 text-sm">
                <Row label="Basic" value={selected.earnings.basic} />
                <Row label="HRA" value={selected.earnings.hra} />
                <Row label="Allowances" value={selected.earnings.allowances} />
                <Row label="Overtime" value={selected.earnings.overtime} />
                <Row label="Incentive" value={selected.earnings.incentive} />
                <Row
                  label="Gross earnings"
                  value={selected.earnings.total}
                  strong
                />
              </div>
            </div>
            <div className="rounded-2xl border">
              <div className="border-b px-4 py-3 text-sm font-semibold">
                Deductions
              </div>
              <div className="space-y-2 p-4 text-sm">
                <Row label="Provident fund" value={selected.deductions.pf} />
                <Row label="ESI" value={selected.deductions.esi} />
                <Row
                  label="Professional tax"
                  value={selected.deductions.professionalTax}
                />
                <Row label="TDS" value={selected.deductions.tds} />
                <Row
                  label="Total deductions"
                  value={selected.deductions.total}
                  strong
                />
              </div>
            </div>
            <DetailList>
              <Detail label="Net payable">
                {formatINR(selected.netPayable)}
              </Detail>
              <Detail label="Payment status">
                <StatusCell value={selected.paymentStatus} />
              </Detail>
              <Detail label="Payment date">
                <DateCell value={selected.paymentDate} />
              </Detail>
              <Detail label="Reference">{selected.paymentReference}</Detail>
            </DetailList>
          </div>
        ) : null}
      </WorkflowDialog>
    </>
  );
}

function Row({
  label,
  value,
  strong,
}: {
  label: string;
  value: number;
  strong?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-4 ${strong ? "border-t pt-2 font-semibold" : ""}`}
    >
      <span className={strong ? "" : "text-muted-foreground"}>{label}</span>
      <span className="tabular-nums">{formatINR(value)}</span>
    </div>
  );
}

export function SalaryStructuresPage() {
  const table = useServerTable();
  const query = useHrSalaryStructures(table.options);
  const reviseSalary = useReviseSalary();
  const canProcess = usePermission("payroll:process");
  const [revising, setRevising] = useState<SalaryStructure | null>(null);
  const [percent, setPercent] = useState("8");
  const [reason, setReason] = useState("Annual increment");

  const rows = query.data?.rows ?? [];
  const totalGross = rows.reduce(
    (sum, structure) => sum + structure.grossSalary,
    0,
  );
  const averageBasic = rows.length
    ? Math.round(
        rows.reduce((sum, structure) => sum + structure.basicSalary, 0) /
          rows.length,
      )
    : 0;

  const tableColumns: ColumnDef<SalaryStructure>[] = [
    { accessorKey: "employeeCode", header: "Code" },
    { accessorKey: "employeeName", header: "Employee" },
    {
      accessorKey: "effectiveFrom",
      header: "Effective",
      cell: ({ row }) => <DateCell value={row.original.effectiveFrom} />,
    },
    moneyColumn<SalaryStructure>("basicSalary", "Basic"),
    moneyColumn<SalaryStructure>("grossSalary", "Gross"),
    moneyColumn<SalaryStructure>("netSalary", "Net"),
    moneyColumn<SalaryStructure>("ctc", "CTC"),
    {
      accessorKey: "revisionType",
      header: "Revision",
      cell: ({ row }) => (
        <StatusCell value={row.original.revisionType ?? "new-joining"} />
      ),
    },
    ...(canProcess
      ? [
          {
            id: "actions",
            header: "",
            enableSorting: false,
            meta: { exportable: false },
            cell: ({ row }: { row: { original: SalaryStructure } }) => (
              <div className="flex justify-end">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setRevising(row.original)}
                >
                  Revise
                </Button>
              </div>
            ),
          },
        ]
      : []),
  ];

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!revising) return;
    reviseSalary.mutate(
      {
        employeeId: revising.employeeId,
        percent: Number(percent),
        reason,
      },
      {
        onSuccess: () => {
          toast.success("Salary structure revised");
          setRevising(null);
        },
        onError: (error) =>
          toast.error(
            error instanceof Error ? error.message : "Could not revise salary",
          ),
      },
    );
  }

  return (
    <>
      <ListScreen
        title="Salary structures"
        description="Effective salary components, deductions and CTC per employee."
        query={query}
        table={table}
        columns={tableColumns}
      >
        <HrStatGrid
          items={[
            { label: "Structures", value: query.data?.total ?? 0 },
            { label: "Average basic", value: formatINR(averageBasic) },
            { label: "Monthly gross", value: formatINR(totalGross) },
            {
              label: "Increment revisions",
              value: rows.filter((item) => item.revisionType === "increment")
                .length,
            },
          ]}
        />
      </ListScreen>

      <WorkflowDialog
        open={Boolean(revising)}
        onOpenChange={(open) => !open && setRevising(null)}
        title={revising ? `Revise · ${revising.employeeName}` : "Revise salary"}
        description="Creates a new effective structure from the current basic salary."
        className="max-w-xl"
      >
        <form className="space-y-4" onSubmit={submit}>
          <WorkflowField label="Increment (%)" htmlFor="sal-percent">
            <input
              id="sal-percent"
              type="number"
              min="0"
              max="100"
              step="0.5"
              className={workflowInputClass}
              required
              value={percent}
              onChange={(event) => setPercent(event.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Reason" htmlFor="sal-reason">
            <input
              id="sal-reason"
              className={workflowInputClass}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </WorkflowField>
          <WorkflowFormActions
            pending={reviseSalary.isPending}
            submitLabel="Apply revision"
            onCancel={() => setRevising(null)}
          />
        </form>
      </WorkflowDialog>
    </>
  );
}

export function StatutoryPage() {
  const cycles = useHrPayrollCycles({ pageSize: 500 });
  const [chosenCycle, setChosenCycle] = useState("");
  const sortedCycles = [...(cycles.data?.rows ?? [])].sort((a, b) =>
    b.month.localeCompare(a.month),
  );
  const activeCycleId = chosenCycle || sortedCycles[0]?.id || "";
  const query = useHrStatutory(activeCycleId);
  const markFiled = useMarkStatutoryFiled();
  const canApprove = usePermission("payroll:approve");

  const items = query.data?.items ?? [];

  return (
    <ModuleScreen
      title="Statutory compliance"
      description="PF, ESI, professional tax and TDS dues for a payroll cycle."
      query={query}
      actions={
        <select
          aria-label="Payroll cycle"
          className={`${workflowSelectClass} w-44`}
          value={activeCycleId}
          onChange={(event) => setChosenCycle(event.target.value)}
        >
          {sortedCycles.map((cycle) => (
            <option key={cycle.id} value={cycle.id}>
              {monthLabel(cycle.month)}
            </option>
          ))}
        </select>
      }
    >
      <div className="space-y-4">
        <HrStatGrid
          items={items.map((item) => ({
            label: item.label,
            value: formatINR(item.amount),
            hint: `Due ${item.dueDate}`,
          }))}
        />
        {query.isLoading ? (
          <Skeleton className="h-56 w-full" />
        ) : (
          <ResourceTable
            rows={items.map((item) => ({ ...item }))}
            moneyKeys={["amount"]}
            columns={[
              { key: "label", label: "Component" },
              {
                key: "amount",
                label: "Amount",
                render: (value) => formatINR(Number(value ?? 0)),
              },
              { key: "dueDate", label: "Due date" },
              {
                key: "status",
                label: "Status",
                render: (value) => <StatusCell value={String(value)} />,
              },
              ...(canApprove
                ? [
                    {
                      key: "action",
                      label: "",
                      render: (
                        _value: unknown,
                        row: Record<string, unknown>,
                      ) => (
                        <div className="flex justify-end">
                          {row.status === "filed" ? null : (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={markFiled.isPending}
                              onClick={() =>
                                markFiled.mutate(
                                  {
                                    cycleId: activeCycleId,
                                    component: String(row.key),
                                  },
                                  {
                                    onSuccess: () =>
                                      toast.success("Return marked filed"),
                                    onError: (error) =>
                                      toast.error(
                                        error instanceof Error
                                          ? error.message
                                          : "Could not mark filed",
                                      ),
                                  },
                                )
                              }
                            >
                              Mark filed
                            </Button>
                          )}
                        </div>
                      ),
                    },
                  ]
                : []),
            ]}
          />
        )}
        <p className="text-muted-foreground text-sm">
          Total statutory liability: {formatINR(query.data?.total ?? 0)}
        </p>
      </div>
    </ModuleScreen>
  );
}

export { toPaise };
