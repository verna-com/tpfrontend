/**
 * Employee Management Module Types
 *
 * Comprehensive HR and employee lifecycle management.
 * See docs/EMPLOYEE-MANAGEMENT-MODULE.md for complete specification.
 *
 * This extends the existing Attendance module (src/types/attendance.ts)
 * with recruitment, payroll, performance, training, and offboarding.
 */

import type { Paise } from "@/types/money";

/* ========== Employee Master Data ========== */

export interface Address {
  street: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
}

export interface BankAccount {
  id: string;
  bankName: string;
  branchName: string;
  accountHolderName: string;
  accountNumber: string;
  ifscCode: string;
  accountType: "savings" | "current";
  isPrimary: boolean;
  upiId?: string;
  verified: boolean;
  verifiedAt?: string;
}

export interface IdentityDocument {
  type: "pan" | "aadhaar" | "passport" | "driving-license" | "voter-id";
  number: string; // masked for Aadhaar
  fullNumber?: string; // encrypted, not exposed to UI
  issueDate?: string;
  expiryDate?: string;
  verified: boolean;
  verifiedDate?: string;
  documentUrl?: string; // uploaded scan
}

export type EmploymentType = "permanent" | "contract" | "temporary" | "intern";
export type EmploymentStatus =
  "active" | "on-leave" | "suspended" | "resigned" | "terminated" | "absconded";
export type ShiftType = "fixed" | "flexible" | "rotational";
export type WorkLocation = "on-site" | "remote" | "hybrid";

/** Fields captured on the Add employee form; defaults fill the rest. */
export interface NewEmployeeInput {
  fullName: string;
  designation: string;
  department: string;
  dateOfJoining: string;
  branchId: string;
  employmentType: EmploymentType;
  personalEmail?: string;
  personalMobile?: string;
  /** Optional. Creates the first salary structure. */
  basicSalary?: Paise;
}

export interface Employee {
  id: string;
  employeeCode: string; // EMP0001, auto-generated

  // Personal Information
  fullName: string;
  preferredName?: string;
  dateOfBirth: string; // ISO date
  age: number; // calculated
  gender: "male" | "female" | "other" | "prefer-not-to-say";
  maritalStatus: "single" | "married" | "divorced" | "widowed";
  bloodGroup?: string; // A+, B-, O+, AB+, etc.
  profilePhotoUrl?: string;
  personalMobile: string;
  personalEmail: string;

  // Emergency Contact
  emergencyContactName: string;
  emergencyContactNumber: string;
  emergencyContactRelation: string; // spouse, parent, sibling, etc.

  // Address
  currentAddress: Address;
  permanentAddress: Address;
  sameAsCurrentAddress: boolean;

  // Identity Documents
  identityDocuments: IdentityDocument[];
  documentsVerified: boolean;
  documentsVerifiedDate?: string;
  documentsVerifiedBy?: string;

  // Employment Details
  designation: string;
  department: string;
  reportingManagerId?: string;
  reportingManagerName?: string;
  employmentType: EmploymentType;
  employmentStatus: EmploymentStatus;
  dateOfJoining: string;
  probationPeriodDays: number;
  probationEndDate: string;
  confirmationDate?: string;
  confirmedBy?: string;
  noticePeriodDays: number;

  // Organizational Assignment
  companyId: string;
  branchId: string;
  divisionIds: string[]; // multiple divisions for sales staff
  costCenter?: string;

  // Work Schedule
  workingDays: string[]; // ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
  shiftType: ShiftType;
  shiftTiming?: string; // "09:00-18:00" for fixed shift
  weeklyOffDays: string[]; // ["Sun"] or ["Sat", "Sun"]
  workLocation: WorkLocation;

  // Financial Information
  bankAccounts: BankAccount[];
  primaryBankAccountId?: string;
  pfNumber?: string;
  esiNumber?: string;
  uanNumber?: string;
  gratuityEligible: boolean; // after 5 years

  // System Integration
  biometricId?: string; // links to AttendanceEmployee
  userId?: string; // links to User if has system access
  rfidCardNumber?: string;

  // Status & Audit
  active: boolean;
  deactivationReason?: string;
  deactivatedAt?: string;
  deactivatedBy?: string;
  createdAt: string;
  createdBy: string;
  lastModifiedAt: string;
  lastModifiedBy: string;
}

/* ========== Recruitment & Onboarding ========== */

