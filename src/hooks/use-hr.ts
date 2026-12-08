"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  useListQuery,
  useQueryScope,
  type ListOptions,
} from "@/hooks/use-query-scope";
import {
  hrService,
  type AppraisalReviewInput,
  type NewCandidateInput,
  type NewEmployeeInput,
  type NewProgramInput,
  type NewRequisitionInput,
  type NewSeparationInput,
  type NewSessionInput,
} from "@/services/hr-services";
import { services } from "@/services/registry";
import type {
  Candidate,
  Employee,
  Separation,
} from "@/types/employee-management";

const { hr } = services;
const hrKeys = ["hr"];

export const useHrEmployees = (options: ListOptions = {}) =>
  useListQuery("hr", "employees", hr.employees, options);
const requisitionsPort = { list: hrService.requisitions.list };
const candidatesPort = { list: hrService.candidates.list };
const onboardingPort = { list: hrService.onboarding.list };
const payrollCyclesPort = { list: hrService.payroll.cycles.list };
const payrollRecordsPort = { list: hrService.payroll.records.list };
const structuresPort = { list: hrService.payroll.structures.list };
const appraisalsPort = { list: hrService.appraisals.list };
const programsPort = { list: hrService.programs.list };
const sessionsPort = { list: hrService.sessions.list };
const certificationsPort = { list: hrService.certifications.list };
const separationsPort = { list: hrService.separations.list };

export const useHrRequisitions = (options: ListOptions = {}) =>
  useListQuery("hr", "requisitions", requisitionsPort, options);
export const useHrCandidates = (options: ListOptions = {}) =>
  useListQuery("hr", "candidates", candidatesPort, options);
export const useHrOnboarding = (options: ListOptions = {}) =>
  useListQuery("hr", "onboarding", onboardingPort, options);
export const useHrPayrollCycles = (options: ListOptions = {}) =>
  useListQuery("hr", "payroll-cycles", payrollCyclesPort, options);
export const useHrPayrollRecords = (options: ListOptions = {}) =>
  useListQuery("hr", "payroll-records", payrollRecordsPort, options);
export const useHrSalaryStructures = (options: ListOptions = {}) =>
  useListQuery("hr", "salary-structures", structuresPort, options);
export const useHrAppraisals = (options: ListOptions = {}) =>
  useListQuery("hr", "appraisals", appraisalsPort, options);
export const useHrTrainingPrograms = (options: ListOptions = {}) =>
  useListQuery("hr", "training-programs", programsPort, options);
export const useHrTrainingSessions = (options: ListOptions = {}) =>
  useListQuery("hr", "training-sessions", sessionsPort, options);
export const useHrCertifications = (options: ListOptions = {}) =>
  useListQuery("hr", "certifications", certificationsPort, options);
export const useHrSeparations = (options: ListOptions = {}) =>
  useListQuery("hr", "separations", separationsPort, options);

export function useHrStatutory(cycleId: string | undefined) {
  const { key } = useQueryScope();
  return useQuery({
    queryKey: [...hrKeys, "statutory", ...key, cycleId],
    queryFn: () => hrService.payroll.statutory(cycleId!),
    enabled: Boolean(cycleId),
  });
}

function useHrMutation<TArgs, TResult>(
  mutationFn: (args: TArgs) => Promise<TResult>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: hrKeys }),
  });
}

export function useCreateEmployee(onSuccess?: (employee: Employee) => void) {
  const client = useQueryClient();
  const { scope } = useQueryScope();
  return useMutation({
    mutationFn: (input: NewEmployeeInput) => hr.employees.create(input, scope),
    onSuccess: (data) => {
      void client.invalidateQueries({ queryKey: hrKeys });
      onSuccess?.(data);
    },
  });
}

export function useUpdateEmployee(onSuccess?: (employee: Employee) => void) {
  const client = useQueryClient();
  const { scope } = useQueryScope();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Employee> }) =>
      hr.employees.update(id, patch, scope),
    onSuccess: (data) => {
      void client.invalidateQueries({ queryKey: hrKeys });
      onSuccess?.(data);
    },
  });
}
export const useCreateRequisition = () =>
  useHrMutation((input: NewRequisitionInput) =>
    hrService.requisitions.create(input),
  );
export const useApproveRequisition = () =>
  useHrMutation((id: string) => hrService.requisitions.approve(id));
export const useCloseRequisition = () =>
  useHrMutation((id: string) => hrService.requisitions.close(id));
export const useCreateCandidate = () =>
  useHrMutation((input: NewCandidateInput) =>
    hrService.candidates.create(input),
  );
export const useMoveCandidate = () =>
  useHrMutation((args: { id: string; stage: Candidate["currentStage"] }) =>
    hrService.candidates.move(args.id, args.stage),
  );
export const useCompleteOnboardingTask = () =>
  useHrMutation((args: { checklistId: string; taskId: string }) =>
    hrService.onboarding.completeTask(args.checklistId, args.taskId),
  );
export const useRunPayroll = () =>
  useHrMutation((month: string) => hrService.payroll.run(month));
export const useApprovePayroll = () =>
  useHrMutation((id: string) => hrService.payroll.approve(id));
export const useMarkPayrollPaid = () =>
  useHrMutation((id: string) => hrService.payroll.markPaid(id));
export const useReviseSalary = () =>
  useHrMutation(
    (args: { employeeId: string; percent: number; reason: string }) =>
      hrService.payroll.reviseStructure(
        args.employeeId,
        args.percent,
        args.reason,
      ),
  );
export const useMarkStatutoryFiled = () =>
  useHrMutation((args: { cycleId: string; component: string }) =>
    hrService.payroll.markFiled(args.cycleId, args.component),
  );
export const useReviewAppraisal = () =>
  useHrMutation((args: { id: string; input: AppraisalReviewInput }) =>
    hrService.appraisals.review(args.id, args.input),
  );
export const useSubmitSelfAppraisal = () =>
  useHrMutation((id: string) => hrService.appraisals.submitSelf(id));
export const useCreateTrainingProgram = () =>
  useHrMutation((input: NewProgramInput) => hrService.programs.create(input));
export const useScheduleTrainingSession = () =>
  useHrMutation((input: NewSessionInput) => hrService.sessions.schedule(input));
export const useCompleteTrainingSession = () =>
  useHrMutation((id: string) => hrService.sessions.complete(id));
export const useInitiateSeparation = () =>
  useHrMutation((input: NewSeparationInput) =>
    hrService.separations.initiate(input),
  );
export const useCalculateSettlement = () =>
  useHrMutation((id: string) => hrService.separations.calculateSettlement(id));
export const useCompleteSeparation = () =>
  useHrMutation((id: string) => hrService.separations.complete(id));

export type SeparationRow = Separation;
