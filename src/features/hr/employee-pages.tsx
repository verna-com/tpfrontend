"use client";

import { useState, type FormEvent } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import { Button } from "@/components/ui/primitives";
import { columns } from "@/components/shared/columns";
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
  Detail,
  DetailList,
  HrStatGrid,
  StatusCell,
  DateCell,
  departmentOptions,
  useBranchName,
} from "@/features/hr/hr-shared";
import {
  useCreateEmployee,
  useHrEmployees,
  useHrSalaryStructures,
  useUpdateEmployee,
} from "@/hooks/use-hr";
import { useEffectiveDemoUser, useOrganization } from "@/hooks/use-org-context";
import { formatINR } from "@/lib/formatters";
import { toPaise } from "@/lib/money";
import type { Employee } from "@/types/employee-management";

const emptyForm = {
  fullName: "",
  designation: "",
  department: "Sales",
  dateOfJoining: new Date().toISOString().slice(0, 10),
  branchId: "",
  employmentType: "permanent" as Employee["employmentType"],
  personalEmail: "",
  personalMobile: "",
  basicSalary: "",
};

export function EmployeesPage() {
  const table = useServerTable();
  const query = useHrEmployees(table.options);
  const structures = useHrSalaryStructures({ pageSize: 500 });
  const createEmployee = useCreateEmployee();
  const updateEmployee = useUpdateEmployee();
  const organization = useOrganization();
  const branchName = useBranchName();
  const canViewSalary = usePermission("employees:viewSalary");
  const canEdit = usePermission("employees:edit");
  const { user } = useEffectiveDemoUser();
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [selected, setSelected] = useState<Employee | null>(null);
  const [form, setForm] = useState(emptyForm);

  const rows = query.data?.rows ?? [];
  const active = rows.filter(
    (employee) => employee.employmentStatus === "active",
  ).length;
  const onLeave = rows.filter(
    (employee) => employee.employmentStatus === "on-leave",
  ).length;
  const departments = new Set(rows.map((employee) => employee.department)).size;
  const selectedStructure = structures.data?.rows.find(
    (structure) => structure.employeeId === selected?.id,
  );

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setCreateOpen(true);
  }

  function openEdit(employee: Employee) {
    setEditing(employee);
    setForm({
      fullName: employee.fullName,
      designation: employee.designation,
      department: employee.department,
      dateOfJoining: employee.dateOfJoining.slice(0, 10),
      branchId: employee.branchId,
      employmentType: employee.employmentType,
      personalEmail: employee.personalEmail ?? "",
      personalMobile: employee.personalMobile ?? "",
      basicSalary: "",
    });
    setCreateOpen(true);
  }

  function deactivate(employee: Employee) {
    if (
      !window.confirm(
        `Deactivate ${employee.fullName}? The employee is marked as resigned and the record becomes inactive.`,
      )
    )
      return;
    updateEmployee.mutate(
      {
        id: employee.id,
        patch: {
          employmentStatus: "resigned",
          active: false,
          deactivationReason: "Deactivated from employee directory",
          deactivatedAt: new Date().toISOString().slice(0, 10),
          deactivatedBy: user?.name,
        },
      },
      {
        onSuccess: () => {
          toast.success("Employee deactivated");
          setSelected(null);
        },
        onError: (error) =>
          toast.error(
            error instanceof Error
              ? error.message
              : "Could not deactivate employee",
          ),
      },
    );
  }

  const tableColumns: ColumnDef<Employee>[] = [
    ...columns<Employee>(
      ["employeeCode", "Code"],
      ["fullName", "Employee"],
      ["designation", "Designation"],
      ["department", "Department"],
      {
        id: "branch",
        header: "Branch",
        enableSorting: false,
        cell: ({ row }) => branchName(row.original.branchId),
      },
      {
        accessorKey: "dateOfJoining",
        header: "Joined",
        cell: ({ row }) => <DateCell value={row.original.dateOfJoining} />,
      },
      {
        accessorKey: "employmentStatus",
        header: "Status",
        cell: ({ row }) => <StatusCell value={row.original.employmentStatus} />,
      },
    ),
    {
      id: "actions",
      header: "",
      enableSorting: false,
      meta: { exportable: false },
      cell: ({ row }) => (
        <div className="flex justify-end gap-2">
          {canEdit ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => openEdit(row.original)}
            >
              Edit
            </Button>
          ) : null}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSelected(row.original)}
          >
            View
          </Button>
        </div>
      ),
    },
  ];

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = {
      fullName: form.fullName,
      designation: form.designation,
      department: form.department,
      dateOfJoining: form.dateOfJoining,
      branchId: form.branchId || organization.branches[0]?.id || "",
      employmentType: form.employmentType,
      personalEmail: form.personalEmail || undefined,
      personalMobile: form.personalMobile || undefined,
    };
    if (editing) {
      updateEmployee.mutate(
        { id: editing.id, patch: input },
        {
          onSuccess: () => {
            toast.success("Employee updated");
            setCreateOpen(false);
            setEditing(null);
          },
          onError: (error) =>
            toast.error(
              error instanceof Error
                ? error.message
                : "Could not update employee",
            ),
        },
      );
      return;
    }
    createEmployee.mutate(
      {
        ...input,
        basicSalary: form.basicSalary
          ? toPaise(Number(form.basicSalary))
          : undefined,
      },
      {
        onSuccess: () => {
          toast.success("Employee added");
          setCreateOpen(false);
          setForm(emptyForm);
        },
        onError: (error) =>
          toast.error(
            error instanceof Error ? error.message : "Could not add employee",
          ),
      },
    );
  }

  return (
    <>
      <ListScreen
        title="Employees"
        description="Employee master, job details and lifecycle status across the group."
        action={{
          label: "Add employee",
          permission: "employees:create",
          onClick: openCreate,
        }}
        query={query}
        table={table}
        columns={tableColumns}
      >
        <HrStatGrid
          items={[
            { label: "Total employees", value: query.data?.total ?? 0 },
            { label: "Active", value: active },
            { label: "On leave", value: onLeave },
            { label: "Departments", value: departments },
          ]}
        />
      </ListScreen>

      <WorkflowDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title={editing ? "Edit employee" : "Add employee"}
        description={
          editing
            ? "Updates job details on the employee record."
            : "Creates the employee record and, when given, the first salary structure."
        }
      >
        <form className="space-y-4" onSubmit={submit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <WorkflowField label="Full name" htmlFor="emp-name">
              <input
                id="emp-name"
                className={workflowInputClass}
                value={form.fullName}
                required
                onChange={(event) =>
                  setForm({ ...form, fullName: event.target.value })
                }
              />
            </WorkflowField>
            <WorkflowField label="Designation" htmlFor="emp-designation">
              <input
                id="emp-designation"
                className={workflowInputClass}
                value={form.designation}
                required
                onChange={(event) =>
                  setForm({ ...form, designation: event.target.value })
                }
              />
            </WorkflowField>
            <WorkflowField label="Department" htmlFor="emp-department">
              <select
                id="emp-department"
                className={workflowSelectClass}
                value={form.department}
                onChange={(event) =>
                  setForm({ ...form, department: event.target.value })
                }
              >
                {departmentOptions.map((department) => (
                  <option key={department}>{department}</option>
                ))}
              </select>
            </WorkflowField>
            <WorkflowField label="Branch" htmlFor="emp-branch">
              <select
                id="emp-branch"
                className={workflowSelectClass}
                value={form.branchId}
                onChange={(event) =>
                  setForm({ ...form, branchId: event.target.value })
                }
              >
                <option value="">Select branch</option>
                {organization.branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name}
                  </option>
                ))}
              </select>
            </WorkflowField>
            <WorkflowField label="Date of joining" htmlFor="emp-doj">
              <input
                id="emp-doj"
                type="date"
                className={workflowInputClass}
                value={form.dateOfJoining}
                required
                onChange={(event) =>
                  setForm({ ...form, dateOfJoining: event.target.value })
                }
              />
            </WorkflowField>
            <WorkflowField label="Employment type" htmlFor="emp-type">
              <select
                id="emp-type"
                className={workflowSelectClass}
                value={form.employmentType}
                onChange={(event) =>
                  setForm({
                    ...form,
                    employmentType: event.target
                      .value as Employee["employmentType"],
                  })
                }
              >
                <option value="permanent">Permanent</option>
                <option value="contract">Contract</option>
                <option value="probation">Probation</option>
                <option value="intern">Intern</option>
                <option value="consultant">Consultant</option>
              </select>
            </WorkflowField>
            <WorkflowField label="Personal email" htmlFor="emp-email">
              <input
                id="emp-email"
                type="email"
                className={workflowInputClass}
                value={form.personalEmail}
                onChange={(event) =>
                  setForm({ ...form, personalEmail: event.target.value })
                }
              />
            </WorkflowField>
            <WorkflowField label="Mobile" htmlFor="emp-mobile">
              <input
                id="emp-mobile"
                className={workflowInputClass}
                value={form.personalMobile}
                onChange={(event) =>
                  setForm({ ...form, personalMobile: event.target.value })
                }
              />
            </WorkflowField>
            {!editing ? (
              <WorkflowField
                label="Monthly basic salary (₹)"
                htmlFor="emp-salary"
                hint="Optional. Creates the first salary structure."
              >
                <input
                  id="emp-salary"
                  type="number"
                  min="0"
                  step="100"
                  className={workflowInputClass}
                  value={form.basicSalary}
                  onChange={(event) =>
                    setForm({ ...form, basicSalary: event.target.value })
                  }
                />
              </WorkflowField>
            ) : null}
          </div>
          <WorkflowFormActions
            pending={createEmployee.isPending || updateEmployee.isPending}
            submitLabel={editing ? "Save changes" : "Add employee"}
            onCancel={() => setCreateOpen(false)}
          />
        </form>
      </WorkflowDialog>

      <WorkflowDialog
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
        title={selected?.fullName ?? "Employee"}
        description={
          selected
            ? `${selected.employeeCode} · ${selected.designation} · ${selected.department}`
            : undefined
        }
      >
        {selected ? (
          <div className="space-y-5">
            <DetailList>
              <Detail label="Status">
                <StatusCell value={selected.employmentStatus} />
              </Detail>
              <Detail label="Branch">{branchName(selected.branchId)}</Detail>
              <Detail label="Joined">
                <DateCell value={selected.dateOfJoining} />
              </Detail>
              <Detail label="Employment type">
                <StatusCell value={selected.employmentType} />
              </Detail>
              <Detail label="Reporting manager">
                {selected.reportingManagerName}
              </Detail>
              <Detail label="Work location">{selected.workLocation}</Detail>
              <Detail label="Personal email">{selected.personalEmail}</Detail>
              <Detail label="Mobile">{selected.personalMobile}</Detail>
              <Detail label="Date of birth">
                <DateCell value={selected.dateOfBirth} />
              </Detail>
              <Detail label="Blood group">{selected.bloodGroup}</Detail>
              <Detail label="Current address">
                {selected.currentAddress.city}, {selected.currentAddress.state}
              </Detail>
              <Detail label="Emergency contact">
                {selected.emergencyContactName} ·{" "}
                {selected.emergencyContactNumber}
              </Detail>
              <Detail label="PAN">
                {selected.identityDocuments[0]?.number}
              </Detail>
              <Detail label="Bank">
                {selected.bankAccounts[0]?.bankName}
                {selected.bankAccounts[0]
                  ? ` · ${selected.bankAccounts[0].accountNumber.slice(-4).padStart(selected.bankAccounts[0].accountNumber.length, "•")}`
                  : ""}
              </Detail>
            </DetailList>
            {canViewSalary ? (
              <div className="rounded-2xl border p-4">
                <p className="text-sm font-semibold">Compensation</p>
                {selectedStructure ? (
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <Detail label="Basic">
                      {formatINR(selectedStructure.basicSalary)}
                    </Detail>
                    <Detail label="Gross">
                      {formatINR(selectedStructure.grossSalary)}
                    </Detail>
                    <Detail label="Net">
                      {formatINR(selectedStructure.netSalary)}
                    </Detail>
                  </div>
                ) : (
                  <p className="text-muted-foreground mt-2 text-sm">
                    No salary structure on record.
                  </p>
                )}
              </div>
            ) : null}
            {canEdit ? (
              <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
                {selected.employmentStatus === "active" ||
                selected.employmentStatus === "on-leave" ? (
                  <Button
                    variant="destructive"
                    disabled={updateEmployee.isPending}
                    onClick={() => deactivate(selected)}
                  >
                    Deactivate
                  </Button>
                ) : null}
                <Button
                  variant="outline"
                  onClick={() => {
                    openEdit(selected);
                    setSelected(null);
                  }}
                >
                  Edit
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
      </WorkflowDialog>
    </>
  );
}