export type RequisitionStatus =
  | "draft"
  | "pending-approval"
  | "approved"
  | "open"
  | "on-hold"
  | "filled"
  | "cancelled";

export interface JobRequisition {
  id: string;
  requisitionNumber: string; // REQ2024-001
  positionTitle: string;
  department: string;
  reportingTo: string; // manager name
  numberOfOpenings: number;
  employmentType: EmploymentType;
  jobDescription: string;
  requirements: string; // qualifications, experience
  experienceLevel: "fresher" | "1-3-years" | "3-5-years" | "5-plus-years";
  salaryRangeMin: Paise;
  salaryRangeMax: Paise;
  urgency: "immediate" | "1-month" | "3-months";
  status: RequisitionStatus;
  requestedBy: string;
  requestedAt: string;
  approvedBy?: string;
  approvedAt?: string;
  filledCount: number;
  companyId: string;
  branchId: string;
}

export type ApplicationSource =
  | "job-portal"
  | "referral"
  | "walk-in"
  | "website"
  | "social-media"
  | "recruitment-agency"
  | "campus-placement";

export type InterviewStage =
  | "applied"
  | "screening"
  | "technical"
  | "hr-round"
  | "managerial"
  | "final"
  | "offered"
  | "rejected"
  | "withdrawn";

export interface Candidate {
  id: string;
  candidateNumber: string; // CAN2024-001
  fullName: string;
  email: string;
  mobile: string;
  currentLocation: string;
  currentCompany?: string;
  currentDesignation?: string;
  totalExperience: number; // years
  relevantExperience: number; // years
  currentCTC?: Paise;
  expectedCTC: Paise;
  noticePeriod: number; // days
  resumeUrl: string;
  appliedPosition: string;
  requisitionId: string;
  applicationSource: ApplicationSource;
  referrerName?: string;
  referrerId?: string; // employee ID if internal referral
  currentStage: InterviewStage;
  appliedAt: string;
  companyId: string;
  branchId?: string;
}

export type InterviewMode = "in-person" | "phone" | "video" | "written-test";
export type InterviewDecision = "pass" | "fail" | "hold" | "no-show";

export interface Interview {
  id: string;
  candidateId: string;
  candidateName: string;
  stage: InterviewStage;
  scheduledDate: string;
  scheduledTime: string; // HH:mm
  duration: number; // minutes
  mode: InterviewMode;
  venue?: string; // physical location or video link
  interviewerId: string;
  interviewerName: string;
  status: "scheduled" | "completed" | "rescheduled" | "cancelled";
  attended: boolean;
  rating?: number; // 1-5
  decision?: InterviewDecision;
  feedback?: string;
  strengths?: string;
  weaknesses?: string;
  recommendation?: string;
  conductedAt?: string;
  companyId: string;
}

export type OfferStatus =
  | "draft"
  | "pending-approval"
  | "approved"
  | "sent"
  | "accepted"
  | "rejected"
  | "withdrawn";

export interface JobOffer {
  id: string;
  offerNumber: string; // OFF2024-001
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  requisitionId: string;
  designation: string;
  department: string;
  reportingTo: string;
  ctc: Paise;
  joiningDate: string;
  joiningLocation: string; // branch
  offerLetterUrl?: string;
  status: OfferStatus;
  preparedBy: string;
  preparedAt: string;
  approvedBy?: string;
  approvedAt?: string;
  sentAt?: string;
  candidateResponseAt?: string;
  candidateResponse?: "accepted" | "rejected";
  candidateRemarks?: string;
  negotiationHistory?: Array<{
    date: string;
    proposedBy: "candidate" | "company";
    ctc: Paise;
    remarks: string;
  }>;
  validUntil: string;
  companyId: string;
}

export interface OnboardingChecklist {
  id: string;
  employeeId: string;
  employeeName: string;
  joiningDate: string;
  tasks: OnboardingTask[];
  status: "pending" | "in-progress" | "completed";
  completionPercent: number; // 0-100
  companyId: string;
  branchId: string;
}

export interface OnboardingTask {
  id: string;
  category: "pre-joining" | "day-1" | "first-week" | "first-month";
  title: string;
  description: string;
  assignedTo: "employee" | "hr" | "it" | "admin" | "manager";
  dueDate?: string;
  status: "pending" | "in-progress" | "completed" | "skipped";
  completedAt?: string;
  completedBy?: string;
  notes?: string;
  documentUrl?: string;
}

