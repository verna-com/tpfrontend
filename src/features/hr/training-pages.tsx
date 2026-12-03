"use client";

import { useState, type FormEvent } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import { Badge, Button } from "@/components/ui/primitives";
import { ListScreen, useServerTable } from "@/components/shared/module-screen";
import {
  WorkflowDialog,
  WorkflowField,
  WorkflowFormActions,
  workflowInputClass,
  workflowSelectClass,
} from "@/components/shared/workflow-form";
import { usePermission } from "@/components/shared/can";
import { DateCell, HrStatGrid, StatusCell } from "@/features/hr/hr-shared";
import {
  useCompleteTrainingSession,
  useCreateTrainingProgram,
  useHrCertifications,
  useHrTrainingPrograms,
  useHrTrainingSessions,
  useScheduleTrainingSession,
} from "@/hooks/use-hr";
import type {
  TrainingCertification,
  TrainingProgram,
  TrainingSession,
} from "@/types/employee-management";

const newProgram = {
  name: "",
  trainingType: "product" as TrainingProgram["trainingType"],
  mode: "classroom" as TrainingProgram["mode"],
  durationHours: "2",
  trainerName: "",
  trainerType: "internal" as TrainingProgram["trainerType"],
  mandatory: false,
  certificationProvided: false,
};

const newSession = {
  trainingProgramId: "",
  sessionDate: new Date().toISOString().slice(0, 10),
  startTime: "10:00",
  endTime: "13:00",
  venue: "",
  maxParticipants: "15",
};

export function TrainingCatalogPage() {
  const table = useServerTable();
  const query = useHrTrainingPrograms(table.options);
  const createProgram = useCreateTrainingProgram();
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(newProgram);
  const rows = query.data?.rows ?? [];

  const tableColumns: ColumnDef<TrainingProgram>[] = [
    { accessorKey: "code", header: "Code" },
    { accessorKey: "name", header: "Program" },
    {
      accessorKey: "trainingType",
      header: "Type",
      cell: ({ row }) => <StatusCell value={row.original.trainingType} />,
    },
    {
      accessorKey: "mode",
      header: "Mode",
      cell: ({ row }) => <StatusCell value={row.original.mode} />,
    },
    { accessorKey: "durationHours", header: "Hours" },
    { accessorKey: "trainerName", header: "Trainer" },
    {
      accessorKey: "mandatory",
      header: "Mandatory",
      cell: ({ row }) => (
        <Badge variant={row.original.mandatory ? "warning" : "outline"}>
          {row.original.mandatory ? "Mandatory" : "Optional"}
        </Badge>
      ),
    },
    {
      accessorKey: "certificationProvided",
      header: "Certificate",
      cell: ({ row }) => (
        <Badge
          variant={row.original.certificationProvided ? "info" : "outline"}
        >
          {row.original.certificationProvided ? "Issued" : "None"}
        </Badge>
      ),
    },
  ];

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    createProgram.mutate(
      {
        name: form.name,
        trainingType: form.trainingType,
        mode: form.mode,
        durationHours: Number(form.durationHours),
        trainerName: form.trainerName,
        trainerType: form.trainerType,
        mandatory: form.mandatory,
        certificationProvided: form.certificationProvided,
      },
      {
        onSuccess: () => {
          toast.success("Training program added");
          setCreateOpen(false);
          setForm(newProgram);
        },
        onError: (error) =>
          toast.error(
            error instanceof Error
              ? error.message
              : "Could not add training program",
          ),
      },
    );
  }

  return (
    <>
      <ListScreen
        title="Training catalog"
        description="Induction, compliance, product and leadership programs."
        action={{
          label: "Add program",
          permission: "training:manage",
          onClick: () => setCreateOpen(true),
        }}
        query={query}
        table={table}
        columns={tableColumns}
      >
        <HrStatGrid
          items={[
            { label: "Programs", value: query.data?.total ?? 0 },
            {
              label: "Mandatory",
              value: rows.filter((program) => program.mandatory).length,
            },
            {
              label: "Certified",
              value: rows.filter((program) => program.certificationProvided)
                .length,
            },
            {
              label: "Training hours",
              value: rows.reduce(
                (sum, program) => sum + program.durationHours,
                0,
              ),
            },
          ]}
        />
      </ListScreen>

      <WorkflowDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Add training program"
        description="Programs can be scheduled on the training calendar."
      >
        <form className="space-y-4" onSubmit={submit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <WorkflowField label="Program name" htmlFor="trn-name">
              <input
                id="trn-name"
                className={workflowInputClass}
                required
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
              />
            </WorkflowField>
            <WorkflowField label="Trainer" htmlFor="trn-trainer">
              <input
                id="trn-trainer"
                className={workflowInputClass}
                required
                value={form.trainerName}
                onChange={(event) =>
                  setForm({ ...form, trainerName: event.target.value })
                }
              />
            </WorkflowField>
            <WorkflowField label="Type" htmlFor="trn-type">
              <select
                id="trn-type"
                className={workflowSelectClass}
                value={form.trainingType}
                onChange={(event) =>
                  setForm({
                    ...form,
                    trainingType: event.target
                      .value as TrainingProgram["trainingType"],
                  })
                }
              >
                <option value="induction">Induction</option>
                <option value="compliance">Compliance</option>
                <option value="product">Product</option>
                <option value="leadership">Leadership</option>
                <option value="safety">Safety</option>
                <option value="skill">Skill</option>
              </select>
            </WorkflowField>
            <WorkflowField label="Mode" htmlFor="trn-mode">
              <select
                id="trn-mode"
                className={workflowSelectClass}
                value={form.mode}
                onChange={(event) =>
                  setForm({
                    ...form,
                    mode: event.target.value as TrainingProgram["mode"],
                  })
                }
              >
                <option value="classroom">Classroom</option>
                <option value="online">Online</option>
                <option value="workshop">Workshop</option>
                <option value="on-the-job">On the job</option>
              </select>
            </WorkflowField>
            <WorkflowField label="Duration (hours)" htmlFor="trn-hours">
              <input
                id="trn-hours"
                type="number"
                min="0.5"
                step="0.5"
                className={workflowInputClass}
                value={form.durationHours}
                onChange={(event) =>
                  setForm({ ...form, durationHours: event.target.value })
                }
              />
            </WorkflowField>
            <WorkflowField label="Trainer type" htmlFor="trn-trainer-type">
              <select
                id="trn-trainer-type"
                className={workflowSelectClass}
                value={form.trainerType}
                onChange={(event) =>
                  setForm({
                    ...form,
                    trainerType: event.target
                      .value as TrainingProgram["trainerType"],
                  })
                }
              >
                <option value="internal">Internal</option>
                <option value="external">External</option>
              </select>
            </WorkflowField>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.mandatory}
              onChange={(event) =>
                setForm({ ...form, mandatory: event.target.checked })
              }
            />
            Mandatory for the target audience
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.certificationProvided}
              onChange={(event) =>
                setForm({
                  ...form,
                  certificationProvided: event.target.checked,
                })
              }
            />
            Issues a certificate
          </label>
          <WorkflowFormActions
            pending={createProgram.isPending}
            submitLabel="Add program"
            onCancel={() => setCreateOpen(false)}
          />
        </form>
      </WorkflowDialog>
    </>
  );
}

