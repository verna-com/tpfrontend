# Employee Management Module

**Status:** Design specification for Phase 13+  
**Scope:** Comprehensive employee lifecycle management and HR operations  
**Last updated:** December 2024

---

## 1. Overview

The **Employee Management Module** provides end-to-end human resource management capabilities, covering the complete employee lifecycle from recruitment to separation. It extends the existing **Attendance Module** (which handles biometric tracking, leave, permission, and comp-off) with recruitment, onboarding, payroll, performance, and compliance features.

### **Relationship to Existing Modules:**

- **Attendance Module (existing):** Biometric tracking, leave, permission, comp-off, holidays
- **Users & Roles Module (existing):** System access, permissions, role assignments
- **Employee Management (NEW):** Recruitment, onboarding, personal records, payroll, performance, training, offboarding

---

## 2. Core Sub-Modules

### **2.1 Employee Master Data**

#### **Personal Information**

- **Basic Details**
  - Employee ID (auto-generated: EMP0001, EMP0002...)
  - Full name, preferred name/nickname
  - Date of birth, age calculation
  - Gender, marital status
  - Blood group
  - Profile photo upload
  - Contact information (personal mobile, email, emergency contact)

- **Address Management**
  - Current address (street, city, state, PIN, country)
  - Permanent address (with "Same as current" option)
  - Previous addresses history

- **Identity Documents**
  - PAN card (number, upload)
  - Aadhaar card (masked display for privacy)
  - Passport (number, issue/expiry dates)
  - Driving license
  - Voter ID
  - Document verification status and date

#### **Employment Details**

- **Job Information**
  - Designation/job title
  - Department (Sales, Warehouse, Accounts, Admin, etc.)
  - Reporting manager (hierarchical tree)
  - Employment type (permanent, contract, temporary, intern)
  - Employment status (active, on-leave, suspended, resigned, terminated)
  - Date of joining
  - Probation period (duration, end date, confirmation status)
  - Notice period (days)

- **Organizational Assignment**
  - Primary company
  - Primary branch/location
  - Multiple branch access (for field staff)
  - Division/product category assignment
  - Cost center allocation

- **Work Schedule**
  - Working days (Mon-Sat, Mon-Fri, etc.)
  - Shift timings (fixed/flexible/rotational)
  - Weekly off days
  - Work location (on-site, remote, hybrid)

#### **Financial Information**

- **Bank Details**
  - Bank name, branch
  - Account holder name
  - Account number, IFSC code
  - Account type (savings/current)
  - Primary account for salary (toggle)
  - UPI ID

- **Statutory Compliance**
  - PF (Provident Fund) number
  - ESI (Employee State Insurance) number
  - UAN (Universal Account Number)
  - Previous employment PF transfer status
  - Gratuity eligibility

---

### **2.2 Recruitment & Onboarding**

#### **Job Requisitions**

- **Requisition Management**
  - Position title and department
  - Number of openings
  - Job description and requirements
  - Experience level (fresher, 1-3 years, 3-5 years, 5+ years)
  - Salary range
  - Urgency level (immediate, 1 month, 3 months)
  - Approval workflow (department head → HR → management)
  - Requisition status (draft, open, on-hold, filled, cancelled)

#### **Candidate Management**

- **Applicant Tracking**
  - Candidate personal details
  - Resume upload (PDF/DOC)
  - Application source (job portal, referral, walk-in, website)
  - Applied position
  - Application date
  - Referrer details (if applicable)

- **Interview Pipeline**
  - Interview stages (screening, technical, HR, final)
  - Interview schedule (date, time, interviewer, mode)
  - Interview feedback (rating, comments, recommendation)
  - Stage status (scheduled, completed, passed, failed, no-show)
  - Offer status (pending, made, accepted, rejected)

- **Offer Management**
  - Offer letter generation (template-based)
  - Offer details (designation, CTC, joining date, location)
  - Offer approval workflow
  - Candidate acceptance/rejection tracking
  - Negotiation history

