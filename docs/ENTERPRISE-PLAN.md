# Enterprise implementation plan

Status: **deferred**. Current work is frontend only and follows [`FRONTEND-PLAN.md`](./FRONTEND-PLAN.md). Keep this document as the reference for when a backend is approved. Originally drafted 27 Oct 2026. This plan turns the roadmap's Phases 13–18 ([`PHASE-ROADMAP.md`](./PHASE-ROADMAP.md)) into concrete technology choices, repository structure and work items. Phase numbers match that roadmap. Nothing in this plan has been implemented yet.

## 1. Where the codebase stands

**Solid foundations to keep**

- Next.js 16 / React 19 / strict TypeScript (`noUncheckedIndexedAccess`), Tailwind 4, Radix/shadcn, TanStack Query + Table, react-hook-form + Zod 4, Zustand. Lint, typecheck and 28 unit tests pass.
- About 26k lines in `src`, covering 98 routes: product master, masters, sales, purchasing, inventory, accounts, group/inter-company, workflow/approvals, reports, audit.
- The business rules are pure engines (`sales-tax.ts`, `purchase-engine.ts`, `accounts-engine.ts`, `group-engine.ts`, `workflow-engine.ts`) with tests. These can be moved into a shared package and reused by the backend.
- Design docs already define the target: REST + RFC 9457 errors, ETag/If-Match, Idempotency-Key, integer paise, cursor pagination, BFF cookie auth, append-only ledgers, hash-chained audit.

**Gaps and defects found in this review**

| #   | Finding                                                                                                                                                                                                                 | Where                                                                                      | Impact                                                        |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| G1  | About 226 files are modified or untracked. Only 3 commits exist, and most modules exist only in the working tree.                                                                                                       | repo                                                                                       | Work can be lost; changes can't be reviewed                   |
| G2  | Hooks import concrete mock services directly. `createProvider`/`DataProvider` exist but nothing uses them. Some feature files import `@/mocks` directly.                                                                | `src/hooks/*`, `src/lib/api/data-provider.ts`, `src/features/inventory/inventory-page.tsx` | Switching to HTTP would mean editing every hook               |
| G3  | Domain models hold money as float rupees, and the engines convert to paise internally (`paise(quantity * rate)`). The API contract says integer paise.                                                                  | `src/services/sales-tax.ts`, `purchase-engine.ts`, `src/types/*`                           | Rounding drift; the wire format doesn't match the models      |
| G4  | The API client builds correlation and idempotency IDs from `Date.now()+Math.random()`, hard-codes `X-Scope-Company: permitted`, calls `JSON.parse` on any error body, and its `hybrid` mode behaves the same as `http`. | `src/lib/api/client.ts`                                                                    | Key collisions; crashes on non-JSON 502s; scope is never sent |
| G5  | Authentication and authorization run only in the browser. The session lives in `localStorage`, `AuthGate` is a client-side redirect, and login is prefilled with demo credentials.                                      | `src/store/use-app-store.ts`, `auth-gate.tsx`, login page                                  | Not a security boundary                                       |
| G6  | No `error.tsx`, `global-error.tsx`, `not-found.tsx` or `loading.tsx`. No security headers.                                                                                                                              | `src/app`, `next.config.ts`                                                                | A render error blanks the page; weak HTTP hardening           |
| G7  | The Dockerfile reinstalls dependencies in the runtime image instead of using `output: "standalone"`. CI pins Node `22` but `package.json` requires `22.13.x`.                                                           | `Dockerfile`, `.github/workflows/ci.yml`                                                   | Large image; environment drift                                |
| G8  | The contract is thin: `openapi.yaml` has 8 paths, and `schema.sql` has 2 tables.                                                                                                                                        | `api-contract/`                                                                            | The backend has no spec to build against yet                  |
| G9  | Five files are over 950 lines (`master-data-page`, `product-master-services`, `pricing-page`, `product-form`, `product-list`).                                                                                          | `src/features`, `src/services`                                                             | Hard to review and test                                       |
| G10 | No component or hook tests, and only one e2e spec. `plan.md` and the root `TODO.md` still describe Phase 1.                                                                                                             | `tests/`, docs                                                                             | Low safety net; docs have drifted from the code               |