export function TrainingCalendarPage() {
  const table = useServerTable();
  const query = useHrTrainingSessions(table.options);
  const programs = useHrTrainingPrograms({ pageSize: 500 });
  const scheduleSession = useScheduleTrainingSession();
  const completeSession = useCompleteTrainingSession();
  const canManage = usePermission("training:manage");
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(newSession);
  const rows = query.data?.rows ?? [];
  const seats = rows.reduce((sum, session) => sum + session.enrolledCount, 0);

  const tableColumns: ColumnDef<TrainingSession>[] = [
    { accessorKey: "sessionCode", header: "Session" },
    { accessorKey: "trainingProgramName", header: "Program" },
    {
      accessorKey: "sessionDate",
      header: "Date",
      cell: ({ row }) => <DateCell value={row.original.sessionDate} />,
    },
    {
      id: "time",
      header: "Time",
      enableSorting: false,
      cell: ({ row }) => `${row.original.startTime}–${row.original.endTime}`,
    },
    {
      id: "venue",
      header: "Venue",
      enableSorting: false,
      cell: ({ row }) => row.original.venue ?? "Online",
    },
    { accessorKey: "trainerName", header: "Trainer" },
    {
      id: "seats",
      header: "Enrolled",
      enableSorting: false,
      cell: ({ row }) =>
        `${row.original.enrolledCount}/${row.original.maxParticipants ?? "—"}`,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusCell value={row.original.status} />,
    },
    ...(canManage
      ? [
          {
            id: "actions",
            header: "",
            enableSorting: false,
            meta: { exportable: false },
            cell: ({ row }: { row: { original: TrainingSession } }) => (
              <div className="flex justify-end">
                {row.original.status === "scheduled" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={completeSession.isPending}
                    onClick={() =>
                      completeSession.mutate(row.original.id, {
                        onSuccess: () =>
                          toast.success("Session marked completed"),
                        onError: (error) =>
                          toast.error(
                            error instanceof Error
                              ? error.message
                              : "Could not complete session",
                          ),
                      })
                    }
                  >
                    Complete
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
    scheduleSession.mutate(
      {
        trainingProgramId: form.trainingProgramId,
        sessionDate: form.sessionDate,
        startTime: form.startTime,
        endTime: form.endTime,
        venue: form.venue,
        maxParticipants: Number(form.maxParticipants),
      },
      {
        onSuccess: () => {
          toast.success("Training session scheduled");
          setCreateOpen(false);
          setForm(newSession);
        },
        onError: (error) =>
          toast.error(
            error instanceof Error
              ? error.message
              : "Could not schedule session",
          ),
      },
    );
  }

  return (
    <>
      <ListScreen
        title="Training calendar"
        description="Scheduled sessions, venues, trainers and enrolment."
        action={{
          label: "Schedule session",
          permission: "training:manage",
          onClick: () => setCreateOpen(true),
        }}
        query={query}
        table={table}
        columns={tableColumns}
      >
        <HrStatGrid
          items={[
            { label: "Sessions", value: query.data?.total ?? 0 },
            {
              label: "Scheduled",
              value: rows.filter((session) => session.status === "scheduled")
                .length,
            },
            { label: "Seats enrolled", value: seats },
            {
              label: "Completed",
              value: rows.filter((session) => session.status === "completed")
                .length,
            },
          ]}
        />
      </ListScreen>

      <WorkflowDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Schedule training session"
        description="Publishes a dated session to the calendar."
      >
        <form className="space-y-4" onSubmit={submit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <WorkflowField label="Program" htmlFor="trs-program">
              <select
                id="trs-program"
                className={workflowSelectClass}
                required
                value={form.trainingProgramId}
                onChange={(event) =>
                  setForm({ ...form, trainingProgramId: event.target.value })
                }
              >
                <option value="">Select program</option>
                {(programs.data?.rows ?? []).map((program) => (
                  <option key={program.id} value={program.id}>
                    {program.code} · {program.name}
                  </option>
                ))}
              </select>
            </WorkflowField>
            <WorkflowField label="Date" htmlFor="trs-date">
              <input
                id="trs-date"
                type="date"
                className={workflowInputClass}
                required
                value={form.sessionDate}
                onChange={(event) =>
                  setForm({ ...form, sessionDate: event.target.value })
                }
              />
            </WorkflowField>
            <WorkflowField label="Start time" htmlFor="trs-start">
              <input
                id="trs-start"
                type="time"
                className={workflowInputClass}
                required
                value={form.startTime}
                onChange={(event) =>
                  setForm({ ...form, startTime: event.target.value })
                }
              />
            </WorkflowField>
            <WorkflowField label="End time" htmlFor="trs-end">
              <input
                id="trs-end"
                type="time"
                className={workflowInputClass}
                required
                value={form.endTime}
                onChange={(event) =>
                  setForm({ ...form, endTime: event.target.value })
                }
              />
            </WorkflowField>
            <WorkflowField label="Venue" htmlFor="trs-venue">
              <input
                id="trs-venue"
                className={workflowInputClass}
                required
                value={form.venue}
                onChange={(event) =>
                  setForm({ ...form, venue: event.target.value })
                }
              />
            </WorkflowField>
            <WorkflowField label="Maximum participants" htmlFor="trs-max">
              <input
                id="trs-max"
                type="number"
                min="1"
                className={workflowInputClass}
                value={form.maxParticipants}
                onChange={(event) =>
                  setForm({ ...form, maxParticipants: event.target.value })
                }
              />
            </WorkflowField>
          </div>
          <WorkflowFormActions
            pending={scheduleSession.isPending}
            submitLabel="Schedule session"
            onCancel={() => setCreateOpen(false)}
          />
        </form>
      </WorkflowDialog>
    </>
  );
}

export function CertificationsPage() {
  const table = useServerTable();
  const query = useHrCertifications(table.options);
  const rows = query.data?.rows ?? [];

  const tableColumns: ColumnDef<TrainingCertification>[] = [
    { accessorKey: "employeeCode", header: "Code" },
    { accessorKey: "employeeName", header: "Employee" },
    { accessorKey: "programName", header: "Program" },
    { accessorKey: "certificateNumber", header: "Certificate no." },
    {
      accessorKey: "issuedAt",
      header: "Issued",
      cell: ({ row }) => <DateCell value={row.original.issuedAt} />,
    },
    {
      accessorKey: "validUntil",
      header: "Valid until",
      cell: ({ row }) => <DateCell value={row.original.validUntil} />,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusCell value={row.original.status} />,
    },
  ];

  return (
    <ListScreen
      title="Certifications"
      description="Training certificates and their validity across employees."
      query={query}
      table={table}
      columns={tableColumns}
    >
      <HrStatGrid
        items={[
          { label: "Certificates", value: query.data?.total ?? 0 },
          {
            label: "Active",
            value: rows.filter((item) => item.status === "active").length,
          },
          {
            label: "Expiring soon",
            value: rows.filter((item) => item.status === "expiring").length,
          },
          {
            label: "Expired",
            value: rows.filter((item) => item.status === "expired").length,
          },
        ]}
      />
    </ListScreen>
  );
}