/* ========== Payroll Management ========== */

export interface SalaryComponent {
  id: string;
  code: string; // BASIC, HRA, CONV, etc.
  name: string;
  type: "earning" | "deduction";
  calculationType:
    "fixed" | "percentage-of-basic" | "percentage-of-gross" | "formula";
  value: number; // amount in paise or percentage
  formula?: string; // for complex calculations
  taxable: boolean;
  pfApplicable: boolean;
  esiApplicable: boolean;
  statutory: boolean; // PF, ESI, PT, TDS
  displayOrder: number;
  active: boolean;
}

export interface SalaryStructure {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  effectiveFrom: string;
  effectiveTo?: string; // null if current

  // Earnings
  basicSalary: Paise;
  hra: Paise;
  daAllowance: Paise;
  conveyanceAllowance: Paise;
  medicalAllowance: Paise;
  specialAllowance: Paise;
  otherEarnings: Array<{ label: string; amount: Paise }>;

  // Calculated
  grossSalary: Paise; // sum of all earnings
  ctc: Paise; // gross + employer PF + employer ESI + other employer contributions

  // Employer Contributions (not deducted from employee)
  pfEmployer: Paise; // typically 12% of basic
  esiEmployer: Paise; // typically 3.25% of gross
  gratuity: Paise; // 4.81% of basic (provision)

  // Employee Deductions (default rates)
  pfEmployee: Paise; // typically 12% of basic
  esiEmployee: Paise; // 0.75% of gross if gross <= ₹21,000
  professionalTax: Paise; // state-specific
  tds: Paise; // calculated monthly

  // Net Calculation
  netSalary: Paise; // gross - all deductions

  // Metadata
  revisionType?: "new-joining" | "increment" | "promotion" | "adjustment";
  revisionPercent?: number;
  revisionReason?: string;
  approvedBy?: string;
  approvedAt?: string;
  companyId: string;
  branchId: string;
}

export type PayrollStatus =
  "draft" | "calculated" | "approved" | "processed" | "paid";

export interface PayrollCycle {
  id: string;
  month: string; // "2024-12"
  companyId: string;
  branchId?: string; // null for all branches
  status: PayrollStatus;
  employeeCount: number;
  totalGross: Paise;
  totalDeductions: Paise;
  totalNetPayable: Paise;
  calculatedBy?: string;
  calculatedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
  paidOn?: string;
  paymentFileUrl?: string; // bank NEFT/RTGS file
}

export interface PayrollRecord {
  id: string;
  payrollCycleId: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  companyId: string;
  branchId: string;
  month: string; // "2024-12"
  paymentDate: string;

  // Attendance
  workingDays: number;
  daysPresent: number;
  daysAbsent: number;
  daysOnLeave: number;
  paidLeave: number;
  unpaidLeave: number;
  lateCount: number;
  overtimeHours: number;

  // Earnings
  earnings: {
    basic: Paise;
    hra: Paise;
    allowances: Paise;
    overtime: Paise;
    bonus: Paise;
    arrears: Paise;
    incentive: Paise;
    total: Paise;
  };

  // Deductions
  deductions: {
    pf: Paise;
    esi: Paise;
    professionalTax: Paise;
    tds: Paise;
    loanRecovery: Paise;
    advance: Paise;
    lateDeduction: Paise;
    canteen: Paise;
    other: Paise;
    total: Paise;
  };

  netPayable: Paise;

  // Payment
  paymentMode: "bank-transfer" | "cash" | "cheque";
  paymentStatus: "pending" | "processed" | "paid" | "failed" | "on-hold";
  paymentReference?: string; // UTR/cheque number
  paidOn?: string;
  bankAccountId?: string;

  // Year-to-Date (for Form 16)
  ytdGross: Paise;
  ytdPf: Paise;
  ytdEsi: Paise;
  ytdProfessionalTax: Paise;
  ytdTds: Paise;

  // Document
  payslipUrl?: string;
  payslipEmailSentAt?: string;

  // Audit
  calculatedAt: string;
  approvedBy?: string;
  approvedAt?: string;
  lockedAt?: string; // prevent changes after bank file generation
}

export interface TaxDeclaration {
  id: string;
  employeeId: string;
  financialYear: string; // "2024-25"
  taxRegime: "old" | "new";

