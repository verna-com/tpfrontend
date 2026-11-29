"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useIdempotentMutation } from "@/hooks/use-idempotent-mutation";
import {
  useListQuery,
  useQueryScope,
  type ListOptions,
} from "@/hooks/use-query-scope";
import { services } from "@/services/registry";
import type {
  AttendanceDay,
  AttendanceDecisionRequest,
  CompOffApplyRequest,
  CompOffRequest,
  Holiday,
  LeaveApplyRequest,
  LeaveRequest,
  PermissionApplyRequest,
  PermissionRequest,
  PunchRequest,
} from "@/types/attendance";

const { attendance } = services;
const attendanceKeys = ["attendance"];

export const useAttendanceEmployees = (options: ListOptions = {}) =>
  useListQuery("attendance", "employees", attendance.employees, options);
export const useAttendanceDays = (options: ListOptions = {}) =>
  useListQuery("attendance", "days", attendance.days, options);
export const useAttendancePunches = (options: ListOptions = {}) =>
  useListQuery("attendance", "punches", attendance.punches, options);
export const useLeaveRequests = (options: ListOptions = {}) =>
  useListQuery("attendance", "leaves", attendance.leaves, options);
export const usePermissionRequests = (options: ListOptions = {}) =>
  useListQuery("attendance", "permissions", attendance.permissions, options);
export const useCompOffRequests = (options: ListOptions = {}) =>
  useListQuery("attendance", "comp-offs", attendance.compOffs, options);
export const useHolidays = (options: ListOptions = {}) =>
  useListQuery("attendance", "holidays", attendance.holidays, options);

export function useRecordPunch(onSuccess?: (day: AttendanceDay) => void) {
  return useIdempotentMutation<AttendanceDay, PunchRequest>(
    "attendance.punches.record",
    (request, scope, options) =>
      attendance.punches.record(request, scope, options),
    { invalidate: attendanceKeys, onSuccess },
  );
}

export function useApplyLeave(onSuccess?: (leave: LeaveRequest) => void) {
  return useIdempotentMutation<LeaveRequest, LeaveApplyRequest>(
    "attendance.leaves.apply",
    (request, scope, options) =>
      attendance.leaves.apply(request, scope, options),
    { invalidate: attendanceKeys, onSuccess },
  );
}

export function useDecideLeave(onSuccess?: (leave: LeaveRequest) => void) {
  return useIdempotentMutation<
    LeaveRequest,
    { id: string; request: AttendanceDecisionRequest }
  >(
    "attendance.leaves.decide",
    ({ id, request }, scope, options) =>
      attendance.leaves.decide(id, request, scope, options),
    { invalidate: attendanceKeys, onSuccess },
  );
}

export function useApplyPermission(
  onSuccess?: (permission: PermissionRequest) => void,
) {
  return useIdempotentMutation<PermissionRequest, PermissionApplyRequest>(
    "attendance.permissions.apply",
    (request, scope, options) =>
      attendance.permissions.apply(request, scope, options),
    { invalidate: attendanceKeys, onSuccess },
  );
}

export function useDecidePermission(
  onSuccess?: (permission: PermissionRequest) => void,
) {
  return useIdempotentMutation<
    PermissionRequest,
    { id: string; request: AttendanceDecisionRequest }
  >(
    "attendance.permissions.decide",
    ({ id, request }, scope, options) =>
      attendance.permissions.decide(id, request, scope, options),
    { invalidate: attendanceKeys, onSuccess },
  );
}

export function useApplyCompOff(onSuccess?: (comp: CompOffRequest) => void) {
  return useIdempotentMutation<CompOffRequest, CompOffApplyRequest>(
    "attendance.comp-offs.apply",
    (request, scope, options) =>
      attendance.compOffs.apply(request, scope, options),
    { invalidate: attendanceKeys, onSuccess },
  );
}

export function useDecideCompOff(onSuccess?: (comp: CompOffRequest) => void) {
  return useIdempotentMutation<
    CompOffRequest,
    { id: string; request: AttendanceDecisionRequest }
  >(
    "attendance.comp-offs.decide",
    ({ id, request }, scope, options) =>
      attendance.compOffs.decide(id, request, scope, options),
    { invalidate: attendanceKeys, onSuccess },
  );
}

export function useCreateHoliday(onSuccess?: (holiday: Holiday) => void) {
  const client = useQueryClient();
  const { scope } = useQueryScope();
  return useMutation({
    mutationFn: (data: Omit<Holiday, "id">) =>
      attendance.holidays.create(data, scope),
    onSuccess: (data) => {
      void client.invalidateQueries({ queryKey: attendanceKeys });
      onSuccess?.(data);
    },
  });
}

export function useUpdateHoliday(onSuccess?: (holiday: Holiday) => void) {
  const client = useQueryClient();
  const { scope } = useQueryScope();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Holiday> }) =>
      attendance.holidays.update(id, patch, scope),
    onSuccess: (data) => {
      void client.invalidateQueries({ queryKey: attendanceKeys });
      onSuccess?.(data);
    },
  });
}

export function useDeleteHoliday(onSuccess?: () => void) {
  const client = useQueryClient();
  const { scope } = useQueryScope();
  return useMutation({
    mutationFn: (id: string) => attendance.holidays.delete(id, scope),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: attendanceKeys });
      onSuccess?.();
    },
  });
}
