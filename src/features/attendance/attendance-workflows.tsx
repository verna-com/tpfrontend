"use client";
import { useState } from "react";
import { toast } from "sonner";
import {
  WorkflowDialog,
  WorkflowError,
  WorkflowField,
  WorkflowFormActions,
  workflowInputClass,
  workflowSelectClass,
} from "@/components/shared/workflow-form";
import {
  EmployeeSelect,
  useEmployeeMap,
} from "@/features/attendance/attendance-shared";
import {
  useApplyCompOff,
  useApplyLeave,
  useApplyPermission,
  useCreateHoliday,
  useRecordPunch,
  useUpdateHoliday,
} from "@/hooks/use-attendance";
import { useEffectiveDemoUser } from "@/hooks/use-org-context";
import { useQueryScope } from "@/hooks/use-query-scope";
import { formatMinutes, minutesBetween } from "@/services/attendance-engine";
import type { Holiday, LeaveDurationType, LeaveType } from "@/types/attendance";

/** PDF §4: one day, half day or more-than-one-day leave application. */
export function LeaveApplyDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { user } = useEffectiveDemoUser();
  const [employeeId, setEmployeeId] = useState(user?.id ?? "");
  const [leaveType, setLeaveType] = useState<LeaveType>("casual");
  const [durationType, setDurationType] =
    useState<LeaveDurationType>("one-day");
  const [leaveDate, setLeaveDate] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [reason, setReason] = useState("");
  const [attachmentName, setAttachmentName] = useState("");

  const apply = useApplyLeave(() => {
    toast.success("Leave request submitted for approval");
    onOpenChange(false);
  });

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    apply.mutate({
      employeeId,
      leaveType,
      durationType,
      ...(durationType === "multi-day" ? { fromDate, toDate } : { leaveDate }),
      reason,
      ...(attachmentName ? { attachmentName } : {}),
    });
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Apply for leave"
      description="Holidays and weekly offs (Sunday) are not counted as leave days."
      className="max-w-xl"
    >
      <form className="space-y-5" onSubmit={submit}>
        <WorkflowField label="Employee" htmlFor="leave-employee">
          <EmployeeSelect
            id="leave-employee"
            value={employeeId}
            onChange={setEmployeeId}
          />
        </WorkflowField>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Leave type" htmlFor="leave-type">
            <select
              id="leave-type"
              className={workflowSelectClass}
              value={leaveType}
              onChange={(event) =>
                setLeaveType(event.target.value as LeaveType)
              }
            >
              <option value="casual">Casual</option>
              <option value="sick">Sick</option>
              <option value="earned">Earned</option>
              <option value="unpaid">Unpaid</option>
            </select>
          </WorkflowField>
          <WorkflowField label="Duration" htmlFor="leave-duration">
            <select
              id="leave-duration"
              className={workflowSelectClass}
              value={durationType}
              onChange={(event) =>
                setDurationType(event.target.value as LeaveDurationType)
              }
            >
              <option value="one-day">One day</option>
              <option value="half-day">Half day</option>
              <option value="multi-day">More than one day</option>
            </select>
          </WorkflowField>
        </div>
        {durationType === "multi-day" ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <WorkflowField label="From date" htmlFor="leave-from">
              <input
                id="leave-from"
                type="date"
                className={workflowInputClass}
                value={fromDate}
                required
                onChange={(event) => setFromDate(event.target.value)}
              />
            </WorkflowField>
            <WorkflowField label="To date" htmlFor="leave-to">
              <input
                id="leave-to"
                type="date"
                className={workflowInputClass}
                value={toDate}
                required
                onChange={(event) => setToDate(event.target.value)}
              />
            </WorkflowField>
          </div>
        ) : (
          <WorkflowField label="Leave date" htmlFor="leave-date">
            <input
              id="leave-date"
              type="date"
              className={workflowInputClass}
              value={leaveDate}
              required
              onChange={(event) => setLeaveDate(event.target.value)}
            />
          </WorkflowField>
        )}
        <WorkflowField label="Reason" htmlFor="leave-reason">
          <textarea
            id="leave-reason"
            className={`${workflowInputClass} h-20 py-2`}
            value={reason}
            required
            onChange={(event) => setReason(event.target.value)}
          />
        </WorkflowField>
        <WorkflowField
          label="Supporting document (optional)"
          htmlFor="leave-attachment"
          hint="Stored by file name in this prototype."
        >
          <input
            id="leave-attachment"
            type="file"
            className="text-sm"
            onChange={(event) =>
              setAttachmentName(event.target.files?.[0]?.name ?? "")
            }
          />
        </WorkflowField>
        <WorkflowError error={apply.error} onRetry={apply.retry} />
        <WorkflowFormActions
          pending={apply.isPending}
          submitLabel="Submit leave request"
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}