  // 80C Investments
  section80C: {
    pf: Paise;
    ppf: Paise;
    elss: Paise;
    nsc: Paise;
    lifInsurance: Paise;
    tuitionFees: Paise;
    homeLoanPrincipal: Paise;
    total: Paise;
  };

  // Other Sections
  section80D: Paise; // health insurance
  section80E: Paise; // education loan interest
  section24: Paise; // home loan interest
  nps80CCD: Paise; // NPS additional ₹50k
  hra: {
    monthlyRent: Paise;
    landlordPan?: string;
    exemptionClaimed: Paise;
  };

  // Other Income
  otherIncome: {
    interestIncome: Paise;
    rentalIncome: Paise;
    capitalGains: Paise;
    total: Paise;
  };

  status: "draft" | "submitted" | "approved" | "rejected";
  submittedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
  proofDocuments: Array<{ label: string; url: string }>;
  companyId: string;
}

/* ========== Leave & Benefits ========== */

export interface LeaveEntitlement {
  id: string;
  employeeId: string;
  leaveType: string; // "casual", "sick", "earned", etc.
  financialYear: string;
  openingBalance: number; // days
  accrued: number; // earned during the year
  availed: number; // taken
  lapsed: number; // expired
  encashed: number; // converted to money
  closing: number; // available
  carryForward: boolean;
  maxCarryForward?: number;
  companyId: string;
}

export interface LeavePolicy {
  id: string;
  leaveType: string;
  name: string;
  accrualType: "monthly" | "quarterly" | "annual" | "none";
  accrualRate: number; // e.g., 1.5 days per month
  maxAccrual: number; // maximum days per year
  carryForwardAllowed: boolean;
  maxCarryForward?: number;
  encashmentAllowed: boolean;
  applicableAfterProbation: boolean;
  minDaysAdvance: number; // minimum days in advance for application
  maxConsecutiveDays?: number;
  documentRequired: boolean; // for sick leave >3 days
  companyId: string;
  active: boolean;
}

export interface EmployeeBenefit {
  id: string;
  benefitType:
    | "health-insurance"
    | "life-insurance"
    | "accident-insurance"
    | "meal-allowance"
    | "transport"
    | "gym"
    | "education"
    | "other";
  name: string;
  description: string;
  provider?: string; // insurance company
  policyNumber?: string;
  coverageAmount?: Paise;
  applicableTo: "all" | "permanent-only" | "above-designation" | "custom";
  employeeIds?: string[]; // for custom
  companyId: string;
  active: boolean;
}

/* ========== Performance Management ========== */

export interface Goal {
  id: string;
  employeeId: string;
  managerId: string;
  title: string;
  description: string;
  category: "individual" | "team" | "departmental";
  period: string; // "2024-Q1" or "2024"
  targetDate: string;
  weightage: number; // percentage, sum to 100
  status: "not-started" | "in-progress" | "completed" | "delayed" | "cancelled";
  achievementPercent: number; // 0-100
  employeeComments?: string;
  managerComments?: string;
  companyId: string;
  branchId: string;
}

export type AppraisalType =
  "annual" | "half-yearly" | "quarterly" | "probation";
export type AppraisalStatus =
  | "not-started"
  | "self-submitted"
  | "manager-review"
  | "normalization"
  | "hr-review"
  | "completed";

export interface PerformanceAppraisal {
  id: string;
  appraisalNumber: string; // APR2024-001
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  designation: string;
  department: string;
  managerId: string;
  managerName: string;
  appraisalPeriod: string; // "2024" or "2024-H1"
  appraisalType: AppraisalType;

  // Goals
  goals: Array<{
    goalId: string;
    description: string;
    weightage: number;
    achievement: number; // 0-100
    managerComments?: string;
  }>;

  // Ratings
  selfRating?: number; // 1-5
  managerRating?: number;
  normalizedRating?: number; // after dept head adjustment
  finalRating: number;

  // Competencies
  competencies: Array<{
    name: string;
    category: "technical" | "behavioral" | "leadership";
    selfRating?: number;
    managerRating: number;
    comments?: string;
  }>;

  // 360 Feedback (optional)
  peerFeedback?: Array<{
    providerId: string;
    providerName: string;
    rating: number;
    comments: string;
    submittedAt: string;
  }>;

  // Comments
  employeeStrengths?: string;
  employeeImprovementAreas?: string;
  employeeComments?: string;
  managerStrengths: string;
  managerImprovementAreas: string;
  managerComments: string;
  hrComments?: string;

