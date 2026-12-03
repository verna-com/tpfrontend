# HHYS Inframart - Complete Module Architecture

## System Overview with New Modules

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         HHYS INFRAMART ERP SYSTEM                            │
│                     (Multi-Company, Multi-Branch, Multi-Division)             │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│                              USER INTERFACE LAYER                             │
│  Next.js 16 App Router │ React 19 │ Tailwind CSS 4 │ shadcn/Radix UI        │
└─────────────────────────────────────────────────────────────────────────────┘
                                        │
                    ┌───────────────────┴────────────────────┐
                    ▼                                        ▼
        ┌──────────────────────┐              ┌──────────────────────┐
        │  TanStack Query      │              │  Zustand State       │
        │  (Data Fetching)     │              │  (UI/Session)        │
        └──────────────────────┘              └──────────────────────┘
                    │
                    ▼
        ┌──────────────────────────────────────────────────────────────┐
        │                    SERVICE PORTS (Interfaces)                 │
        │  Port/Adapter Pattern - Swappable Backend Implementations     │
        └──────────────────────────────────────────────────────────────┘
                    │
        ┌───────────┴───────────────────────────────────┐
        │           │               │                   │
        ▼           ▼               ▼                   ▼
    ┌────────┐ ┌────────┐ ┌──────────────┐ ┌──────────────────┐
    │  Mock  │ │  MSW   │ │ HTTP Adapter │ │ Future: GraphQL  │
    │ (Dev)  │ │ (Test) │ │ (Production) │ │   or gRPC        │
    └────────┘ └────────┘ └──────────────┘ └──────────────────┘


═════════════════════════════════════════════════════════════════════════════
                            MODULE BREAKDOWN
═════════════════════════════════════════════════════════════════════════════

┌───────────────────────────────────────────────────────────────────────────┐
│ 1. DASHBOARD & HOME                                                        │
├───────────────────────────────────────────────────────────────────────────┤
│ • Role-based dashboards (Owner, Manager, Sales, Warehouse, Accountant)    │
│ • KPI cards (Sales, Receivables, Payables, Stock Value)                   │
│ • Charts (Income vs Expense trends)                                       │
│ • Activity feed (Recent invoices, stock movements, approvals)             │
│ • Low stock and out-of-stock alerts                                       │
└───────────────────────────────────────────────────────────────────────────┘

┌───────────────────────────────────────────────────────────────────────────┐
│ 2. SALES & BILLING                                                         │
├───────────────────────────────────────────────────────────────────────────┤
│ • Customer Management (master data, credit limits, pricing tiers)         │
│ • Quotations (create, approve, convert to order)                          │
│ • Sales Orders (pending, confirmed, partially fulfilled)                  │
│ • Invoices (GST-compliant, multi-line items, discounts, taxes)           │
│ • Counter/POS Billing (fast checkout, barcode scanning)                   │
│ • Credit Notes & Returns                                                  │
│ • Payment Receipts (cash, cheque, bank transfer, UPI)                     │
│ • Customer Ledger (outstanding, aging, payment history)                   │
└───────────────────────────────────────────────────────────────────────────┘

┌───────────────────────────────────────────────────────────────────────────┐
│ 3. INVENTORY MANAGEMENT                                                    │
├───────────────────────────────────────────────────────────────────────────┤
│ • Stock Dashboard (current stock, valuation, low/out-of-stock)           │
│ • Product Master (600+ products, 1500+ variants)                          │
│   - Multi-level categories, brands, units, attributes                     │
│   - Multi-unit conversions (box→pieces→sq.ft→sq.m)                       │
│   - Price lists (MRP, Retail, Dealer, Contractor, Project)               │
│   - HSN/GST configuration                                                 │
│   - SKU/barcode generation                                                │
│ • Stock Movements (GRN, sales, adjustments, transfers)                    │
│ • Stock Ledger (transaction history per product)                          │
│ • Batch & Serial Tracking                                                 │
│ • Location Management (branch-wise, godown-wise)                          │
│ • Stock Adjustments & Transfers                                           │
│ • Stock Counts (physical verification)                                    │
│ • Alerts (reorder levels, expiry notifications)                           │
└───────────────────────────────────────────────────────────────────────────┘