#### **Onboarding Workflow**

- **Pre-Joining**
  - Document collection checklist (PAN, Aadhaar, certificates, photos)
  - Background verification initiation
  - Medical fitness certificate requirement
  - Joining kit preparation (ID card, laptop, uniform)

- **Day-1 Checklist**
  - Welcome & orientation
  - System access setup (email, ERP login, biometric registration)
  - Document verification and original submission
  - Policy acknowledgment (code of conduct, confidentiality)
  - Team introduction
  - Workspace allocation

- **First Week/Month Milestones**
  - Training schedule
  - Buddy/mentor assignment
  - Probation review dates
  - Goal setting with manager

---

### **2.3 Payroll Management**

#### **Salary Structure**

- **Components**
  - **Earnings:**
    - Basic salary
    - House Rent Allowance (HRA)
    - Dearness Allowance (DA)
    - Conveyance allowance
    - Medical allowance
    - Special allowance
    - Performance incentive/bonus
    - Overtime pay
  - **Deductions:**
    - Provident Fund (employee contribution)
    - Employee State Insurance (ESI)
    - Professional Tax
    - Tax Deducted at Source (TDS/Income Tax)
    - Advance/loan recovery
    - Canteen/meal deduction
    - Other deductions

- **CTC Breakdown**
  - Cost to Company (CTC) calculation
  - In-hand salary calculation
  - Annual vs monthly views
  - Salary revision history with effective dates

#### **Payroll Processing**

- **Monthly Payroll**
  - Payroll cycle configuration (last working day, 1st of month, etc.)
  - Attendance integration (working days, leave, permission, late deductions)
  - Overtime calculation (hourly rate × extra hours)
  - Arrears and advance adjustments
  - Loan EMI deduction
  - Final net salary calculation

- **Payslip Generation**
  - Itemized earnings and deductions
  - Year-to-date (YTD) totals
  - Attendance summary (present, absent, leave, holidays)
  - PDF generation and email delivery
  - Payslip download portal for employees

- **Salary Disbursement**
  - Bank transfer file generation (NEFT/RTGS batch)
  - Cash/cheque payment tracking
  - Payment status (pending, processed, failed, completed)
  - Payment receipt and acknowledgment

#### **Statutory Compliance**

- **Provident Fund (PF)**
  - Monthly PF calculation (employee + employer contribution)
  - PF challan generation
  - ECR (Electronic Challan-cum-Return) file export
  - PF remittance tracking

- **Employee State Insurance (ESI)**
  - ESI eligibility check (salary threshold)
  - ESI contribution calculation
  - ESI challan generation
  - Monthly return filing

- **Professional Tax**
  - State-wise PT calculation
  - PT challan and payment tracking

- **Income Tax (TDS)**
  - Tax regime selection (old vs new)
  - Investment declaration (80C, 80D, HRA, etc.)
  - Projected tax calculation
  - Monthly TDS deduction
  - Form 16 generation (annual)
  - Quarterly TDS return (Form 24Q)

---

### **2.4 Leave & Benefits**

#### **Leave Management** (Enhanced from Attendance Module)

- **Leave Entitlements**
  - Opening balance for each leave type
  - Accrual rules (monthly/quarterly/annual)
  - Leave carry-forward policy
  - Encashment rules
  - Leave balance reports

- **Leave Types** (extends existing)
  - Casual Leave (CL)
  - Sick Leave (SL)
  - Earned Leave (EL) / Privilege Leave (PL)
  - Maternity Leave (26 weeks per law)
  - Paternity Leave
  - Bereavement Leave
  - Study Leave
  - Sabbatical Leave
  - Unpaid Leave
  - Comp-off (from Attendance Module)

- **Leave Policies**
  - Leave eligibility (probation vs confirmed)
  - Maximum leaves per month
  - Advance leave requests (days in advance)
  - Leave clubbing restrictions
  - Negative leave balance handling