  // Outcomes
  promotionRecommended: boolean;
  promotionToDesignation?: string;
  salaryIncrementPercent: number;
  bonusAmount?: Paise;
  trainingRecommendations: string[];
  performanceImprovementPlan: boolean;
  pipDuration?: number; // months

  status: AppraisalStatus;
  selfSubmittedAt?: string;
  managerReviewedAt?: string;
  normalizedAt?: string;
  completedAt?: string;

  companyId: string;
  branchId: string;
}

/* ========== Training & Development ========== */

export type TrainingType =
  | "induction"
  | "technical"
  | "soft-skills"
  | "compliance"
  | "safety"
  | "product"
  | "management"
  | "leadership";
export type TrainingMode =
  "classroom" | "online" | "workshop" | "on-the-job" | "external" | "webinar";

export interface TrainingProgram {
  id: string;
  code: string; // TRN001
  name: string;
  description: string;
  trainingType: TrainingType;
  mode: TrainingMode;
  durationHours: number;
  trainerName?: string;
  trainerType: "internal" | "external";
  targetAudience: "all" | "department" | "role" | "custom";
  departmentFilter?: string[];
  roleFilter?: string[];
  mandatory: boolean;
  certificationProvided: boolean;
  certificationValidityDays?: number;
  prerequisites?: string[];
  syllabus?: string;
  companyId: string;
  active: boolean;
  createdBy: string;
  createdAt: string;
}

export interface TrainingSession {
  id: string;
  trainingProgramId: string;
  trainingProgramName: string;
  sessionCode: string; // TRN001-S01
  sessionDate: string;
  startTime: string; // HH:mm
  endTime: string;
  venue?: string; // physical location
  onlineLink?: string; // Zoom/Teams link
  maxParticipants?: number;
  enrolledCount: number;
  attendedCount: number;
  status: "scheduled" | "ongoing" | "completed" | "cancelled";
  trainerName: string;
  companyId: string;
  branchId?: string;
  createdBy: string;
  createdAt: string;
}

export type EnrollmentStatus =
  "enrolled" | "waitlisted" | "attended" | "completed" | "absent" | "cancelled";

export interface TrainingEnrollment {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  trainingSessionId: string;
  trainingProgramName: string;
  sessionDate: string;
  enrollmentType: "self" | "nominated" | "mandatory";
  nominatedBy?: string;
  enrolledAt: string;

  // Attendance
  attended: boolean;
  attendanceMarkedAt?: string;
  attendanceMarkedBy?: string;

  // Assessments
  preAssessmentScore?: number; // 0-100
  postAssessmentScore?: number;
  improvement?: number; // post - pre

  // Feedback
  feedback?: {
    contentRating: number; // 1-5
    trainerRating: number;
    deliveryRating: number;
    recommendToOthers: boolean;
    comments?: string;
    submittedAt: string;
  };

  // Certification
  certificateIssued: boolean;
  certificateUrl?: string;
  certificateIssuedAt?: string;
  certificateValidUntil?: string;

  status: EnrollmentStatus;
  companyId: string;
}

export interface TrainingCertification {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  programName: string;
  certificateNumber: string;
  issuedAt: string;
  validUntil: string;
  status: "active" | "expiring" | "expired";
  companyId: string;
}

export interface SkillMatrix {
  id: string;
  employeeId: string;
  skills: Array<{
    category:
      "technical" | "language" | "tool" | "soft-skill" | "certification";
    name: string;
    level: "beginner" | "intermediate" | "advanced" | "expert";
    yearsOfExperience?: number;
    lastUsed?: string; // year
    certificationUrl?: string;
  }>;
  lastUpdatedAt: string;
  lastUpdatedBy: string;
}

/* ========== Disciplinary & Compliance ========== */

export type ViolationType =
  | "attendance"
  | "conduct"
  | "performance"
  | "policy-breach"
  | "safety"
  | "harassment"
  | "theft"
  | "other";
export type DisciplinaryAction =
  | "verbal-warning"
  | "written-warning"
  | "final-warning"
  | "show-cause-notice"
  | "suspension"
  | "termination";

export interface DisciplinaryRecord {
  id: string;
  recordNumber: string; // DIS2024-001
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  violationType: ViolationType;
  incidentDate: string;
  reportedDate: string;
  description: string;
  witnessNames?: string[];
  evidenceUrls?: string[];