/** PDF §5: short-time permission; duration derived from the time range. */
export function PermissionApplyDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { user } = useEffectiveDemoUser();
  const [employeeId, setEmployeeId] = useState(user?.id ?? "");
  const [date, setDate] = useState("");
  const [fromTime, setFromTime] = useState("14:00");
  const [toTime, setToTime] = useState("16:00");
  const [unpaid, setUnpaid] = useState(true);
  const [reason, setReason] = useState("");

  const minutes =
    date && fromTime && toTime
      ? minutesBetween(`${date}T${fromTime}:00`, `${date}T${toTime}:00`)
      : 0;

  const apply = useApplyPermission(() => {
    toast.success("Permission request submitted for approval");
    onOpenChange(false);
  });

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    apply.mutate({ employeeId, date, fromTime, toTime, unpaid, reason });
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Apply for permission"
      description="Short absence during working hours. Approved unpaid time is deducted from effective time."
      className="max-w-xl"
    >
      <form className="space-y-5" onSubmit={submit}>
        <WorkflowField label="Employee" htmlFor="perm-employee">
          <EmployeeSelect
            id="perm-employee"
            value={employeeId}
            onChange={setEmployeeId}
          />
        </WorkflowField>
        <div className="grid gap-3 sm:grid-cols-3">
          <WorkflowField label="Date" htmlFor="perm-date">
            <input
              id="perm-date"
              type="date"
              className={workflowInputClass}
              value={date}
              required
              onChange={(event) => setDate(event.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="From time" htmlFor="perm-from">
            <input
              id="perm-from"
              type="time"
              className={workflowInputClass}
              value={fromTime}
              required
              onChange={(event) => setFromTime(event.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="To time" htmlFor="perm-to">
            <input
              id="perm-to"
              type="time"
              className={workflowInputClass}
              value={toTime}
              required
              onChange={(event) => setToTime(event.target.value)}
            />
          </WorkflowField>
        </div>
        <p className="text-muted-foreground text-sm">
          Duration:{" "}
          <strong className="text-foreground">
            {minutes > 0 ? formatMinutes(minutes) : "—"}
          </strong>
        </p>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={unpaid}
            onChange={(event) => setUnpaid(event.target.checked)}
          />
          Unpaid permission (deduct from effective time)
        </label>
        <WorkflowField label="Reason" htmlFor="perm-reason">
          <textarea
            id="perm-reason"
            className={`${workflowInputClass} h-20 py-2`}
            value={reason}
            required
            onChange={(event) => setReason(event.target.value)}
          />
        </WorkflowField>
        <WorkflowError error={apply.error} onRetry={apply.retry} />
        <WorkflowFormActions
          pending={apply.isPending}
          submitLabel="Submit permission request"
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}

/** PDF §6: compensatory off, kept separate from normal leave. */
export function CompOffApplyDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { user } = useEffectiveDemoUser();
  const [employeeId, setEmployeeId] = useState(user?.id ?? "");
  const [date, setDate] = useState("");
  const [dayType, setDayType] = useState<"full-day" | "half-day">("full-day");
  const [reason, setReason] = useState("");

  const apply = useApplyCompOff(() => {
    toast.success("Comp-off request submitted for approval");
    onOpenChange(false);
  });

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    apply.mutate({ employeeId, date, dayType, reason });
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Apply for comp-off"
      description="Compensatory off for work on a holiday or weekly off. Not counted against leave balance."
      className="max-w-xl"
    >
      <form className="space-y-5" onSubmit={submit}>
        <WorkflowField label="Employee" htmlFor="comp-employee">
          <EmployeeSelect
            id="comp-employee"
            value={employeeId}
            onChange={setEmployeeId}
          />
        </WorkflowField>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Comp-off date" htmlFor="comp-date">
            <input
              id="comp-date"
              type="date"
              className={workflowInputClass}
              value={date}
              required
              onChange={(event) => setDate(event.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Day type" htmlFor="comp-day-type">
            <select
              id="comp-day-type"
              className={workflowSelectClass}
              value={dayType}
              onChange={(event) =>
                setDayType(event.target.value as "full-day" | "half-day")
              }
            >
              <option value="full-day">Full day</option>
              <option value="half-day">Half day</option>
            </select>
          </WorkflowField>
        </div>
        <WorkflowField
          label="Reason"
          htmlFor="comp-reason"
          hint="Mention the holiday or weekly off worked."
        >
          <textarea
            id="comp-reason"
            className={`${workflowInputClass} h-20 py-2`}
            value={reason}
            required
            onChange={(event) => setReason(event.target.value)}
          />
        </WorkflowField>
        <WorkflowError error={apply.error} onRetry={apply.retry} />
        <WorkflowFormActions
          pending={apply.isPending}
          submitLabel="Submit comp-off request"
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}

/** Simulated biometric device feed (PDF §2): first punch in, next out. */
export function PunchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const employees = useEmployeeMap();
  const [employeeId, setEmployeeId] = useState("");
  const [punchedAt, setPunchedAt] = useState("");
  const employee = employees.get(employeeId);

  const record = useRecordPunch((day) => {
    toast.success(
      day.punchOut
        ? `Punch-out recorded for ${day.employeeName}`
        : `Punch-in recorded for ${day.employeeName}`,
    );
    onOpenChange(false);
  });

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!employee) return;
    record.mutate({
      biometricId: employee.biometricId,
      ...(punchedAt ? { punchedAt: new Date(punchedAt).toISOString() } : {}),
    });
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Simulate biometric punch"
      description="Stands in for the device feed. The first punch of the day is punch-in, the next is punch-out; punches cannot be edited."
      className="max-w-xl"
    >
      <form className="space-y-5" onSubmit={submit}>
        <WorkflowField label="Employee" htmlFor="punch-employee">
          <EmployeeSelect
            id="punch-employee"
            value={employeeId}
            onChange={setEmployeeId}
          />
        </WorkflowField>
        {employee ? (
          <p className="text-muted-foreground text-sm">
            Biometric ID:{" "}
            <strong className="text-foreground">{employee.biometricId}</strong>
          </p>
        ) : null}
        <WorkflowField
          label="Punch time (optional)"
          htmlFor="punch-time"
          hint="Leave empty to use the current time."
        >
          <input
            id="punch-time"
            type="datetime-local"
            className={workflowInputClass}
            value={punchedAt}
            onChange={(event) => setPunchedAt(event.target.value)}
          />
        </WorkflowField>
        <WorkflowError error={record.error} onRetry={record.retry} />
        <WorkflowFormActions
          pending={record.isPending}
          submitLabel="Record punch"
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}

/** PDF §7: public holidays for the year, active or inactive. */
export function HolidayFormDialog({
  open,
  onOpenChange,
  holiday,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  holiday?: Holiday;
}) {
  const { scope } = useQueryScope();
  const [date, setDate] = useState(holiday?.date ?? "");
  const [name, setName] = useState(holiday?.name ?? "");
  const [active, setActive] = useState(holiday?.active ?? true);

  const create = useCreateHoliday(() => {
    toast.success("Holiday added");
    onOpenChange(false);
  });
  const update = useUpdateHoliday(() => {
    toast.success("Holiday updated");
    onOpenChange(false);
  });
  const mutation = holiday ? update : create;

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (holiday) {
      update.mutate({ id: holiday.id, patch: { date, name, active } });
    } else {
      create.mutate({
        date,
        name,
        active,
        year: Number(date.slice(0, 4)),
        type: "public",
        companyId: scope.companyId ?? "company-tp",
      });
    }
  }

  return (
    <WorkflowDialog
      open={open}
      onOpenChange={onOpenChange}
      title={holiday ? "Edit holiday" : "Add holiday"}
      description="Public holidays only. Inactive holidays are ignored by leave counting."
      className="max-w-xl"
    >
      <form className="space-y-5" onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-2">
          <WorkflowField label="Date" htmlFor="holiday-date">
            <input
              id="holiday-date"
              type="date"
              className={workflowInputClass}
              value={date}
              required
              onChange={(event) => setDate(event.target.value)}
            />
          </WorkflowField>
          <WorkflowField label="Holiday name" htmlFor="holiday-name">
            <input
              id="holiday-name"
              className={workflowInputClass}
              value={name}
              required
              placeholder="e.g. Kerala Piravi"
              onChange={(event) => setName(event.target.value)}
            />
          </WorkflowField>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={active}
            onChange={(event) => setActive(event.target.checked)}
          />
          Active (counted in leave and working-day calculations)
        </label>
        <WorkflowError error={mutation.error} />
        <WorkflowFormActions
          pending={mutation.isPending}
          submitLabel={holiday ? "Save holiday" : "Add holiday"}
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </WorkflowDialog>
  );
}