## 2. Target architecture

```
                 Browser
                    │  HttpOnly session cookie (no tokens in JS)
                    ▼
     ┌──────────────────────────────┐
     │ apps/web  Next.js 16 (BFF)   │  proxy.ts: coarse session redirect only
     │  RSC pages + client islands  │  /api/* route handlers → attach access token
     └──────────────┬───────────────┘
                    │ REST /v1 (OpenAPI), service-to-service
                    ▼
     ┌──────────────────────────────┐        ┌───────────────────┐
     │ apps/api  NestJS modular     │◄──────►│ Keycloak (OIDC)   │
     │ monolith: one module/domain  │        └───────────────────┘
     │ guards: permission + scope   │
     └───────┬───────────┬──────────┘
             │           │ outbox → queue
             ▼           ▼
     ┌────────────┐  ┌───────────────────────────────┐
     │ PostgreSQL │  │ apps/worker (same codebase)    │
     │ RLS, append│  │ BullMQ on Redis: imports, PDFs,│
     │ only ledgers│ │ reports, e-invoice, messaging  │
     └────────────┘  └──────────────┬────────────────┘
                                    ▼
                  S3 (documents) · GSP (e-invoice/e-way bill) · payments · SMS/WhatsApp
```

**Principles**

1. **Modular monolith, not microservices.** Posting an invoice must update numbering, stock, ledger and audit in one database transaction. Module boundaries are enforced in code (one Nest module per domain, with no cross-module table access). A module can be split into its own service later if there is a real reason.
2. **The server is authoritative.** Calculations in the browser are previews only (as `BACKEND-RULES.md` already says). The same pure engine code runs on both sides from a shared package, so previews match what gets posted.
3. **One source of truth for the contract.** Zod schemas in `packages/contracts` generate the OpenAPI document, which generates the typed frontend client and query hooks. The current hand-written `openapi.yaml` gets folded into these schemas.
4. **Three layers of authorization:** a Nest guard checks permissions; a scope check limits access to the user's company/branch/division; Postgres RLS is the backstop if application code has a bug.

## 3. Technology choices