#### **Employee Benefits**

- **Statutory Benefits**
  - Provident Fund
  - ESI medical coverage
  - Gratuity (after 5 years)
  - Bonus (annual, performance-based)

- **Company Benefits**
  - Health insurance (employee + family)
  - Accidental insurance
  - Life insurance
  - Food/meal allowance or cafeteria
  - Transport/fuel reimbursement
  - Mobile/internet reimbursement
  - Uniform allowance

- **Perks & Wellness**
  - Annual health checkup
  - Gym membership reimbursement
  - Education assistance for children
  - Festival bonus/gift vouchers
  - Employee referral bonus
  - Service awards (5 years, 10 years, etc.)

---

### **2.5 Performance Management**

#### **Goal Setting (OKRs/KPIs)**

- **Objectives & Key Results**
  - Quarterly/annual goals
  - Alignment with organizational objectives
  - Individual, team, and department goals
  - Goal weightage (importance)
  - Progress tracking (0-100%)
  - Milestone checkpoints

#### **Performance Appraisal**

- **Appraisal Cycle**
  - Annual/bi-annual appraisal periods
  - Self-appraisal submission
  - Manager review and rating
  - Normalization by department head
  - Final approval by HR/management

- **Rating System**
  - Rating scale (1-5 or Exceeds/Meets/Needs Improvement)
  - Competency assessment (technical, behavioral, leadership)
  - 360-degree feedback (peers, subordinates, manager)
  - Performance improvement plan (PIP) for low performers

- **Outcomes**
  - Promotion recommendations
  - Salary increment percentage
  - Bonus/incentive calculation
  - Training recommendations
  - Role change/redeployment

#### **Continuous Feedback**

- **Regular Check-ins**
  - Weekly/monthly 1-on-1 notes
  - Real-time feedback (praise, constructive criticism)
  - Project-based feedback
  - Peer recognition

---

### **2.6 Training & Development**

#### **Training Programs**

- **Training Catalogue**
  - Training name and description
  - Training type (induction, technical, soft skills, compliance, safety)
  - Mode (classroom, online, workshop, on-the-job)
  - Duration (hours/days)
  - Trainer (internal/external)
  - Target audience (all employees, by department, by role)

- **Training Calendar**
  - Scheduled sessions (date, time, venue/link)
  - Enrollment capacity
  - Registration/nomination process
  - Pre-requisites

#### **Training Management**

- **Enrollment & Attendance**
  - Employee nomination by manager
  - Self-enrollment (if allowed)
  - Attendance tracking
  - Completion status
  - Certificate issuance

- **Training Effectiveness**
  - Pre-training and post-training assessments
  - Feedback forms (content, trainer, delivery)
  - Training hours per employee (annual report)
  - Certification tracking (validity, renewal)

#### **Career Development**

- **Skill Matrix**
  - Employee skill inventory (technical, language, tools, certifications)
  - Skill level (beginner, intermediate, advanced, expert)
  - Skill gap analysis
  - Training recommendations

- **Career Pathing**
  - Career progression roadmap
  - Succession planning
  - Mentorship programs
  - Internal job postings

---

### **2.7 Disciplinary & Compliance**

#### **Attendance Discipline**

- **Late Arrivals & Early Departures**
  - Late punch-in threshold (e.g., >15 minutes)
  - Late arrival count per month
  - Deduction rules (half-day for >4 hours late)
  - Warning issuance

#### **Disciplinary Actions**

- **Incident Management**
  - Incident logging (violation type, date, description)
  - Violation categories (attendance, conduct, performance, policy breach, safety)
  - Witness statements
  - Evidence attachment

- **Action Workflow**
  - Verbal warning
  - Written warning (first, second, final)
  - Show cause notice
  - Suspension (with/without pay)
  - Termination/dismissal
  - Appeal process

#### **Compliance Tracking**