  // Investigation
  investigatedBy?: string;
  investigationNotes?: string;

  // Action
  action: DisciplinaryAction;
  actionDate: string;
  actionReason: string;
  suspensionDays?: number; // if suspension
  suspensionPaid: boolean;
  terminationNotice?: boolean;
  terminationEffectiveDate?: string;

  // Appeal
  appealSubmitted: boolean;
  appealDate?: string;
  appealReason?: string;
  appealDecision?: "upheld" | "overturned" | "modified";
  appealDecidedBy?: string;
  appealDecidedAt?: string;

  status: "reported" | "investigating" | "action-taken" | "appealed" | "closed";
  companyId: string;
  branchId: string;
  createdBy: string;
  createdAt: string;
}

export interface PolicyAcknowledgment {
  id: string;
  employeeId: string;
  policyType:
    | "code-of-conduct"
    | "confidentiality"
    | "data-privacy"
    | "anti-harassment"
    | "safety"
    | "it-policy"
    | "leave-policy"
    | "other";
  policyName: string;
  policyVersion: string;
  policyDocumentUrl: string;
  acknowledgedAt: string;
  acknowledgedBy: string; // employee ID (self)
  ipAddress: string;
  mandatory: boolean;
  expiryDate?: string; // annual re-acknowledgment
  companyId: string;
}

/* ========== Separation & Exit Management ========== */

export type SeparationType =
  | "resignation"
  | "termination"
  | "retirement"
  | "absconding"
  | "end-of-contract";
export type SeparationStatus =
  "submitted" | "notice-period" | "exit-process" | "settled" | "completed";

export interface Separation {
  id: string;
  separationNumber: string; // SEP2024-001
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  separationType: SeparationType;

  // Resignation details
  resignationDate?: string;
  lastWorkingDate: string;
  noticePeriodDays: number;
  noticePeriodServed: number; // days
  noticeBuyoutAmount?: Paise;

  // Reason
  reasonForLeaving?: string; // better-opportunity, compensation, relocation, personal, etc.
  detailedReason?: string;
  feedback?: string;

  // Exit Checklist
  exitChecklist: Array<{
    task: string;
    category: "handover" | "assets" | "clearance" | "interview";
    assignedTo: string;
    dueDate: string;
    status: "pending" | "in-progress" | "completed" | "waived";
    completedAt?: string;
    completedBy?: string;
    notes?: string;
  }>;

  // Exit Interview
  exitInterviewScheduled: boolean;
  exitInterviewDate?: string;
  exitInterviewerId?: string;
  exitInterviewNotes?: string;
  rehireEligible: boolean;

  // Full & Final Settlement
  settlementCalculated: boolean;
  settlementAmount: Paise; // net payable (can be negative if recovery)
  settlementBreakdown?: {
    salaryDue: Paise;
    leaveEncashment: Paise;
    bonus: Paise;
    gratuity: Paise;
    reimbursements: Paise;
    totalPayable: Paise;
    noticePeriodRecovery: Paise;
    loanRecovery: Paise;
    assetNonReturnPenalty: Paise;
    advanceRecovery: Paise;
    totalRecoverable: Paise;
    netAmount: Paise;
  };
  settlementApprovedBy?: string;
  settlementApprovedAt?: string;
  settlementPaidOn?: string;

  // Documents
  relievingLetterIssued: boolean;
  relievingLetterUrl?: string;
  experienceLetterIssued: boolean;
  experienceLetterUrl?: string;
  form16Issued: boolean;
  form16Url?: string;

  status: SeparationStatus;
  companyId: string;
  branchId: string;
  createdAt: string;
  createdBy: string;
  completedAt?: string;
}

export interface LoanAdvance {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  type: "loan" | "advance";
  amount: Paise;
  reason: string;
  requestedAt: string;
  approvedBy?: string;
  approvedAt?: string;
  status:
    "pending" | "approved" | "rejected" | "disbursed" | "repaying" | "closed";

  // Repayment (for loans)
  emiAmount?: Paise;
  tenure?: number; // months
  interestRate?: number; // percentage
  startDate?: string;
  endDate?: string;

  // Tracking
  amountDisbursed: Paise;
  amountRecovered: Paise;
  amountOutstanding: Paise;

  disbursedOn?: string;
  closedOn?: string;
  companyId: string;
  branchId: string;
}