| Area                   | Choice                                                                                                                                       | Reason                                                                                                                   | Rejected alternatives                                                     |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| Monorepo               | **pnpm workspaces + Turborepo**                                                                                                              | Shared contracts and engines, cached builds                                                                              | Nx (heavier), separate repos (contract drift)                             |
| Frontend               | **Keep Next.js 16 / React 19 stack**                                                                                                         | Already strong. Add the items in §4                                                                                      | Rewrite: no benefit                                                       |
| Backend                | **NestJS 12** (ESM). Fall back to 11.x only if a required plugin isn't ESM-ready                                                             | TypeScript end to end; modules, DI, guards, OpenAPI                                                                      | Spring Boot / .NET: good, but a second language and no shared Zod/engines |
| Validation / contracts | **Zod 4** (`nestjs-zod` or a thin pipe) + Zod → OpenAPI 3.1                                                                                  | Reuses the existing `src/types/*schemas.ts`                                                                              | class-validator (would duplicate the schemas)                             |
| Database               | **PostgreSQL 17 or 18** (whatever managed RDS supports in ap-south-1 at provisioning), with `uuidv7` IDs                                     | ACID, RLS, partitioning, JSONB                                                                                           | MySQL (weaker RLS), MongoDB (unsuitable for ledgers)                      |
| Data access            | **Drizzle ORM + drizzle-kit SQL migrations**, with raw SQL for posting paths                                                                 | Close to SQL; explicit transactions, `SELECT … FOR UPDATE`, and per-transaction `set_config` for RLS are straightforward | Prisma 7 (works, but RLS session variables and locking need workarounds)  |
| Identity               | **Keycloak 26.x** (self-hosted), OIDC auth code + PKCE, MFA for finance/admin roles                                                          | No per-user licence fees, data stays in India, supports SSO later                                                        | Auth0 / Entra ID (fine if HHYS already uses Microsoft 365)                |
| Sessions               | BFF: encrypted session ID cookie (HttpOnly, Secure, SameSite=Lax) + session data in Redis; CSRF token on unsafe requests                     | Tokens never reach browser JavaScript                                                                                    | Tokens in localStorage (current demo approach)                            |
| Queue / cache          | **Redis 7 + BullMQ**, with a transactional **outbox** table                                                                                  | Retries, delays, dead-letter queue; a job is never queued for a rolled-back transaction                                  | Kafka (more than needed at this scale)                                    |
| Files                  | **S3** (ap-south-1), presigned uploads, lifecycle rules                                                                                      | Product media, invoice PDFs, imports                                                                                     | Storing files in the database                                             |
| PDFs / print           | Server-side HTML → PDF with headless Chromium (Playwright) in the worker                                                                     | Fixed layouts for invoice/challan/PO with QR/IRN                                                                         | Browser print dialog                                                      |
| Spreadsheets           | `exceljs` in the worker for import and export                                                                                                | Users will expect `.xlsx`, not only CSV                                                                                  |                                                                           |
| Observability          | **OpenTelemetry** (traces/metrics) + **pino** JSON logs with correlation ID → Grafana stack; **Sentry** for web + api errors                 | One trace from a click to a SQL query                                                                                    |                                                                           |
| Hosting                | **AWS ap-south-1 (Mumbai)** primary, **ap-south-2 (Hyderabad)** for backups/DR. ECS Fargate, RDS Multi-AZ, ElastiCache, S3, CloudFront + WAF | Data stays in India; managed services; no Kubernetes to operate yet                                                      | EKS (wait until the team is larger)                                       |
| Infra as code          | **Terraform**, one state per environment (dev / staging / prod)                                                                              | Repeatable environments                                                                                                  | Manual console setup                                                      |
| CI/CD                  | GitHub Actions: check → test → build images → deploy staging → manual promote to prod. Dependabot, CodeQL, gitleaks, Trivy                   | Already partly in place                                                                                                  |                                                                           |
| Testing                | Vitest + Testing Library (web), MSW (mock API from OpenAPI), Testcontainers Postgres (api), Playwright + axe (e2e), k6 (load)                | Covers the money and stock paths properly                                                                                |                                                                           |

## 4. Frontend additions

- `error.tsx` / `global-error.tsx` / `not-found.tsx` / `loading.tsx` at the root and in each route group.
- `proxy.ts` for a coarse redirect when there is no session. Real permission checks happen in the API.
- Security headers in `next.config.ts`: CSP with nonces, HSTS, `frame-ancestors 'none'`, Referrer-Policy, Permissions-Policy.
- Generated API client (orval: TanStack Query hooks + Zod) replaces hand-written `apiFetch` calls. MSW handlers generated from the same spec replace the in-memory mocks for tests and demo mode.
- Money as integer paise in all models. Quantities as decimal strings parsed with `decimal.js`. Formatters convert only for display.
- `@tanstack/react-virtual` plus server-side pagination for ledgers, stock and invoice lists.
- `next-intl` replaces the home-grown `messages.ts` once Malayalam work starts.
- Move data-heavy pages (reports, dashboards, detail views) to Server Components; keep client components for interactive parts.
- Storybook for shared components, with visual baselines in CI.
- Feature flags (Unleash, self-hosted) to enable modules per company or branch during rollout.
- Autosave drafts and retry with the same idempotency key, for branch counters on unreliable connections.

## 5. Repository layout (target)

```
hhys/
  apps/
    web/            current Next.js app (moved, otherwise unchanged)
    api/            NestJS: modules/{identity, org, catalog, inventory, sales,
                    purchasing, accounts, workflow, group, reporting, audit, files}
    worker/         BullMQ processors (shares api modules)
  packages/
    contracts/      Zod schemas, error codes, OpenAPI generation
    domain/         pure engines moved from src/services/*-engine.ts and sales-tax.ts
    api-client/     generated client + query hooks + MSW handlers
    db/             Drizzle schema, migrations, seed (Kerala demo data)
    config/         tsconfig, eslint, prettier presets
  infra/terraform/  envs/{dev,staging,prod}, modules/*
  docker-compose.yml  local Postgres, Redis, Keycloak, MinIO, Mailpit
```

