# HHYS completion roadmap

## Current assessment

The repository is a verified **frontend prototype** with typed domain models, mock services, pure business-rule engines, route coverage, permissions for UI shaping, audit/reporting screens, Docker/HTTP scaffolding, and 98 buildable routes. It is not yet safe to use as a live ERP: identity, authorization, persistence, atomic posting, statutory integrations, observability, migration and browser-level quality gates remain incomplete.

The project-root `TODO.md` still shows Phase 2 tasks as open even though the Product Master code exists. Treat those checkboxes as an acceptance-evidence backlog to reconcile in Phase 13, rather than as evidence that Phase 2 must be rebuilt.

## Phase 13 — Stabilize the existing prototype

**Goal:** turn the present demo into a consistently tested release candidate before connecting real data.

- Reconcile the Phase 2–12 plans, routes, models, services and tests into one accurate completion matrix; close only items with executable acceptance evidence.
- Add Playwright and axe smoke tests for login, scope switching, command palette, responsive breakpoints, permission-gated cost data, a stock posting, an invoice preview, an approval decision, export, audit view and settings.
- Add visual-regression baselines for the shell, command palette, dialogs, mobile drawer, data table and the highest-use module pages.
- Complete an accessibility pass: keyboard focus order, dialogs, tables, labels, reduced motion and colour contrast in light/dark modes.
- Replace one-off layout patterns with the shared layout primitives where the audit finds duplication; keep tables horizontally scrollable and forms/actions responsive.
- Resolve or formally accept the five development-only dependency advisories once a Next 16-compatible upgrade path exists.

**Exit gate:** CI runs typecheck, lint, formatting, unit tests, browser smoke tests and axe checks; critical responsive routes have reviewed screenshots; all existing TODO status is accurate.

## Phase 14 — Real identity, authorization and API foundation

**Goal:** replace demo identity and in-memory access control without changing feature UI contracts.

- Choose the backend runtime, database, hosting region, identity provider and tenancy model before implementation.
- Implement authenticated `/v1/me`, organization scope/grants, role permissions, session expiry, password/SSO policy, CSRF protection and secure HttpOnly cookies.
- Complete the existing HTTP data-provider boundary with OpenAPI-generated or contract-tested clients, problem responses, retries, idempotency keys and correlation IDs.
- Enforce company, branch and division scope on the server for every read and mutation; remove demo role switching outside development mode.
- Move mutable data from mocks to migrations, repositories and transaction-safe services; retain mock mode only for development/demo.

**Exit gate:** no production decision depends on client-side permission checks; unauthorized records cannot be retrieved through the API; contract tests pass in mock and HTTP modes.

## Phase 15 — Transactional core: masters, inventory and accounting

**Goal:** make the operational core durable and financially reconcilable.

- Persist product/master data, prices, units, tax configuration, locations, batches, serials, stock ledger, counts, transfers and adjustments.
- Implement atomic document posting across numbering, stock movement, costing, ledger effects and audit records.
- Implement server-authoritative costing, negative-stock policy, reservation/concurrency controls, batch/serial tracking and reversals.
- Persist party ledgers, allocations, ageing, receipts, payables, bank/cheque handling and reconciliation rules.
- Confirm GST/HSN, legal entities, branches, price lists, SKU/barcode rules, units and opening-balance policy with HHYS before loading live values.

**Exit gate:** stock and financial balances reconcile from append-only ledgers; reversal paths are tested; concurrent posting cannot create duplicate numbers or negative/inconsistent stock outside policy.

## Phase 16 — Complete sales, purchasing and statutory workflows

**Goal:** remove current operational stubs and support end-to-end order-to-cash and procure-to-pay.

- Complete quotations, sales orders, challans, invoices, returns, debit/credit notes, payment allocation, counter billing and customer credit checks.
- Complete requisitions, purchase orders, GRNs, supplier bills, returns, landed cost, three-way matching, supplier payments and AP ageing.
- Add approved e-invoice, e-way-bill, payment gateway/bank and messaging integrations only after vendor, compliance and credential decisions are approved.
- Define document numbering, cancellation, amendment, discount, tax, credit-limit, stock-reservation and reconciliation rules with finance and operations owners.

**Exit gate:** one controlled branch can complete and reverse each business flow end-to-end, with stock, tax, ledger and audit results reconciled.

## Phase 17 — Workflow, group operations, reports and CRM

**Goal:** make policy-driven decisions and management views trustworthy across the group.

- Move approval policies, delegations, segregation checks, escalation and automation from prototype behavior to server-enforced workflow jobs.
- Complete inter-company transfers, settlement, elimination, group receivables/payables and consolidated reporting with real accounting treatment.
- Define report ownership, freshness, filters, export limits, scheduled delivery and reconciliation statements; implement server-side report execution and caching.
- Build the missing CRM/enquiry/follow-up pipeline if it remains in business scope; do not treat the current dashboard as CRM.
- Add notification delivery preferences, queues, retry/dead-letter handling and operational dashboards.

**Exit gate:** approvals cannot be bypassed through an API call; reports reconcile to source ledgers; group balances and eliminations have finance sign-off.

## Phase 18 — Migration, security, pilot and production rollout

**Goal:** move from a verified system to a controlled live rollout.

- Build resumable, idempotent import pipelines for organizations, users, masters, prices, opening stock, batches, open orders and open receivables/payables.
- Run dry-run migrations and reconcile counts, quantities and financial totals against the legacy system before every cutover rehearsal.
- Add production observability: structured logs, metrics, tracing, alerts, backups, restore drills, retention, rate limiting, encryption and incident runbooks.
- Complete DPDP/privacy review, data residency, RPO/RTO, security testing, dependency scanning and external penetration testing.
- Pilot one company/branch with parallel run, UAT sign-off, training, support ownership and a tested rollback plan before progressive rollout.

**Exit gate:** successful restore and migration rehearsals, no unresolved critical UAT/security defects, signed operational ownership, and pilot reconciliation targets met.

## Decisions required before Phase 14

- Approved legal entities, GST registrations, branches, divisions, brand assets and Malayalam localisation scope.
- Backend/database/hosting/identity choices, India data-residency requirements, retention period, RPO/RTO and backup ownership.
- Finance-approved tax, invoice-numbering, costing, stock, price, discount, credit, approval and inter-company policies.
- Integration vendors and credentials for e-invoice, e-way bill, payment/bank, messaging and document storage.
