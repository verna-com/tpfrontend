/**
 * In-memory People & HR server for the demo. It mirrors the seeded module
 * data and enforces the same permissions as the real API would. Lists are
 * scoped by company/branch like every other mock service.
 */
import {
  buildPayrollRecord,
  buildSalaryStructure,
  hrAppraisals,
  hrCandidates,
  hrCertifications,
  hrEmployees,
  hrOnboarding,
  hrPayrollCycles,
  hrPayrollRecords,
  hrRequisitions,
  hrSalaryStructures,
  hrSeparations,
  hrTrainingPrograms,
  hrTrainingSessions,
} from "@/mocks/hr-seed";
import { hasPermission } from "@/lib/permissions";
import { resolveDemoIdentity } from "@/services/demo-session";
import { mockDelay } from "@/services/mock-latency";
import { pageOf, rowInScope, type MockListParams } from "@/services/mock-list";
import { useAppStore } from "@/store/use-app-store";
import type { Permission, User } from "@/types/domain";
import type {
  Candidate,
  Employee,
  JobRequisition,
  NewEmployeeInput,
  OnboardingChecklist,
  PayrollCycle,
  PayrollRecord,
  SalaryStructure,
  Separation,
  TrainingCertification,
  TrainingProgram,
  TrainingSession,
} from "@/types/employee-management";
import type { Paise } from "@/types/money";

export type { NewEmployeeInput };

const wait = () => mockDelay(120, 220);
const clone = <T>(value: T): T => structuredClone(value);
const today = () => new Date().toISOString().slice(0, 10);

const store = {
  employees: clone(hrEmployees),
  requisitions: clone(hrRequisitions),
  candidates: clone(hrCandidates),
  onboarding: clone(hrOnboarding),
  salaryStructures: clone(hrSalaryStructures),
  payrollCycles: clone(hrPayrollCycles),
  payrollRecords: clone(hrPayrollRecords),
  appraisals: clone(hrAppraisals),
  programs: clone(hrTrainingPrograms),
  sessions: clone(hrTrainingSessions),
  certifications: clone(hrCertifications),
  separations: clone(hrSeparations),
  filings: {} as Record<string, Record<string, "pending" | "filed">>,
};

function actor(): User {
  const user = resolveDemoIdentity(useAppStore.getState()).user;
  if (!user) throw new Error("Sign in to use People & HR");
  return user;
}

function requirePermission(user: User, permission: Permission, action: string) {
  if (!hasPermission(user, permission))
    throw new Error(`You do not have permission to ${action}`);
}

function matchesFilters(row: object, params: MockListParams, keys: string[]) {
  return keys.every((key) => {
    const filter = params.filters?.[key];
    if (filter === undefined || filter === "" || filter === "all") return true;
    return String((row as Record<string, unknown>)[key]) === String(filter);
  });
}

function listRows<T extends object>(
  rows: T[],
  params: MockListParams,
  filterKeys: string[] = [],
) {
  return pageOf(
    rows.filter(
      (row) =>
        rowInScope(row, params) && matchesFilters(row, params, filterKeys),
    ),
    params,
  );
}

const latestStructures = () => {
  const byEmployee = new Map<string, SalaryStructure>();
  for (const structure of store.salaryStructures) {
    const current = byEmployee.get(structure.employeeId);
    if (!current || structure.effectiveFrom > current.effectiveFrom)
      byEmployee.set(structure.employeeId, structure);
  }
  return byEmployee;
};

export interface NewRequisitionInput {
  positionTitle: string;
  department: string;
  reportingTo: string;
  numberOfOpenings: number;
  employmentType: JobRequisition["employmentType"];
  experienceLevel: JobRequisition["experienceLevel"];
  salaryRangeMin: Paise;
  salaryRangeMax: Paise;
  urgency: JobRequisition["urgency"];
  jobDescription: string;
  requirements?: string;
}

export interface NewCandidateInput {
  fullName: string;
  email: string;
  mobile: string;
  appliedPosition: string;
  requisitionId: string;
  applicationSource: Candidate["applicationSource"];
  currentStage: Candidate["currentStage"];
  totalExperience: number;
  expectedCTC?: Paise;
}

export interface NewProgramInput {
  name: string;
  trainingType: TrainingProgram["trainingType"];
  mode: TrainingProgram["mode"];
  durationHours: number;
  trainerName: string;
  trainerType: TrainingProgram["trainerType"];
  mandatory: boolean;
  certificationProvided: boolean;
}