## 6. Phased implementation

Durations assume 2–3 full-time engineers and are rough. Each phase ends with an exit gate (taken from `PHASE-ROADMAP.md` where it exists) and a demo.

### Phase 13 — Stabilize and restructure (2–3 weeks)

1. Commit the current working tree in logical commits (G1). Protect `main`; require PR + CI.
2. Convert to pnpm + Turborepo; move the app to `apps/web` without changing behaviour.
3. Extract the pure engines into `packages/domain` and the Zod schemas into `packages/contracts`. Keep their tests passing.
4. Introduce one service registry per module (ports/adapters) so hooks depend on an interface, not on `*-services.ts` (G2). Remove direct `@/mocks` imports from features.
5. Money refactor to integer paise in types, engines and formatters (G3), with property-based tests (`fast-check`) on tax and rounding.
6. Fix the API client (G4): `crypto.randomUUID()`, real scope headers from the store, safe parsing of error bodies, remove the `hybrid` mode.
7. Frontend hardening (G6, G7): error/loading boundaries, security headers, standalone Docker build, CI using `.nvmrc`, Vitest + Testing Library set up.
8. Split the five oversized files (G9). Update `plan.md` and `TODO.md` to match the code (G10).

**Exit gate:** CI is green on typecheck, lint, format, unit, component, e2e and axe. Running in mock mode behaves as it does today.

### Phase 14 — Identity, authorization and API foundation (4–6 weeks)

1. `docker-compose` with Postgres, Redis, Keycloak, MinIO and Mailpit; `apps/api` skeleton with health/readiness endpoints, config validated by Zod, pino logging, OpenTelemetry, Sentry.
2. Cross-cutting API behaviour: RFC 9457 error filter, correlation-ID middleware, idempotency-key table and interceptor, ETag/version columns, cursor pagination helper, rate limiting.
3. Data model for organisation and identity: group → company → branch → division, users, roles, permissions, user scope grants. Postgres RLS policies driven by `set_config('app.scope', …)` in every transaction.
4. Keycloak realm, clients and MFA policy. BFF login, callback and logout route handlers in Next, Redis sessions, CSRF protection. `/v1/me` returns permissions and scopes. Demo sign-in works in mock mode only.
5. Nest `PermissionGuard` + `ScopeGuard`, reusing the permission catalogue from `src/lib/permissions.ts`, now moved to `packages/contracts`.
6. Append-only hash-chained audit table, written in the same transaction as each change.
7. **First vertical slice: catalog / Product Master** (the most complete frontend) running in HTTP mode against the real API and database.
8. Contract tests: generated MSW mocks and the real API both pass the same Playwright suite.

**Exit gate:** a user with no grant for a company cannot read that company's products through the API or directly in the database (RLS test). No permission decision depends on the browser.

### Phase 15 — Transactional core: inventory and accounting (6–8 weeks)

1. Stock: locations, batches/serials, append-only `stock_movement` table, balance projections, reservations, negative-stock policy, costing (weighted average or FIFO, to be confirmed by finance).
2. Accounting: chart of accounts, append-only journal with balanced-entry constraint, party ledgers, allocations, ageing, bank and cheque handling, reversals instead of edits.
3. **Posting service:** one database transaction locks the number series row, assigns a gapless document number per financial year and GSTIN series, writes stock movements and journal lines, writes audit, and writes an outbox event.
4. Concurrency tests: parallel posting with no duplicate numbers and no stock going negative against policy.
5. Transfers, adjustments and stock counts on top of the posting service.

**Exit gate:** stock and ledger balances can be rebuilt from the append-only tables and match the projections. Every reversal path is tested.

### Phase 16 — Sales, purchasing and statutory integrations (6–8 weeks)