- **Mandatory Compliance**
  - Annual policy acknowledgment
  - Code of conduct certification
  - Safety training completion
  - Data privacy training
  - Anti-harassment policy acknowledgment

- **Audit Trail**
  - All disciplinary actions logged
  - Policy version tracking
  - Acknowledgment timestamps
  - Audit reports for labor inspections

---

### **2.8 Separation & Exit Management**

#### **Resignation**

- **Resignation Process**
  - Resignation submission (date, reason, last working day)
  - Notice period tracking (30/60/90 days)
  - Notice buyout option
  - Manager acceptance
  - HR approval

#### **Exit Workflow**

- **Exit Checklist**
  - Knowledge transfer (KT) to replacement/team
  - Project handover
  - Asset return (laptop, ID card, keys, books, uniform)
  - Exit interview scheduling
  - Final settlement calculation

- **Exit Interview**
  - Reason for leaving (better opportunity, compensation, work-life balance, etc.)
  - Manager feedback
  - Company improvement suggestions
  - Rehire eligibility flag

#### **Full & Final Settlement**

- **Dues Calculation**
  - **Payable:**
    - Salary for worked days
    - Unutilized leave encashment
    - Performance bonus (pro-rated)
    - Reimbursements pending
    - Gratuity (if eligible)
  - **Recoverable:**
    - Notice period shortfall
    - Advance/loan outstanding
    - Asset non-return penalty

- **Settlement Processing**
  - Settlement statement generation
  - Approval workflow (manager → HR → finance)
  - Payment processing
  - Experience and relieving letter issuance
  - Form 16 (for the year of exit)

---

## 3. User Interface Structure

### **Navigation (New Section: People/HR)**

```
People (new top-level section)
├── Employees                  [employees:view]
│   ├── All Employees (list, search, filters)
│   ├── Add Employee
│   └── Employee Profile (tabs: Personal, Employment, Documents, Payroll, Performance, Training, Attendance)
├── Recruitment                [recruitment:view]
│   ├── Job Requisitions
│   ├── Candidates (pipeline view)
│   └── Onboarding Tasks
├── Payroll                    [payroll:view]
│   ├── Run Payroll (monthly process)
│   ├── Payslips (search, download, email)
│   ├── Salary Structures
│   └── Statutory Compliance (PF, ESI, TDS)
├── Performance                [performance:view]
│   ├── Goals & OKRs
│   ├── Appraisals
│   └── Feedback
├── Training                   [training:view]
│   ├── Training Catalogue
│   ├── Training Calendar
│   └── Certifications
├── Compliance                 [employees:compliance]
│   ├── Policy Acknowledgments
│   ├── Disciplinary Actions
│   └── Audit Reports
├── Separation                 [employees:offboard]
│   ├── Resignations
│   ├── Exit Checklist
│   └── Full & Final Settlement
└── Reports                    [reports:view]
    ├── Headcount Reports
    ├── Turnover Analysis
    ├── Payroll Reports
    └── Training Reports
```

**Integration with Existing Attendance Module:**

```
Attendance (existing section - enhanced)
├── Live Track                 [attendance:view]
├── Attendance Details         [attendance:view]
├── Leave (linked to Employee Leave Management)
├── Permission
├── Comp-off
└── Holidays
```

---

## 4. Permissions

### **New Permission Set:**