export interface NewSessionInput {
  trainingProgramId: string;
  sessionDate: string;
  startTime: string;
  endTime: string;
  venue: string;
  maxParticipants: number;
}

export interface AppraisalReviewInput {
  rating: number;
  incrementPercent: number;
  comments: string;
  promotionRecommended: boolean;
}

export interface NewSeparationInput {
  employeeId: string;
  separationType: Separation["separationType"];
  lastWorkingDate: string;
  reasonForLeaving: Separation["reasonForLeaving"];
  detailedReason?: string;
}

export const hrService = {
  employees: {
    list: async (params: MockListParams) => {
      await wait();
      return listRows(store.employees, params, [
        "department",
        "employmentStatus",
        "branchId",
      ]);
    },
    create: async (input: NewEmployeeInput, params: MockListParams = {}) => {
      const user = actor();
      requirePermission(user, "employees:create", "add employees");
      await wait();
      if (
        input.branchId &&
        params.allowedBranchIds &&
        !params.allowedBranchIds.includes(input.branchId)
      ) {
        throw new Error("Branch is outside your access scope");
      }
      const template = store.employees[0]!;
      const nextNumber =
        Math.max(
          0,
          ...store.employees.map((employee) =>
            Number(employee.employeeCode.replace(/\D/g, "")),
          ),
        ) + 1;
      const employee: Employee = {
        ...clone(template),
        id: `emp-${Date.now()}`,
        employeeCode: `EMP${String(nextNumber).padStart(4, "0")}`,
        fullName: input.fullName,
        designation: input.designation,
        department: input.department,
        dateOfJoining: input.dateOfJoining,
        branchId: input.branchId,
        employmentType: input.employmentType,
        personalEmail: input.personalEmail || template.personalEmail,
        personalMobile: input.personalMobile || template.personalMobile,
        employmentStatus: "active",
        active: true,
        probationEndDate: input.dateOfJoining,
        gratuityEligible: false,
        createdAt: today(),
        createdBy: user.name,
        lastModifiedAt: today(),
        lastModifiedBy: user.name,
      };
      employee.primaryBankAccountId = undefined;
      employee.bankAccounts = [];
      store.employees.unshift(employee);
      if (input.basicSalary) {
        store.salaryStructures.unshift(
          buildSalaryStructure(employee, input.basicSalary),
        );
      }
      return clone(employee);
    },
    get: async (id: string, params: MockListParams = {}) => {
      await wait();
      const employee = store.employees.find((item) => item.id === id);
      return employee && rowInScope(employee, params) ? clone(employee) : null;
    },
    update: async (
      id: string,
      patch: Partial<Employee>,
      params: MockListParams = {},
    ) => {
      const user = actor();
      requirePermission(user, "employees:edit", "edit employees");
      await wait();
      const employee = store.employees.find((item) => item.id === id);
      if (!employee || !rowInScope(employee, params))
        throw new Error("Employee not found");
      // A deactivation is an update: status moves to resigned/terminated and
      // the flag, reason and audit trail ride along in the same patch.
      Object.assign(employee, patch, {
        id: employee.id,
        employeeCode: patch.employeeCode || employee.employeeCode,
        lastModifiedAt: today(),
        lastModifiedBy: user.name,
      });
      return clone(employee);
    },
  },

  requisitions: {
    list: async (params: MockListParams) => {
      await wait();
      return listRows(store.requisitions, params, ["department", "urgency"]);
    },
    create: async (input: NewRequisitionInput) => {
      const user = actor();
      requirePermission(user, "recruitment:manage", "raise requisitions");
      await wait();
      const next = store.requisitions.length + 1;
      const requisition: JobRequisition = {
        id: `req-${Date.now()}`,
        requisitionNumber: `REQ2026-${String(next).padStart(3, "0")}`,
        positionTitle: input.positionTitle,
        department: input.department,
        reportingTo: input.reportingTo,
        numberOfOpenings: input.numberOfOpenings,
        employmentType: input.employmentType,
        jobDescription: input.jobDescription,
        requirements: input.requirements ?? "",
        experienceLevel: input.experienceLevel,
        salaryRangeMin: input.salaryRangeMin,
        salaryRangeMax: input.salaryRangeMax,
        urgency: input.urgency,
        status: "pending-approval",
        requestedBy: user.name,
        requestedAt: today(),
        filledCount: 0,
        companyId: store.employees[0]!.companyId,
        branchId:
          user.branchAccess?.[0] ??
          store.employees[0]!.branchId ??
          "branch-klp",
      };
      store.requisitions.unshift(requisition);
      return clone(requisition);
    },
    approve: async (id: string) => {
      const user = actor();
      requirePermission(user, "recruitment:manage", "approve requisitions");
      await wait();
      const requisition = store.requisitions.find((item) => item.id === id);
      if (!requisition) throw new Error("Requisition not found");
      requisition.status = "open";
      requisition.approvedBy = user.name;
      requisition.approvedAt = today();
      return clone(requisition);
    },
    close: async (id: string) => {
      const user = actor();
      requirePermission(user, "recruitment:manage", "close requisitions");
      await wait();
      const requisition = store.requisitions.find((item) => item.id === id);
      if (!requisition) throw new Error("Requisition not found");
      requisition.status = "filled";
      requisition.filledCount = requisition.numberOfOpenings;
      return clone(requisition);
    },
  },

  candidates: {
    list: async (params: MockListParams) => {
      await wait();
      return listRows(store.candidates, params, [
        "currentStage",
        "applicationSource",
      ]);
    },
    create: async (input: NewCandidateInput) => {
      const user = actor();
      requirePermission(user, "recruitment:manage", "add candidates");
      await wait();
      const candidate: Candidate = {
        id: `can-${Date.now()}`,
        candidateNumber: `CAN2026-${String(store.candidates.length + 1).padStart(3, "0")}`,
        fullName: input.fullName,
        email: input.email,
        mobile: input.mobile,
        currentLocation: "",
        totalExperience: input.totalExperience,
        relevantExperience: input.totalExperience,
        expectedCTC: input.expectedCTC ?? 0,
        noticePeriod: 30,
        resumeUrl: "",
        appliedPosition: input.appliedPosition,
        requisitionId: input.requisitionId,
        applicationSource: input.applicationSource,
        currentStage: input.currentStage,
        appliedAt: today(),
        companyId: store.employees[0]!.companyId,
        branchId:
          user.branchAccess?.[0] ??
          store.employees[0]!.branchId ??
          "branch-klp",
      };
      store.candidates.unshift(candidate);
      return clone(candidate);
    },
    move: async (id: string, stage: Candidate["currentStage"]) => {
      const user = actor();
      requirePermission(user, "recruitment:manage", "move candidates");
      await wait();
      const candidate = store.candidates.find((item) => item.id === id);
      if (!candidate) throw new Error("Candidate not found");
      candidate.currentStage = stage;
      return clone(candidate);
    },
  },

  onboarding: {
    list: async (params: MockListParams) => {
      await wait();
      return listRows(store.onboarding, params);
    },
    completeTask: async (checklistId: string, taskId: string) => {
      const user = actor();
      requirePermission(
        user,
        "recruitment:manage",
        "complete onboarding tasks",
      );
      await wait();
      const checklist = store.onboarding.find(
        (item) => item.id === checklistId,
      );
      if (!checklist) throw new Error("Onboarding checklist not found");
      const task = checklist.tasks.find((item) => item.id === taskId);
      if (!task) throw new Error("Onboarding task not found");
      task.status = "completed";
      task.completedAt = today();
      task.completedBy = user.name;
      const completed = checklist.tasks.filter(
        (item) => item.status === "completed",
      ).length;
      checklist.completionPercent = Math.round(
        (completed / checklist.tasks.length) * 100,
      );
      checklist.status =
        checklist.completionPercent === 100 ? "completed" : "in-progress";
      return clone(checklist);
    },
  },

  payroll: {
    cycles: {
      list: async (params: MockListParams) => {
        await wait();
        return listRows(store.payrollCycles, params);
      },
    },
    records: {
      list: async (params: MockListParams) => {
        await wait();
        return listRows(store.payrollRecords, params, ["payrollCycleId"]);
      },
    },
    structures: {
      list: async (params: MockListParams) => {
        await wait();
        return listRows(store.salaryStructures, params, ["department"]);
      },
    },
    run: async (month: string) => {
      const user = actor();
      requirePermission(user, "payroll:process", "run payroll");
      await wait();
      if (store.payrollCycles.some((cycle) => cycle.month === month))
        throw new Error(`Payroll for ${month} has already been run`);
      const structures = latestStructures();
      const employees = store.employees.filter(
        (employee) => employee.employmentStatus === "active",
      );
      const payrollCycle: PayrollCycle = {
        id: `pc-${month}`,
        month,
        companyId: store.employees[0]!.companyId,
        status: "calculated",
        employeeCount: employees.length,
        totalGross: 0,
        totalDeductions: 0,
        totalNetPayable: 0,
        calculatedBy: user.name,
        calculatedAt: new Date().toISOString(),
      };
      const records = employees.flatMap((employee, index) => {
        const structure = structures.get(employee.id);
        if (!structure) return [];
        return [buildPayrollRecord(payrollCycle, employee, structure, index)];
      });
      payrollCycle.employeeCount = records.length;
      payrollCycle.totalGross = records.reduce(
        (sum, record) => sum + record.earnings.total,
        0,
      );
      payrollCycle.totalDeductions = records.reduce(
        (sum, record) => sum + record.deductions.total,
        0,
      );
      payrollCycle.totalNetPayable =
        payrollCycle.totalGross - payrollCycle.totalDeductions;
      store.payrollCycles.unshift(payrollCycle);
      store.payrollRecords.push(...records);
      return clone(payrollCycle);
    },
    approve: async (id: string) => {
      const user = actor();
      requirePermission(user, "payroll:approve", "approve payroll");
      await wait();
      const cycle = store.payrollCycles.find((item) => item.id === id);
      if (!cycle) throw new Error("Payroll cycle not found");
      cycle.status = "approved";
      cycle.approvedBy = user.name;
      cycle.approvedAt = new Date().toISOString();
      return clone(cycle);
    },
    markPaid: async (id: string) => {
      const user = actor();
      requirePermission(user, "payroll:approve", "mark payroll paid");
      await wait();
      const cycle = store.payrollCycles.find((item) => item.id === id);
      if (!cycle) throw new Error("Payroll cycle not found");
      cycle.status = "paid";
      cycle.paidOn = today();
      for (const record of store.payrollRecords) {
        if (record.payrollCycleId !== id) continue;
        record.paymentStatus = "paid";
        record.paidOn = today();
        record.paymentReference = `UTR${id.replace(/\D/g, "")}${record.employeeCode}`;
      }
      return clone(cycle);
    },
    reviseStructure: async (
      employeeId: string,
      incrementPercent: number,
      reason: string,
    ) => {
      const user = actor();
      requirePermission(user, "payroll:process", "revise salary structures");
      await wait();
      const employee = store.employees.find((item) => item.id === employeeId);
      if (!employee) throw new Error("Employee not found");
      const current = latestStructures().get(employeeId);
      if (!current) throw new Error("Salary structure not found");
      const next = buildSalaryStructure(
        employee,
        Math.round(current.basicSalary * (1 + incrementPercent / 100)),
        "increment",
      );
      next.id = `sal-${employeeId}-${Date.now()}`;
      next.effectiveFrom = today();
      next.revisionPercent = incrementPercent;
      next.revisionReason = reason || "Salary revision";
      next.approvedBy = user.name;
      next.approvedAt = today();
      store.salaryStructures.unshift(next);
      return clone(next);
    },
    statutory: async (cycleId: string) => {
      await wait();
      const cycle = store.payrollCycles.find((item) => item.id === cycleId);
      if (!cycle) throw new Error("Payroll cycle not found");
      const records = store.payrollRecords.filter(
        (record) => record.payrollCycleId === cycleId,
      );
      const filed = store.filings[cycleId] ?? {};
      const sum = (value: (record: PayrollRecord) => number) =>
        records.reduce((total, record) => total + value(record), 0);
      const items = [
        {
          key: "pf",
          label: "Provident Fund (EPF)",
          amount: sum((record) => record.deductions.pf),
          dueDate: `${cycle.month}-15`,
        },
        {
          key: "esi",
          label: "Employee State Insurance (ESI)",
          amount: sum((record) => record.deductions.esi),
          dueDate: `${cycle.month}-15`,
        },
        {
          key: "pt",
          label: "Professional Tax",
          amount: sum((record) => record.deductions.professionalTax),
          dueDate: `${cycle.month}-20`,
        },
        {
          key: "tds",
          label: "TDS (Salary)",
          amount: sum((record) => record.deductions.tds),
          dueDate: `${cycle.month}-07`,
        },
      ].map((item) => ({
        ...item,
        status: filed[item.key] === "filed" ? "filed" : "pending",
      }));
      return {
        cycle,
        items,
        total: items.reduce((total, item) => total + item.amount, 0),
      };
    },
    markFiled: async (cycleId: string, component: string) => {
      const user = actor();
      requirePermission(user, "payroll:approve", "file statutory returns");
      await wait();
      store.filings[cycleId] = {
        ...store.filings[cycleId],
        [component]: "filed",
      };
      return { cycleId, component, status: "filed" as const };
    },
  },

  appraisals: {
    list: async (params: MockListParams) => {
      await wait();
      return listRows(store.appraisals, params, ["department"]);
    },
    review: async (id: string, input: AppraisalReviewInput) => {
      const user = actor();
      requirePermission(user, "performance:appraise", "review appraisals");
      await wait();
      const appraisal = store.appraisals.find((item) => item.id === id);
      if (!appraisal) throw new Error("Appraisal not found");
      appraisal.managerRating = input.rating;
      appraisal.finalRating = input.rating;
      appraisal.salaryIncrementPercent = input.incrementPercent;
      appraisal.managerComments = input.comments;
      appraisal.promotionRecommended = input.promotionRecommended;
      appraisal.bonusAmount =
        input.rating >= 4 ? Math.round(appraisal.bonusAmount || 1500000) : 0;
      appraisal.status = "completed";
      appraisal.managerReviewedAt = new Date().toISOString();
      appraisal.completedAt = new Date().toISOString();
      return clone(appraisal);
    },
    submitSelf: async (id: string) => {
      const user = actor();
      requirePermission(user, "performance:view", "submit self appraisals");
      await wait();
      const appraisal = store.appraisals.find((item) => item.id === id);
      if (!appraisal) throw new Error("Appraisal not found");
      appraisal.selfRating = appraisal.selfRating ?? 4;
      appraisal.status = "self-submitted";
      appraisal.selfSubmittedAt = new Date().toISOString();
      return clone(appraisal);
    },
  },

  programs: {
    list: async (params: MockListParams) => {
      await wait();
      return listRows(store.programs, params, ["trainingType", "mode"]);
    },
    create: async (input: NewProgramInput) => {
      const user = actor();
      requirePermission(user, "training:manage", "add training programs");
      await wait();
      const program: TrainingProgram = {
        id: `trn-${Date.now()}`,
        code: `TRN${String(store.programs.length + 1).padStart(3, "0")}`,
        name: input.name,
        description: input.name,
        trainingType: input.trainingType,
        mode: input.mode,
        durationHours: input.durationHours,
        trainerName: input.trainerName,
        trainerType: input.trainerType,
        targetAudience: "all",
        mandatory: input.mandatory,
        certificationProvided: input.certificationProvided,
        certificationValidityDays: input.certificationProvided
          ? 365
          : undefined,
        companyId: store.employees[0]!.companyId,
        active: true,
        createdBy: user.name,
        createdAt: today(),
      };
      store.programs.unshift(program);
      return clone(program);
    },
  },

  sessions: {
    list: async (params: MockListParams) => {
      await wait();
      return listRows(store.sessions, params, ["trainingProgramId"]);
    },
    schedule: async (input: NewSessionInput) => {
      const user = actor();
      requirePermission(user, "training:manage", "schedule training");
      await wait();
      const program = store.programs.find(
        (item) => item.id === input.trainingProgramId,
      );
      if (!program) throw new Error("Training program not found");
      const session: TrainingSession = {
        id: `trs-${Date.now()}`,
        trainingProgramId: program.id,
        trainingProgramName: program.name,
        sessionCode: `${program.code}-S${String(store.sessions.length + 1).padStart(2, "0")}`,
        sessionDate: input.sessionDate,
        startTime: input.startTime,
        endTime: input.endTime,
        venue: input.venue,
        maxParticipants: input.maxParticipants,
        enrolledCount: 0,
        attendedCount: 0,
        status: "scheduled",
        trainerName: program.trainerName ?? "Internal trainer",
        companyId: store.employees[0]!.companyId,
        branchId:
          user.branchAccess?.[0] ??
          store.employees[0]!.branchId ??
          "branch-klp",
        createdBy: user.name,
        createdAt: today(),
      };
      store.sessions.unshift(session);
      return clone(session);
    },
    complete: async (id: string) => {
      const user = actor();
      requirePermission(user, "training:manage", "complete training sessions");
      await wait();
      const session = store.sessions.find((item) => item.id === id);
      if (!session) throw new Error("Training session not found");
      session.status = "completed";
      session.attendedCount = session.enrolledCount;
      return clone(session);
    },
  },

  certifications: {
    list: async (params: MockListParams) => {
      await wait();
      return listRows(store.certifications, params);
    },
  },

  separations: {
    list: async (params: MockListParams) => {
      await wait();
      return listRows(store.separations, params, ["separationType"]);
    },
    initiate: async (input: NewSeparationInput) => {
      const user = actor();
      requirePermission(user, "employees:offboard", "initiate separations");
      await wait();
      const employee = store.employees.find(
        (item) => item.id === input.employeeId,
      );
      if (!employee) throw new Error("Employee not found");
      const separation: Separation = {
        id: `sep-${Date.now()}`,
        separationNumber: `SEP2026-${String(store.separations.length + 1).padStart(3, "0")}`,
        employeeId: employee.id,
        employeeName: employee.fullName,
        employeeCode: employee.employeeCode,
        separationType: input.separationType,
        lastWorkingDate: input.lastWorkingDate,
        noticePeriodDays: employee.noticePeriodDays,
        noticePeriodServed: 0,
        reasonForLeaving: input.reasonForLeaving,
        detailedReason: input.detailedReason,
        exitChecklist: [
          {
            task: "Knowledge and work handover",
            category: "handover",
            assignedTo: employee.reportingManagerName ?? "Reporting manager",
            dueDate: input.lastWorkingDate,
            status: "pending",
          },
          {
            task: "Return company assets",
            category: "assets",
            assignedTo: "Admin",
            dueDate: input.lastWorkingDate,
            status: "pending",
          },
          {
            task: "Finance clearance",
            category: "clearance",
            assignedTo: "Accounts",
            dueDate: input.lastWorkingDate,
            status: "pending",
          },
          {
            task: "Exit interview",
            category: "interview",
            assignedTo: "HR",
            dueDate: input.lastWorkingDate,
            status: "pending",
          },
        ],
        exitInterviewScheduled: false,
        rehireEligible: true,
        settlementCalculated: false,
        settlementAmount: 0,
        relievingLetterIssued: false,
        experienceLetterIssued: false,
        form16Issued: false,
        status: "notice-period",
        companyId: employee.companyId,
        branchId: employee.branchId,
        createdAt: today(),
        createdBy: user.name,
      };
      store.separations.unshift(separation);
      return clone(separation);
    },
    calculateSettlement: async (id: string) => {
      const user = actor();
      requirePermission(user, "employees:settlement", "calculate settlements");
      await wait();
      const separation = store.separations.find((item) => item.id === id);
      if (!separation) throw new Error("Separation not found");
      const structure = latestStructures().get(separation.employeeId);
      const basic = structure?.basicSalary ?? 2000000;
      const salaryDue = Math.round((basic / 26) * 10);
      const leaveEncashment = Math.round((basic / 26) * 8);
      const gratuity = store.employees.find(
        (employee) => employee.id === separation.employeeId,
      )?.gratuityEligible
        ? Math.round(basic * 2.4)
        : 0;
      const totalPayable = salaryDue + leaveEncashment + gratuity;
      separation.settlementCalculated = true;
      separation.settlementAmount = totalPayable;
      separation.settlementBreakdown = {
        salaryDue,
        leaveEncashment,
        bonus: 0,
        gratuity,
        reimbursements: 0,
        totalPayable,
        noticePeriodRecovery: 0,
        loanRecovery: 0,
        assetNonReturnPenalty: 0,
        advanceRecovery: 0,
        totalRecoverable: 0,
        netAmount: totalPayable,
      };
      separation.status = "exit-process";
      return clone(separation);
    },
    complete: async (id: string) => {
      const user = actor();
      requirePermission(user, "employees:offboard", "complete separations");
      await wait();
      const separation = store.separations.find((item) => item.id === id);
      if (!separation) throw new Error("Separation not found");
      if (!separation.settlementCalculated)
        throw new Error("Calculate the settlement before completing the exit");
      separation.status = "completed";
      separation.completedAt = today();
      separation.relievingLetterIssued = true;
      separation.experienceLetterIssued = true;
      separation.exitChecklist = separation.exitChecklist.map((task) => ({
        ...task,
        status: "completed",
        completedAt: task.completedAt ?? today(),
        completedBy: task.completedBy ?? user.name,
      }));
      const employee = store.employees.find(
        (item) => item.id === separation.employeeId,
      );
      if (employee) {
        employee.employmentStatus = "resigned";
        employee.active = false;
      }
      return clone(separation);
    },
  },
};

export type HrStatutorySummary = Awaited<
  ReturnType<typeof hrService.payroll.statutory>
>;
export type TrainingCertificationRow = TrainingCertification;
export type OnboardingChecklistRow = OnboardingChecklist;
