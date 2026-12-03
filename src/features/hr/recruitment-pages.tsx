"use client";

import { useState, type FormEvent } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import { Button } from "@/components/ui/primitives";
import { columns, moneyColumn } from "@/components/shared/columns";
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
  ProgressBar,
  StatusCell,
  candidateStages,
  departmentOptions,
} from "@/features/hr/hr-shared";
import {
  useApproveRequisition,
  useCloseRequisition,
  useCompleteOnboardingTask,
  useCreateCandidate,
  useCreateRequisition,
  useHrCandidates,
  useHrOnboarding,
  useHrRequisitions,
  useMoveCandidate,
} from "@/hooks/use-hr";
import { toPaise } from "@/lib/money";
import type {
  Candidate,
  JobRequisition,
  OnboardingChecklist,
} from "@/types/employee-management";

const newRequisition = {
  positionTitle: "",
  department: "Sales",
  reportingTo: "",
  numberOfOpenings: "1",
  employmentType: "permanent" as JobRequisition["employmentType"],
  experienceLevel: "1-3-years" as JobRequisition["experienceLevel"],
  salaryRangeMin: "",
  salaryRangeMax: "",
  urgency: "1-month" as JobRequisition["urgency"],
  jobDescription: "",
  requirements: "",
};

const newCandidate = {
  fullName: "",
  email: "",
  mobile: "",
  appliedPosition: "",
  requisitionId: "",
  applicationSource: "website" as Candidate["applicationSource"],
  currentStage: "applied" as Candidate["currentStage"],
  totalExperience: "0",
  expectedCTC: "",
};