```typescript
// Employee Master
"employees:view"; // View employee list and basic details
"employees:create"; // Add new employee
"employees:edit"; // Edit employee details
"employees:editSensitive"; // Edit salary, PF, documents
"employees:delete"; // Deactivate employee record
"employees:viewSalary"; // View salary and financial data
"employees:compliance"; // Manage compliance, disciplinary actions

// Recruitment
"recruitment:view"; // View job requisitions and candidates
"recruitment:manage"; // Create requisitions, manage candidates
"recruitment:interview"; // Conduct interviews, provide feedback
"recruitment:offer"; // Make offers

// Payroll
"payroll:view"; // View payroll data
"payroll:process"; // Run monthly payroll
"payroll:approve"; // Approve payroll for disbursement
"payroll:viewPayslips"; // View payslips (self or team)

// Performance
"performance:view"; // View performance data
"performance:setGoals"; // Set goals for self or team
"performance:appraise"; // Conduct appraisals for reportees
"performance:approve"; // Approve appraisals (dept head/HR)

// Training
"training:view"; // View training catalogue
"training:manage"; // Create and schedule training
"training:nominate"; // Nominate employees for training
"training:track"; // Track training completion

// Separation
"employees:offboard"; // Manage resignation and exit process
"employees:settlement"; // Process full & final settlement
```

### **Role Assignments:**

| Role                   | Permissions                                                                                                                  |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| **HR Manager**         | All `employees:*`, `recruitment:*`, `payroll:*`, `performance:*`, `training:*`, `attendance:manage`                          |
| **HR Executive**       | `employees:view`, `employees:edit`, `recruitment:manage`, `training:manage`, `attendance:view`                               |
| **Payroll Admin**      | `employees:view`, `employees:viewSalary`, `payroll:*`                                                                        |
| **Department Manager** | `employees:view`, `performance:appraise`, `training:nominate`, `attendance:approve` (for reportees)                          |
| **Employee (Self)**    | `employees:view` (self), `payroll:viewPayslips` (self), `performance:view` (self), `training:view`, `attendance:view` (self) |
| **Admin**              | All permissions                                                                                                              |

---

## 5. Data Types

### **Employee**

```typescript
export interface Employee {
  id: string;
  employeeCode: string; // EMP0001

  // Personal
  fullName: string;
  preferredName?: string;
  dateOfBirth: string;
  age: number; // calculated
  gender: "male" | "female" | "other";
  maritalStatus: "single" | "married" | "divorced" | "widowed";
  bloodGroup?: string;
  profilePhotoUrl?: string;
  personalMobile: string;
  personalEmail: string;
  emergencyContactName: string;
  emergencyContactNumber: string;
  emergencyContactRelation: string;

  // Address
  currentAddress: Address;
  permanentAddress: Address;
  sameAsCurrentAddress: boolean;

  // Identity Documents
  panNumber?: string;
  aadhaarNumber?: string; // masked
  passportNumber?: string;
  drivingLicenseNumber?: string;
  voterIdNumber?: string;
  documentsVerified: boolean;
  documentsVerifiedDate?: string;

  // Employment
  designation: string;
  department: string;
  reportingManagerId?: string;
  employmentType: "permanent" | "contract" | "temporary" | "intern";
  employmentStatus:
    "active" | "on-leave" | "suspended" | "resigned" | "terminated";
  dateOfJoining: string;
  probationPeriodDays: number;
  probationEndDate: string;
  confirmationDate?: string;
  noticePeriodDays: number;
  companyId: string;
  branchId: string;
  divisionIds: string[];

  // Work Schedule
  workingDays: string[]; // ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
  shiftType: "fixed" | "flexible" | "rotational";
  shiftTiming?: string; // "09:00-18:00"
  weeklyOffDays: string[]; // ["Sun"]
  workLocation: "on-site" | "remote" | "hybrid";

  // Financial
  bankAccounts: BankAccount[];
  primaryBankAccountId: string;
  pfNumber?: string;
  esiNumber?: string;
  uanNumber?: string;

  // System
  biometricId?: string; // links to AttendanceEmployee
  userId?: string; // links to User (if has system access)
  createdAt: string;
  createdBy: string;
  lastModifiedAt: string;
  lastModifiedBy: string;
}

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
}
```

### **Salary Structure**