1. Order-to-cash: quotations → sales orders → challans → invoices → returns/credit notes → receipts, plus counter billing and credit-limit checks.
2. Procure-to-pay: requisitions → POs → GRNs → supplier bills with three-way match → returns/debit notes → payments.
3. **GST e-invoice and e-way bill through a GSP** (the vendor needs choosing; candidates include ClearTax, Masters India, IRIS). Jobs run in the worker with retry and a dead-letter queue; IRN and QR are stored on the invoice. Rules to build in:
   - If HHYS's turnover (AATO) is ₹10 crore or more, the e-invoice portal (IRP) rejects documents older than 30 days. Block posting and alert before day 30.
   - e-way bills can only be generated for documents dated within the last 180 days.
   - The e-invoice threshold is currently ₹5 crore. A ₹2 crore proposal has not been confirmed. Verify all of this on the GSTN portal before building.
4. Server-side PDF generation for invoices, challans and POs; delivery by email or WhatsApp; payment gateway (Razorpay or Cashfree) for receivables links.
5. Tally-compatible export, if HHYS's accountants need it.

**Exit gate:** a pilot branch completes and reverses every flow end to end, and stock, tax, ledger and audit all reconcile.

### Phase 17 — Workflow, group, reporting and CRM (5–7 weeks)

1. Approval policies, delegation, segregation of duties and escalation enforced on the server; automation runs as worker jobs.
2. Inter-company mirror documents, settlement, eliminations, consolidated group views (needs finance sign-off).
3. Reports run on the server against a read replica, with cached results, scheduled exports and row limits. Add a warehouse (ClickHouse) only if the replica is too slow.
4. CRM enquiry/follow-up pipeline, if it is confirmed as in scope.
5. Notification preferences, delivery queue, dead-letter dashboard.

**Exit gate:** an approval cannot be bypassed with a direct API call, and reports reconcile to the ledgers.

### Phase 18 — Migration, security, pilot and rollout (4–6 weeks plus parallel run)

1. Import pipelines (dry run → staging → commit, resumable and idempotent) for masters, opening stock, open balances and open orders, following `MIGRATION-PLAN.md`.
2. Terraform-managed production in ap-south-1 with DR in ap-south-2. Point-in-time recovery, restore drills, agreed RPO/RTO targets.
3. Security: OWASP ASVS L2 checklist, external penetration test, secrets in AWS Secrets Manager, WAF rules.
4. **DPDP Act compliance.** The main obligations and penalties apply from **13 May 2027**: privacy notices, purpose and retention limits, data-principal rights requests, 72-hour breach notification runbook, and keeping processing logs for at least one year. Also keep GST records for the statutory period.
5. Pilot one company and branch with a parallel run against the legacy system, UAT sign-off, training, then roll out progressively behind feature flags (`GO-LIVE-PLAN.md`).

**Exit gate:** migration and restore rehearsals succeed; no open critical security or UAT defects; pilot reconciliation targets met.

**Total:** roughly 7–9 months of build before a full rollout, with the pilot branch live from around month 6. The DPDP date (May 2027) falls inside this window, so privacy work should start in Phase 14, not wait for Phase 18.

## 7. Decisions needed before Phase 14

The defaults below are what this plan assumes. Changing any of them changes the plan.

| Decision                                                       | Default assumed                                                    | Who decides          |
| -------------------------------------------------------------- | ------------------------------------------------------------------ | -------------------- |
| Backend language                                               | TypeScript / NestJS                                                | Tech lead            |
| Tenancy                                                        | Single tenant (HHYS group only); multi-company inside one database | Business owner       |
| Hosting                                                        | AWS Mumbai + Hyderabad DR                                          | Business owner / IT  |
| Identity provider                                              | Self-hosted Keycloak (Entra ID if HHYS uses Microsoft 365)         | IT                   |
| HHYS aggregate turnover band (sets e-invoice and 30-day rules) | ≥ ₹10 crore                                                        | Finance              |
| GSP / payment / messaging vendors                              | To be selected                                                     | Finance / operations |
| Costing method, numbering series, negative-stock policy        | To be confirmed                                                    | Finance              |
| RPO / RTO                                                      | RPO 15 min, RTO 4 h                                                | Business owner       |
| Expected scale                                                 | ~200 users, ~5k documents a day                                    | Business owner       |

## 8. Immediate next steps

1. Review and adjust this plan and the decisions in §7.
2. Start Phase 13, steps 1–2 (commit and restructure into the monorepo). This needs no external decisions.
3. In parallel, collect the finance and compliance answers needed for Phases 15–16.