export function RequisitionsPage() {
  const table = useServerTable();
  const query = useHrRequisitions(table.options);
  const createRequisition = useCreateRequisition();
  const approveRequisition = useApproveRequisition();
  const closeRequisition = useCloseRequisition();
  const canManage = usePermission("recruitment:manage");
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(newRequisition);

  const rows = query.data?.rows ?? [];
  const openRoles = rows
    .filter((requisition) => requisition.status === "open")
    .reduce((sum, requisition) => sum + requisition.numberOfOpenings, 0);
  const pending = rows.filter(
    (requisition) => requisition.status === "pending-approval",
  ).length;

  const tableColumns: ColumnDef<JobRequisition>[] = [
    ...columns<JobRequisition>(
      ["requisitionNumber", "Requisition"],
      ["positionTitle", "Position"],
      ["department", "Department"],
      ["numberOfOpenings", "Openings"],
      ["urgency", "Urgency"],
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <StatusCell value={row.original.status} />,
      },
      ["requestedBy", "Requested by"],
    ),
    ...(canManage
      ? [
          {
            id: "actions",
            header: "",
            enableSorting: false,
            meta: { exportable: false },
            cell: ({ row }: { row: { original: JobRequisition } }) => (
              <div className="flex justify-end gap-2">
                {row.original.status === "pending-approval" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={approveRequisition.isPending}
                    onClick={() =>
                      approveRequisition.mutate(row.original.id, {
                        onSuccess: () => toast.success("Requisition approved"),
                        onError: (error) =>
                          toast.error(
                            error instanceof Error
                              ? error.message
                              : "Could not approve",
                          ),
                      })
                    }
                  >
                    Approve
                  </Button>
                ) : null}
                {row.original.status === "open" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={closeRequisition.isPending}
                    onClick={() =>
                      closeRequisition.mutate(row.original.id, {
                        onSuccess: () => toast.success("Requisition closed"),
                        onError: (error) =>
                          toast.error(
                            error instanceof Error
                              ? error.message
                              : "Could not close",
                          ),
                      })
                    }
                  >
                    Close
                  </Button>
                ) : null}
              </div>
            ),
          },
        ]
      : []),
  ];

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    createRequisition.mutate(
      {
        positionTitle: form.positionTitle,
        department: form.department,
        reportingTo: form.reportingTo,
        numberOfOpenings: Number(form.numberOfOpenings),
        employmentType: form.employmentType,
        experienceLevel: form.experienceLevel,
        salaryRangeMin: toPaise(Number(form.salaryRangeMin)),
        salaryRangeMax: toPaise(Number(form.salaryRangeMax)),
        urgency: form.urgency,
        jobDescription: form.jobDescription,
        requirements: form.requirements,
      },
      {
        onSuccess: () => {
          toast.success("Requisition raised for approval");
          setCreateOpen(false);
          setForm(newRequisition);
        },
        onError: (error) =>
          toast.error(
            error instanceof Error
              ? error.message
              : "Could not raise requisition",
          ),
      },
    );
  }

  return (
    <>
      <ListScreen
        title="Job requisitions"
        description="Hiring requests, approvals and open positions across branches."
        action={{
          label: "New requisition",
          permission: "recruitment:manage",
          onClick: () => setCreateOpen(true),
        }}
        query={query}
        table={table}
        columns={tableColumns}
      >
        <HrStatGrid
          items={[
            { label: "Requisitions", value: query.data?.total ?? 0 },
            { label: "Open positions", value: openRoles },
            { label: "Awaiting approval", value: pending },
            {
              label: "Filled",
              value: rows.filter((item) => item.status === "filled").length,
            },
          ]}
        />
      </ListScreen>

      <WorkflowDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="New job requisition"
        description="The request goes to the reporting manager for approval."
      >
        <form className="space-y-4" onSubmit={submit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <WorkflowField label="Position title" htmlFor="req-title">
              <input
                id="req-title"
                className={workflowInputClass}
                required
                value={form.positionTitle}
                onChange={(event) =>
                  setForm({ ...form, positionTitle: event.target.value })
                }
              />
            </WorkflowField>
            <WorkflowField label="Department" htmlFor="req-department">
              <select
                id="req-department"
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
            <WorkflowField label="Reporting to" htmlFor="req-manager">
              <input
                id="req-manager"
                className={workflowInputClass}
                required
                value={form.reportingTo}
                onChange={(event) =>
                  setForm({ ...form, reportingTo: event.target.value })
                }
              />
            </WorkflowField>
            <WorkflowField label="Openings" htmlFor="req-openings">
              <input
                id="req-openings"
                type="number"
                min="1"
                className={workflowInputClass}
                required
                value={form.numberOfOpenings}
                onChange={(event) =>
                  setForm({ ...form, numberOfOpenings: event.target.value })
                }
              />
            </WorkflowField>
            <WorkflowField label="Employment type" htmlFor="req-type">
              <select
                id="req-type"
                className={workflowSelectClass}
                value={form.employmentType}
                onChange={(event) =>
                  setForm({
                    ...form,
                    employmentType: event.target
                      .value as JobRequisition["employmentType"],
                  })
                }
              >
                <option value="permanent">Permanent</option>
                <option value="contract">Contract</option>
                <option value="intern">Intern</option>
              </select>
            </WorkflowField>
            <WorkflowField label="Experience" htmlFor="req-experience">
              <select
                id="req-experience"
                className={workflowSelectClass}
                value={form.experienceLevel}
                onChange={(event) =>
                  setForm({
                    ...form,
                    experienceLevel: event.target
                      .value as JobRequisition["experienceLevel"],
                  })
                }
              >
                <option value="fresher">Fresher</option>
                <option value="1-3-years">1–3 years</option>
                <option value="3-5-years">3–5 years</option>
                <option value="5-plus-years">5+ years</option>
              </select>
            </WorkflowField>
            <WorkflowField label="Salary from (₹ / month)" htmlFor="req-min">
              <input
                id="req-min"
                type="number"
                min="0"
                className={workflowInputClass}
                required
                value={form.salaryRangeMin}
                onChange={(event) =>
                  setForm({ ...form, salaryRangeMin: event.target.value })
                }
              />
            </WorkflowField>
            <WorkflowField label="Salary to (₹ / month)" htmlFor="req-max">
              <input
                id="req-max"
                type="number"
                min="0"
                className={workflowInputClass}
                required
                value={form.salaryRangeMax}
                onChange={(event) =>
                  setForm({ ...form, salaryRangeMax: event.target.value })
                }
              />
            </WorkflowField>
            <WorkflowField label="Urgency" htmlFor="req-urgency">
              <select
                id="req-urgency"
                className={workflowSelectClass}
                value={form.urgency}
                onChange={(event) =>
                  setForm({
                    ...form,
                    urgency: event.target.value as JobRequisition["urgency"],
                  })
                }
              >
                <option value="immediate">Immediate</option>
                <option value="1-month">Within a month</option>
                <option value="3-months">Within 3 months</option>
              </select>
            </WorkflowField>
          </div>
          <WorkflowField label="Job description" htmlFor="req-description">
            <textarea
              id="req-description"
              className={`${workflowInputClass} h-24 py-2`}
              required
              value={form.jobDescription}
              onChange={(event) =>
                setForm({ ...form, jobDescription: event.target.value })
              }
            />
          </WorkflowField>
          <WorkflowField label="Requirements" htmlFor="req-requirements">
            <textarea
              id="req-requirements"
              className={`${workflowInputClass} h-20 py-2`}
              value={form.requirements}
              onChange={(event) =>
                setForm({ ...form, requirements: event.target.value })
              }
            />
          </WorkflowField>
          <WorkflowFormActions
            pending={createRequisition.isPending}
            submitLabel="Raise requisition"
            onCancel={() => setCreateOpen(false)}
          />
        </form>
      </WorkflowDialog>
    </>
  );
}