```typescript
export interface SalaryStructure {
  id: string;
  employeeId: string;
  effectiveFrom: string;
  effectiveTo?: string; // null if current

  // Earnings
  basicSalary: Paise;
  hra: Paise;
  conveyanceAllowance: Paise;
  medicalAllowance: Paise;
  specialAllowance: Paise;
  otherEarnings: { label: string; amount: Paise }[];

  // Calculated
  grossSalary: Paise; // sum of all earnings
  ctc: Paise; // gross + employer PF + other benefits

  // Deductions (percentages or fixed amounts)
  pfEmployee: Paise; // typically 12% of basic
  pfEmployer: Paise; // typically 12% of basic (not deducted, adds to CTC)
  esi: Paise; // 0.75% of gross if gross <= ₹21,000
  professionalTax: Paise; // state-specific
  tds: Paise; // calculated monthly based on projections

  // Net Calculation
  netSalary: Paise; // gross - all deductions

  revisionReason?: string;
  approvedBy?: string;
  approvedAt?: string;
}
```

### **Payroll Record**

```typescript
export interface PayrollRecord {
  id: string;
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
    other: Paise;
    total: Paise;
  };

  netPayable: Paise;

  // Payment
  paymentMode: "bank-transfer" | "cash" | "cheque";
  paymentStatus: "pending" | "processed" | "paid" | "failed";
  paymentReference?: string; // UTR/cheque number
  paidOn?: string;

  // Statutory YTD
  ytdGross: Paise;
  ytdPf: Paise;
  ytdTds: Paise;

  payslipUrl?: string;

  processedBy: string;
  processedAt: string;
  approvedBy?: string;
  approvedAt?: string;
}
```

### **Performance Appraisal**

```typescript
export interface PerformanceAppraisal {
  id: string;
  employeeId: string;
  employeeName: string;
  appraisalPeriod: string; // "2024-Q1" or "2024"
  appraisalType: "annual" | "half-yearly" | "quarterly" | "probation";

  // Goals
  goals: {
    id: string;
    description: string;
    weightage: number; // percentage
    targetDate: string;
    status: "not-started" | "in-progress" | "completed" | "delayed";
    achievement: number; // 0-100%
    managerComments?: string;
  }[];

  // Ratings
  selfRating?: number; // 1-5
  managerRating?: number;
  normalizedRating?: number; // after dept head normalization
  finalRating: number;

  // Competencies
  competencies: {
    name: string; // "Technical Skills", "Communication", "Leadership"
    rating: number; // 1-5
    comments?: string;
  }[];

  // 360 Feedback (optional)
  peerFeedback?: { providerId: string; rating: number; comments: string }[];
  subordinateFeedback?: {
    providerId: string;
    rating: number;
    comments: string;
  }[];

  // Comments
  employeeComments?: string;
  managerComments: string;
  hrComments?: string;

  // Outcomes
  promotionRecommended: boolean;
  salaryIncrementPercent: number;
  bonusAmount?: Paise;
  trainingRecommendations: string[];
  performanceImprovementPlan: boolean;

  status:
    "draft" | "self-submitted" | "manager-review" | "hr-review" | "completed";

  selfSubmittedAt?: string;
  managerReviewedAt?: string;
  completedAt?: string;
}
```

### **Training Program**