┌───────────────────────────────────────────────────────────────────────────┐
│ 4. PURCHASING & PROCUREMENT                                                │
├───────────────────────────────────────────────────────────────────────────┤
│ • Supplier Management (master data, payment terms, bank details)          │
│ • Purchase Requisitions                                                   │
│ • Purchase Orders (create, approve, send to supplier)                     │
│ • Goods Receipt Notes (GRN) (receive against PO, quality check)          │
│ • Supplier Bills (record invoice, three-way matching)                     │
│ • Purchase Returns (defective goods, excess delivery)                     │
│ • Supplier Payments (record payments, allocate to bills)                  │
│ • Supplier Ledger (outstanding payables, aging)                           │
│ • Landed Cost Allocation                                                  │
└───────────────────────────────────────────────────────────────────────────┘

┌───────────────────────────────────────────────────────────────────────────┐
│ 5. ACCOUNTS & FINANCE                                                      │
├───────────────────────────────────────────────────────────────────────────┤
│ • Receivables (customer-wise outstanding, aging analysis)                 │
│ • Payables (supplier-wise outstanding, aging analysis)                    │
│ • Receipts (record customer payments, allocate to invoices)               │
│ • Payments (record supplier payments, allocate to bills)                  │
│ • Bank Reconciliation                                                     │
│ • Payment Mode Masters (Cash, Cheque, NEFT, RTGS, UPI)                   │
│ • Bank Account Management                                                 │
│ • Financial Year Management                                               │
│ • GST Returns (preparation, reconciliation)                               │
└───────────────────────────────────────────────────────────────────────────┘

┌───────────────────────────────────────────────────────────────────────────┐
│ 6. REPORTS & ANALYTICS                                                     │
├───────────────────────────────────────────────────────────────────────────┤
│ • Sales Reports (by product, category, branch, customer, period)          │
│ • Purchase Reports (by product, supplier, period)                         │
│ • Stock Reports (stock summary, valuation, movement, aging)               │
│ • Financial Reports (P&L, balance sheet, cash flow)                       │
│ • Receivables Reports (aging, customer-wise, overdue)                     │
│ • Payables Reports (aging, supplier-wise, due)                            │
│ • Tax Reports (GST summary, HSN-wise, return preparation)                 │
│ • Custom Reports (filters, grouping, pivot, export)                       │
│ • Export (CSV, Excel, PDF)                                                │
└───────────────────────────────────────────────────────────────────────────┘

┌───────────────────────────────────────────────────────────────────────────┐
│ 7. ATTENDANCE MANAGEMENT (Existing)                                        │
├───────────────────────────────────────────────────────────────────────────┤
│ • Live Track (biometric punch feed, running totals)                       │
│ • Attendance Details (monthly calendar, punch history)                    │
│ • Leave Management (casual, sick, earned, comp-off)                       │
│   - Leave application, approval workflow                                  │
│   - Leave balance tracking                                                │
│ • Permission Requests (short-time, paid/unpaid)                           │
│ • Comp-off Management                                                     │
│ • Holiday Calendar (public holidays)                                      │
│ • Attendance Reports (monthly summary, late arrivals, overtime)           │
└───────────────────────────────────────────────────────────────────────────┘

┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃ 8. EMPLOYEE MANAGEMENT (NEW)                                               ┃
┣━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┫
┃ 8.1 Employee Master Data                                                   ┃
┃   • Personal Information (bio-data, contacts, emergency contacts)          ┃
┃   • Address Management (current, permanent)                                ┃
┃   • Identity Documents (PAN, Aadhaar, Passport, DL, Voter ID)             ┃
┃   • Employment Details (designation, department, reporting manager)        ┃
┃   • Financial Information (bank accounts, PF, ESI, UAN)                    ┃
┃                                                                             ┃
┃ 8.2 Recruitment & Onboarding                                               ┃
┃   • Job Requisitions (position details, approval workflow)                 ┃
┃   • Candidate Management (applicant tracking, resume uploads)              ┃
┃   • Interview Pipeline (screening → technical → HR → offer)                ┃
┃   • Offer Management (offer letter generation, acceptance tracking)        ┃
┃   • Onboarding Workflow (pre-joining, Day-1, first week/month)            ┃
┃                                                                             ┃
┃ 8.3 Payroll Management                                                     ┃
┃   • Salary Structure (basic, HRA, allowances, deductions, CTC)            ┃
┃   • Monthly Payroll Processing (attendance integration, calculations)      ┃
┃   • Payslip Generation (PDF, email delivery, employee portal)             ┃
┃   • Salary Disbursement (bank file generation, payment tracking)           ┃
┃   • Statutory Compliance:                                                  ┃
┃     - Provident Fund (PF) calculation and ECR file export                  ┃
┃     - Employee State Insurance (ESI) calculation and return                ┃
┃     - Professional Tax (PT) calculation                                    ┃
┃     - Tax Deducted at Source (TDS) calculation and Form 16                 ┃
┃                                                                             ┃
┃ 8.4 Leave & Benefits                                                       ┃
┃   • Leave Entitlements (opening balance, accrual, carry-forward)          ┃
┃   • Leave Types (Casual, Sick, Earned, Maternity, Paternity, etc.)       ┃
┃   • Leave Policies (eligibility, encashment rules)                         ┃
┃   • Employee Benefits (health insurance, meal, transport, wellness)        ┃
┃                                                                             ┃
┃ 8.5 Performance Management                                                 ┃
┃   • Goal Setting (OKRs/KPIs, quarterly/annual goals)                      ┃
┃   • Performance Appraisal (self-review, manager review, 360° feedback)    ┃
┃   • Competency Assessment (technical, behavioral, leadership)              ┃
┃   • Outcomes (promotions, increments, bonuses, PIP)                        ┃
┃                                                                             ┃
┃ 8.6 Training & Development                                                 ┃
┃   • Training Catalogue (induction, technical, soft skills, compliance)     ┃
┃   • Training Calendar (scheduling, enrollment, attendance)                 ┃
┃   • Training Effectiveness (pre/post assessments, feedback)                ┃
┃   • Certifications (tracking, validity, renewals)                          ┃
┃   • Skill Matrix (employee skills inventory, gap analysis)                 ┃
┃                                                                             ┃
┃ 8.7 Disciplinary & Compliance                                              ┃
┃   • Attendance Discipline (late arrivals, deduction rules)                 ┃
┃   • Disciplinary Actions (warnings, suspension, termination)               ┃
┃   • Policy Acknowledgments (code of conduct, confidentiality)              ┃
┃   • Compliance Tracking (mandatory training, certifications)               ┃
┃                                                                             ┃
┃ 8.8 Separation & Exit Management                                           ┃
┃   • Resignation Process (notice period, exit checklist)                    ┃
┃   • Exit Interview (feedback, rehire eligibility)                          ┃
┃   • Full & Final Settlement (dues calculation, recoveries, net payable)    ┃
┃   • Documents (relieving letter, experience certificate, Form 16)          ┃
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛

┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃ 9. ADMINISTRATION (NEW)                                                    ┃
┣━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┫
┃ 9.1 System Administration                                                  ┃
┃   • System Health Dashboard (service status, performance metrics)          ┃
┃   • Activity Monitor (live sessions, failed logins, resource usage)        ┃
┃   • System Configuration (environment, feature flags, maintenance mode)    ┃
┃   • Email & Notifications (SMTP config, templates, delivery logs)          ┃
┃   • Scheduled Jobs (backup, reports, archival, cleanup)                    ┃
┃                                                                             ┃
┃ 9.2 Security & Compliance                                                  ┃
┃   • Security Center:                                                        ┃
┃     - Two-factor authentication (2FA) enforcement                           ┃
┃     - Password policies (complexity, expiry, history)                       ┃
┃     - IP whitelisting/blacklisting                                          ┃
┃     - API key management                                                    ┃
┃   • Audit & Compliance:                                                    ┃
┃     - Security audit log (login attempts, permission changes)               ┃
┃     - DPDP compliance (data access requests, deletion logs)                 ┃
┃     - Regulatory reporting (GST audit trail, e-invoice logs)                ┃
┃   • Threat Detection:                                                      ┃
┃     - Suspicious activity alerts (unusual locations, rapid API calls)       ┃
┃     - Brute force detection and account lockout                             ┃
┃     - Data export monitoring                                                ┃
┃                                                                             ┃
┃ 9.3 Data Management                                                        ┃
┃   • Backup & Recovery:                                                     ┃
┃     - Manual/scheduled backup configuration                                 ┃
┃     - Backup verification and integrity checks                              ┃
┃     - Point-in-time recovery                                                ┃
┃     - Disaster recovery procedures                                          ┃
┃   • Data Import/Export:                                                    ┃
┃     - Bulk operations (master data, opening balances)                       ┃
┃     - Migration tools from legacy systems                                   ┃
┃     - Data validation and error reporting                                   ┃
┃   • Data Quality:                                                          ┃
┃     - Duplicate detection (customers, suppliers, products)                  ┃
┃     - Orphaned record identification                                        ┃
┃     - Data consistency checks                                               ┃
┃                                                                             ┃
┃ 9.4 Integration Management                                                 ┃
┃   • External Integrations:                                                 ┃
┃     - E-Invoice & E-Way Bill (GST portal, IRN generation)                  ┃
┃     - Payment Gateways (Razorpay, PayU, webhook management)                ┃
┃     - Banking & Reconciliation (statement import, auto-reconcile)           ┃
┃     - Third-party Services (SMS, email, cloud storage)                      ┃
┃   • API Management:                                                        ┃
┃     - API key generation and rotation                                       ┃
┃     - Webhook configuration                                                 ┃
┃     - Rate limiting and usage analytics                                     ┃
┃   • Integration Logs (request/response logs, failure retry, health)        ┃
┃                                                                             ┃
┃ 9.5 License & Subscription                                                 ┃
┃   • Subscription Details (plan type, user seat limits, storage quota)      ┃
┃   • Usage Tracking (monthly active users, document counts, API calls)      ┃
┃   • Billing & Renewals (subscription expiry alerts, payment history)       ┃
┃                                                                             ┃
┃ 9.6 Logging & Diagnostics                                                  ┃
┃   • System Logs (error logs, warnings, searchable audit trail)             ┃
┃   • Diagnostic Tools (health checks, slow query ID, performance profile)   ┃
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛

┌───────────────────────────────────────────────────────────────────────────┐
│ 10. ADMIN & SETTINGS (Existing)                                            │
├───────────────────────────────────────────────────────────────────────────┤
│ • Masters:                                                                 │
│   - Categories, Brands, Units, Attributes                                  │
│   - Tax & HSN Configuration                                                │
│   - Price Lists                                                            │
│   - Divisions, Branches, Locations                                         │
│ • Users & Roles (user management, role assignment, permissions)            │
│ • Settings:                                                                │
│   - General (locale, currency, date format, financial year)                │
│   - Accounts (payment terms, credit policies)                              │
│   - Data (import/export formats, data retention)                           │
└───────────────────────────────────────────────────────────────────────────┘


═════════════════════════════════════════════════════════════════════════════
                        CROSS-MODULE INTEGRATION
═════════════════════════════════════════════════════════════════════════════

┌─────────────────┐         ┌──────────────────┐         ┌─────────────────┐
│   Attendance    │────────▶│     Employee     │◀────────│   Users &       │
│   (Biometric)   │         │   Management     │         │   Roles         │
└─────────────────┘         └──────────────────┘         └─────────────────┘
        │                           │                              │
        │                           ▼                              │
        │                   ┌──────────────┐                      │
        └──────────────────▶│   Payroll    │◀─────────────────────┘
                            │  Processing  │
                            └──────────────┘
                                    │
                                    ▼
                            ┌──────────────┐
                            │  Accounts &  │
                            │   Finance    │
                            └──────────────┘

┌─────────────────┐         ┌──────────────────┐         ┌─────────────────┐
│   Products &    │────────▶│    Inventory     │◀────────│   Purchasing    │
│   Pricing       │         │   (Stock)        │         │   (GRN)         │
└─────────────────┘         └──────────────────┘         └─────────────────┘
        │                           │                              │
        │                           ▼                              │
        │                   ┌──────────────┐                      │
        └──────────────────▶│    Sales     │                      │
                            │  (Invoicing) │                      │
                            └──────────────┘                      │
                                    │                              │
                                    ▼                              ▼
                            ┌──────────────────────────────────────┐
                            │      Accounts & Finance              │
                            │  (Receivables, Payables, Ledgers)    │
                            └──────────────────────────────────────┘

┌─────────────────┐
│ Administration  │◀───── ALL MODULES (Security, Audit, Backup, Integration)
│    (System)     │
└─────────────────┘


═════════════════════════════════════════════════════════════════════════════
                            TECHNOLOGY STACK