export function CandidatesPage() {
  const table = useServerTable();
  const [stage, setStage] = useState("all");
  const query = useHrCandidates({
    ...table.options,
    ...(stage === "all" ? {} : { filters: { currentStage: stage } }),
  });
  const requisitions = useHrRequisitions({ pageSize: 500 });
  const createCandidate = useCreateCandidate();
  const moveCandidate = useMoveCandidate();
  const canManage = usePermission("recruitment:manage");
  const [createOpen, setCreateOpen] = useState(false);
  const [moving, setMoving] = useState<Candidate | null>(null);
  const [nextStage, setNextStage] =
    useState<Candidate["currentStage"]>("screening");
  const [form, setForm] = useState(newCandidate);

  const rows = query.data?.rows ?? [];
  const inInterview = rows.filter((candidate) =>
    ["technical", "hr-round"].includes(candidate.currentStage),
  ).length;
  const offered = rows.filter(
    (candidate) => candidate.currentStage === "offered",
  ).length;

  const tableColumns: ColumnDef<Candidate>[] = [
    ...columns<Candidate>(
      ["candidateNumber", "Candidate"],
      ["fullName", "Name"],
      ["appliedPosition", "Position"],
      ["totalExperience", "Experience (yrs)"],
      moneyColumn<Candidate>("expectedCTC", "Expected CTC"),
      ["applicationSource", "Source"],
      {
        accessorKey: "currentStage",
        header: "Stage",
        cell: ({ row }) => <StatusCell value={row.original.currentStage} />,
      },
    ),
    ...(canManage
      ? [
          {
            id: "actions",
            header: "",
            enableSorting: false,
            meta: { exportable: false },
            cell: ({ row }: { row: { original: Candidate } }) => (
              <div className="flex justify-end">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setMoving(row.original);
                    setNextStage(row.original.currentStage);
                  }}
                >
                  Move
                </Button>
              </div>
            ),
          },
        ]
      : []),
  ];

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    createCandidate.mutate(
      {
        fullName: form.fullName,
        email: form.email,
        mobile: form.mobile,
        appliedPosition: form.appliedPosition,
        requisitionId: form.requisitionId,
        applicationSource: form.applicationSource,
        currentStage: form.currentStage,
        totalExperience: Number(form.totalExperience),
        expectedCTC: form.expectedCTC
          ? toPaise(Number(form.expectedCTC))
          : undefined,
      },
      {
        onSuccess: () => {
          toast.success("Candidate added");
          setCreateOpen(false);
          setForm(newCandidate);
        },
        onError: (error) =>
          toast.error(
            error instanceof Error ? error.message : "Could not add candidate",
          ),
      },
    );
  }

  return (
    <>
      <ListScreen
        title="Candidates"
        description="Applicant pipeline from application through offer."
        action={{
          label: "Add candidate",
          permission: "recruitment:manage",
          onClick: () => setCreateOpen(true),
        }}
        query={query}
        table={table}
        columns={tableColumns}
      >
        <div className="space-y-4">
          <HrStatGrid
            items={[
              { label: "Candidates", value: query.data?.total ?? 0 },
              { label: "In interview", value: inInterview },
              { label: "Offered", value: offered },
              {
                label: "Rejected",
                value: rows.filter((item) => item.currentStage === "rejected")
                  .length,
              },
            ]}
          />
          <label className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted-foreground">Pipeline stage</span>
            <select
              className={`${workflowSelectClass} w-52`}
              value={stage}
              onChange={(event) => setStage(event.target.value)}
            >
              <option value="all">All stages</option>
              {candidateStages.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
        </div>
      </ListScreen>

      <WorkflowDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Add candidate"
        description="Record an application against an open requisition."
      >
        <form className="space-y-4" onSubmit={submit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <WorkflowField label="Full name" htmlFor="can-name">
              <input
                id="can-name"
                className={workflowInputClass}
                required
                value={form.fullName}
                onChange={(event) =>
                  setForm({ ...form, fullName: event.target.value })
                }
              />
            </WorkflowField>
            <WorkflowField label="Email" htmlFor="can-email">
              <input
                id="can-email"
                type="email"
                className={workflowInputClass}
                required
                value={form.email}
                onChange={(event) =>
                  setForm({ ...form, email: event.target.value })
                }
              />
            </WorkflowField>
            <WorkflowField label="Mobile" htmlFor="can-mobile">
              <input
                id="can-mobile"
                className={workflowInputClass}
                required
                value={form.mobile}
                onChange={(event) =>
                  setForm({ ...form, mobile: event.target.value })
                }
              />
            </WorkflowField>
            <WorkflowField label="Applied position" htmlFor="can-position">
              <input
                id="can-position"
                className={workflowInputClass}
                required
                value={form.appliedPosition}
                onChange={(event) =>
                  setForm({ ...form, appliedPosition: event.target.value })
                }
              />
            </WorkflowField>
            <WorkflowField label="Requisition" htmlFor="can-requisition">
              <select
                id="can-requisition"
                className={workflowSelectClass}
                required
                value={form.requisitionId}
                onChange={(event) =>
                  setForm({ ...form, requisitionId: event.target.value })
                }
              >
                <option value="">Select requisition</option>
                {(requisitions.data?.rows ?? []).map((requisition) => (
                  <option key={requisition.id} value={requisition.id}>
                    {requisition.requisitionNumber} ·{" "}
                    {requisition.positionTitle}
                  </option>
                ))}
              </select>
            </WorkflowField>
            <WorkflowField label="Source" htmlFor="can-source">
              <select
                id="can-source"
                className={workflowSelectClass}
                value={form.applicationSource}
                onChange={(event) =>
                  setForm({
                    ...form,
                    applicationSource: event.target
                      .value as Candidate["applicationSource"],
                  })
                }
              >
                <option value="website">Website</option>
                <option value="job-portal">Job portal</option>
                <option value="referral">Referral</option>
                <option value="walk-in">Walk-in</option>
                <option value="recruitment-agency">Agency</option>
                <option value="campus-placement">Campus</option>
              </select>
            </WorkflowField>
            <WorkflowField label="Experience (years)" htmlFor="can-exp">
              <input
                id="can-exp"
                type="number"
                min="0"
                className={workflowInputClass}
                value={form.totalExperience}
                onChange={(event) =>
                  setForm({ ...form, totalExperience: event.target.value })
                }
              />
            </WorkflowField>
            <WorkflowField label="Expected CTC (₹ / month)" htmlFor="can-ctc">
              <input
                id="can-ctc"
                type="number"
                min="0"
                className={workflowInputClass}
                value={form.expectedCTC}
                onChange={(event) =>
                  setForm({ ...form, expectedCTC: event.target.value })
                }
              />
            </WorkflowField>
          </div>
          <WorkflowFormActions
            pending={createCandidate.isPending}
            submitLabel="Add candidate"
            onCancel={() => setCreateOpen(false)}
          />
        </form>
      </WorkflowDialog>

      <WorkflowDialog
        open={Boolean(moving)}
        onOpenChange={(open) => !open && setMoving(null)}
        title={moving ? `Move ${moving.fullName}` : "Move candidate"}
        description="Update the candidate's position in the pipeline."
      >
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!moving) return;
            moveCandidate.mutate(
              { id: moving.id, stage: nextStage },
              {
                onSuccess: () => {
                  toast.success("Candidate stage updated");
                  setMoving(null);
                },
                onError: (error) =>
                  toast.error(
                    error instanceof Error
                      ? error.message
                      : "Could not update candidate",
                  ),
              },
            );
          }}
        >
          <WorkflowField label="Pipeline stage" htmlFor="can-stage">
            <select
              id="can-stage"
              className={workflowSelectClass}
              value={nextStage}
              onChange={(event) =>
                setNextStage(event.target.value as Candidate["currentStage"])
              }
            >
              {candidateStages.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </WorkflowField>
          <WorkflowFormActions
            pending={moveCandidate.isPending}
            submitLabel="Update stage"
            onCancel={() => setMoving(null)}
          />
        </form>
      </WorkflowDialog>
    </>
  );
}