```typescript
export interface TrainingProgram {
  id: string;
  code: string; // TRN001
  name: string;
  description: string;
  trainingType:
    | "induction"
    | "technical"
    | "soft-skills"
    | "compliance"
    | "safety"
    | "product"
    | "management";
  mode: "classroom" | "online" | "workshop" | "on-the-job" | "external";
  durationHours: number;
  trainerName?: string;
  trainerType: "internal" | "external";
  targetAudience: "all" | "department" | "role" | "custom";
  departmentFilter?: string[];
  roleFilter?: string[];
  mandatory: boolean;
  certificationProvided: boolean;
  certificationValidityDays?: number; // e.g., fire safety training valid for 365 days
  prerequisites?: string[];
  companyId: string;
  active: boolean;
  createdAt: string;
  createdBy: string;
}

export interface TrainingSession {
  id: string;
  trainingProgramId: string;
  trainingProgramName: string;
  sessionDate: string;
  startTime: string;
  endTime: string;
  venue?: string; // physical or online link
  maxParticipants?: number;
  enrolledCount: number;
  status: "scheduled" | "ongoing" | "completed" | "cancelled";
  companyId: string;
  branchId?: string;
}

export interface TrainingEnrollment {
  id: string;
  employeeId: string;
  employeeName: string;
  trainingSessionId: string;
  enrollmentType: "self" | "nominated" | "mandatory";
  nominatedBy?: string;
  enrolledAt: string;
  attended: boolean;
  attendanceMarkedAt?: string;
  preAssessmentScore?: number;
  postAssessmentScore?: number;
  feedback?: {
    contentRating: number; // 1-5
    trainerRating: number;
    deliveryRating: number;
    comments?: string;
  };
  certificateIssued: boolean;
  certificateUrl?: string;
  status: "enrolled" | "attended" | "completed" | "absent" | "cancelled";
}
```

---

## 6. Key Features

### **6.1 Employee Profile (360° View)**

- **Dashboard Tab:** Key metrics (attendance %, leaves taken, performance rating, training hours)
- **Personal Tab:** Bio-data, documents, contacts
- **Employment Tab:** Job details, reporting structure, work schedule
- **Payroll Tab:** Current salary structure, payslip history, YTD summary
- **Performance Tab:** Goals, ratings, feedback history
- **Training Tab:** Completed courses, certifications, upcoming sessions
- **Attendance Tab:** Monthly calendar, punch history, leave balance
- **Documents Tab:** Upload/download policy acknowledgments, offer letter, increment letters

### **6.2 Payroll Dashboard**

- Payroll calendar with processing status
- Monthly payroll summary cards (total employees, gross salary, net payable, deductions)
- One-click "Run Payroll" button with progress tracker
- Bulk payslip generation and email
- Bank file download for NEFT batch upload
- Statutory compliance checklist (PF, ESI, PT, TDS)

### **6.3 Recruitment Pipeline (Kanban View)**

- Drag-and-drop candidate cards across stages
- Stage-wise counts (Applied: 15 → Screening: 8 → Technical: 4 → HR: 2 → Offer: 1)
- Candidate quick actions (schedule interview, send email, reject)
- Interview feedback modal
- Offer letter generation and tracking

### **6.4 Performance Dashboard**

- Goal progress visualization (radial charts per employee)
- Team performance heatmap
- Rating distribution graph (bell curve)
- Appraisal cycle timeline
- Pending appraisals alert

### **6.5 Training Calendar**

- Monthly calendar view with scheduled sessions
- Session detail modal (description, trainer, enrollments)
- Enroll/nominate employees
- Attendance marking
- Certification download

---

## 7. Integration Points

### **With Existing Modules:**

- **Attendance Module:** Employee master linked via `biometricId`; leave balance synced
- **Users & Roles:** System access provisioned automatically on employee creation; role mapped to designation
- **Finance/Accounts:** Payroll integration for salary disbursement entries; PF/ESI liability posting
- **Reports:** Cross-module reports (headcount by branch, payroll expenses, training ROI)

### **External Systems:**

- **Biometric Devices:** Punch data via REST API or file import
- **Background Verification Services:** API integration for candidate checks
- **Income Tax Portal:** Form 16 download, TDS return filing
- **EPFO Portal:** ECR file upload, UAN activation
- **ESIC Portal:** Monthly challan and return filing
- **Payroll Banks:** NEFT/RTGS file format (SBI, HDFC, ICICI templates)

---

## 8. Reports

### **Employee Reports:**

- Headcount report (by company, branch, department, designation, employment type)
- Employee master list (with filters and export)
- Probation due report
- Birthday and anniversary list
- Employee turnover analysis (monthly/quarterly/annual)

### **Payroll Reports:**

- Monthly payroll register
- Bank transfer summary
- PF statement (employee + employer)
- ESI statement
- Professional tax summary
- TDS deduction report
- Salary revision report