═════════════════════════════════════════════════════════════════════════════

Frontend:
├── Next.js 16 (App Router, React 19)
├── TypeScript (strict mode)
├── Tailwind CSS 4
├── Radix UI / shadcn components
├── TanStack Query (data fetching & caching)
├── TanStack Table (advanced tables)
├── Zustand (client state)
├── React Hook Form + Zod (forms & validation)
├── Recharts (charts & analytics)
├── date-fns (date formatting)
├── cmdk (command palette)
├── sonner (notifications)
└── next-themes (light/dark mode)

Backend (Future):
├── Node.js / Python / Go (TBD)
├── PostgreSQL / MySQL (database)
├── Redis (caching)
├── Bull / Agenda (job queue)
├── JWT / OAuth (authentication)
└── REST / GraphQL (API)

Testing:
├── Vitest (unit tests)
├── Testing Library (component tests)
├── Playwright (e2e tests)
├── MSW (API mocking)
└── fast-check (property-based testing)

DevOps:
├── Docker (containerization)
├── GitHub Actions (CI/CD)
├── Sentry (error tracking)
├── Lighthouse (performance)
└── ESLint + Prettier (code quality)


═════════════════════════════════════════════════════════════════════════════
                            MODULE STATISTICS
═════════════════════════════════════════════════════════════════════════════

EXISTING MODULES (Before):
├── 10 core modules
├── 33 feature folders
├── 99 routes
├── 60 navigation entries
├── ~11,500 TypeScript files
└── 28 unit tests + 6 e2e tests

NEW MODULES (Added):
├── 2 major modules (Administration, Employee Management)
├── 15 sub-modules (8 Employee + 6 Admin + 1 existing Attendance)
├── 20+ new pages
├── 32 new permissions
├── 4 new roles
├── 60+ new data types (interfaces)
├── 3,450 lines of new code (docs + types)
└── Integration with existing modules

TOTAL SYSTEM (After):
├── 12 core modules
├── 35+ feature folders
├── 115+ routes
├── 80+ navigation entries
├── 92+ data types (interfaces)
├── 65+ permissions
├── 11+ roles
└── Complete ERP + HCM solution


═════════════════════════════════════════════════════════════════════════════
                        DEVELOPMENT TIMELINE
═════════════════════════════════════════════════════════════════════════════

Phase 13 (Current) - Prototype Stabilization:
└── Design specifications, UI/UX mockups, permission definitions (COMPLETE)

Phase 14 (3-4 weeks) - Backend Foundation:
├── Database schema design and migrations
├── Service layer (ports and adapters)
├── API endpoints
└── Authentication & authorization

Phase 15 (4-6 weeks) - Core Features:
├── Employee master CRUD & profile UI
├── System status dashboard
├── Security center
├── Payroll processing engine
└── Backup/restore functionality

Phase 16 (4-5 weeks) - Advanced Features:
├── Recruitment pipeline
├── Performance appraisal
├── Training management
├── Data quality tools
└── Integration management

Phase 17 (4-5 weeks) - Complete Features:
├── Full & final settlement
├── Scheduled jobs management
├── DPDP compliance
└── Advanced reporting

Phase 18 (2-3 weeks) - Production Hardening:
├── Comprehensive testing
├── Security audit
├── Performance optimization
└── User training

TOTAL: 17-23 weeks (4-5.5 months)


═════════════════════════════════════════════════════════════════════════════
                            KEY SUCCESS METRICS
═════════════════════════════════════════════════════════════════════════════

Administration Module:
├── System uptime: ≥99.9%
├── Backup success rate: 100%
├── Security incident response: <5 min detect, <30 min contain
├── Data quality: <1% duplicates/orphaned records
└── Integration reliability: ≥99% success rate

Employee Management Module:
├── Payroll processing: <2 hours for 100 employees
├── Payroll accuracy: 99.9% error-free
├── Recruitment time-to-hire: 30% reduction
├── Appraisal completion: 100% on-time
├── Training compliance: 95%+ for mandatory training
└── Employee self-service adoption: 80%+

Overall System:
├── User productivity: 60% reduction in admin time
├── Data accuracy: 99%+ across all modules
├── Report generation: <5 seconds for standard reports
├── Mobile responsiveness: 100% features accessible
└── User satisfaction: ≥4.5/5 average rating
```