export function OnboardingPage() {
  const table = useServerTable();
  const query = useHrOnboarding(table.options);
  const completeTask = useCompleteOnboardingTask();
  const canManage = usePermission("recruitment:manage");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const rows = query.data?.rows ?? [];
  const selected = rows.find((item) => item.id === selectedId) ?? null;
  const completed = rows.filter((item) => item.status === "completed").length;
  const inProgress = rows.filter(
    (item) => item.status === "in-progress",
  ).length;

  const tableColumns: ColumnDef<OnboardingChecklist>[] = [
    ...columns<OnboardingChecklist>(
      ["employeeName", "Employee"],

      {
        accessorKey: "joiningDate",
        header: "Joining",
        cell: ({ row }) => <DateCell value={row.original.joiningDate} />,
      },
      {
        id: "progress",
        header: "Completion",
        enableSorting: false,
        cell: ({ row }) => (
          <ProgressBar value={row.original.completionPercent} />
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <StatusCell value={row.original.status} />,
      },
    ),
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
            Tasks
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <ListScreen
        title="Onboarding"
        description="Joining checklists and the tasks that make a new employee productive."
        query={query}
        table={table}
        columns={tableColumns}
      >
        <HrStatGrid
          items={[
            { label: "New joiners", value: query.data?.total ?? 0 },
            { label: "Completed", value: completed },
            { label: "In progress", value: inProgress },
            {
              label: "Pending",
              value: rows.filter((item) => item.status === "pending").length,
            },
          ]}
        />
      </ListScreen>

      <WorkflowDialog
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelectedId(null)}
        title={
          selected ? `Onboarding · ${selected.employeeName}` : "Onboarding"
        }
        description={
          selected
            ? `Joining ${selected.joiningDate} · ${selected.completionPercent}% complete`
            : undefined
        }
      >
        {selected ? (
          <div className="space-y-5">
            <ProgressBar value={selected.completionPercent} />
            <ul className="space-y-2">
              {selected.tasks.map((task) => (
                <li
                  key={task.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{task.title}</p>
                    <p className="text-muted-foreground text-xs">
                      {task.category} · {task.assignedTo} · due {task.dueDate}
                    </p>
                  </div>
                  {task.status === "completed" ? (
                    <StatusCell value="completed" />
                  ) : canManage ? (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={completeTask.isPending}
                      onClick={() =>
                        completeTask.mutate(
                          { checklistId: selected.id, taskId: task.id },
                          {
                            onSuccess: () => toast.success("Task completed"),
                            onError: (error) =>
                              toast.error(
                                error instanceof Error
                                  ? error.message
                                  : "Could not complete task",
                              ),
                          },
                        )
                      }
                    >
                      Mark done
                    </Button>
                  ) : (
                    <StatusCell value={task.status} />
                  )}
                </li>
              ))}
            </ul>
            <DetailList>
              <Detail label="Checklist status">
                <StatusCell value={selected.status} />
              </Detail>
              <Detail label="Joining date">
                <DateCell value={selected.joiningDate} />
              </Detail>
            </DetailList>
          </div>
        ) : null}
      </WorkflowDialog>
    </>
  );
}