### **Attendance Reports:**

- Monthly attendance summary (days present, absent, leave)
- Late arrival report
- Overtime report
- Leave balance report

### **Performance Reports:**

- Appraisal completion status
- Rating distribution
- Goal achievement trends
- Performance improvement plan (PIP) tracker

### **Training Reports:**

- Training hours per employee
- Training completion rate
- Certification expiry tracker
- Training effectiveness (pre vs post scores)

### **Compliance Reports:**

- Policy acknowledgment status
- Disciplinary action summary
- Mandatory training compliance
- Document verification status

---

## 9. Implementation Phases

### **Phase 13 (Current):**

- Design specification (this document)
- UI wireframes and mockups
- Database schema design
- Permission definitions

### **Phase 14 (Foundation):**

- Employee master data model and CRUD
- Basic employee profile UI
- Integration with existing Attendance and Users modules
- Employee list, search, and filters

### **Phase 15 (Payroll Core):**

- Salary structure management
- Monthly payroll processing engine
- Payslip generation (PDF)
- Bank transfer file export
- Statutory compliance (PF, ESI, PT calculations)

### **Phase 16 (Recruitment & Performance):**

- Job requisition and candidate management
- Interview pipeline and feedback
- Onboarding workflow
- Goal setting and performance appraisal
- Training catalogue and enrollment

### **Phase 17 (Advanced Features):**

- TDS calculation and Form 16 generation
- Leave accrual and encashment
- Full & final settlement automation
- Disciplinary action workflow
- Advanced reports and analytics

### **Phase 18 (Production & Compliance):**

- Statutory return filing (ECR, ESI, TDS)
- Background verification integration
- Payroll bank integration
- Audit trail and compliance reports
- Mobile app for employee self-service

---

## 10. Success Metrics

- **Payroll Accuracy:** 99.9% error-free payslips
- **Payroll Processing Time:** <2 hours for 100 employees (manual entry to bank file)
- **Employee Self-Service Adoption:** 80%+ employees accessing payslips digitally
- **Recruitment Time-to-Hire:** Reduce by 30% with pipeline automation
- **Appraisal Completion:** 100% on-time completion
- **Training Compliance:** 95%+ completion for mandatory training
- **Turnover Rate:** Monitor monthly and identify trends early

---

## 11. Security & Privacy

- **Salary Data:** Visible only to HR, Payroll Admin, and the employee themselves
- **Sensitive Documents:** PAN, Aadhaar encrypted at rest; Aadhaar masked in UI
- **Audit Trail:** All salary changes, promotions, and separations logged with timestamp and user
- **Role-Based Access:** Managers see only their reportees; HR sees all
- **Data Retention:** Employee records retained for 7 years post-separation (labor law compliance)
- **DPDP Compliance:** Employee consent for data processing; right to access and correction

---

## 12. Future Enhancements

- **AI-Powered Recruitment:** Resume parsing, candidate matching, interview scheduling automation
- **Predictive Analytics:** Attrition risk prediction, performance forecasting
- **Learning Management System (LMS):** E-learning content, quizzes, gamification
- **Employee Engagement:** Pulse surveys, feedback, recognition programs
- **Expense Management:** Travel and expense claims integrated with payroll
- **Asset Management:** Laptop, mobile, furniture assignment and tracking
- **Helpdesk Integration:** HR query ticketing system
- **Mobile App:** Employee self-service on mobile (attendance, leave, payslip, training enrollment)

---

## 13. Related Documents

- `ATTENDANCE-MODEL.md` - Attendance tracking (existing module)
- `REDESIGN-PLAN.md` - Overall system design
- `ADMIN-GUIDE.md` - Administrator procedures
- `ADMINISTRATION-MODULE.md` - System administration (companion module)
- `DATA-LAYER.md` - Data persistence and migration
- `REPORTS-MODEL.md` - Reporting framework
