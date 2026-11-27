# Frontend enterprise plan

Status: proposal for review, 27 Oct 2026. Scope: **frontend only**. The app stays mock-backed, with no backend, database or real authentication in this plan. The goal is a production-quality frontend that a backend can later plug into without UI rewrites. The deferred backend work is described in [`ENTERPRISE-PLAN.md`](./ENTERPRISE-PLAN.md).

## 1. Current state

**Keep as is:** Next.js 16 / React 19, strict TypeScript, Tailwind 4 + Radix/shadcn, TanStack Query + Table, react-hook-form + Zod 4, Zustand, Recharts, date-fns, cmdk, sonner, next-themes. Lint and typecheck pass, 28 unit tests pass, and there are 99 pages and 60 navigation entries.

**Problems found**

| #   | Finding                                                                                                                                                                                                                                                                                                                                                                                             | Where                                                                                      |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| F1  | About 226 files are uncommitted or untracked; only 3 commits exist.                                                                                                                                                                                                                                                                                                                                 | repo                                                                                       |
| F2  | Hooks import concrete mock services directly. `createProvider`/`DataProvider` are unused, and some feature files import `@/mocks` directly. Swapping in an API would mean editing every hook.                                                                                                                                                                                                       | `src/hooks/*`, `src/lib/api/data-provider.ts`, `src/features/inventory/inventory-page.tsx` |
| F3  | Money is held as float rupees. The engines convert to paise internally with `paise(quantity * rate)` on floats. The API contract specifies integer paise.                                                                                                                                                                                                                                           | `src/services/sales-tax.ts`, `purchase-engine.ts`, `src/types/*`                           |
| F4  | The API client builds correlation and idempotency IDs from `Date.now()+Math.random()`, hard-codes `X-Scope-Company: permitted`, calls `JSON.parse` on any error body, and its `hybrid` mode behaves the same as `http`.                                                                                                                                                                             | `src/lib/api/client.ts`                                                                    |
| F5  | CSV export has three bugs: (a) when a column header is a function, `String(column.header)` writes the function's source code into the file; (b) cells starting with `= + - @` aren't escaped (spreadsheet formula injection); (c) there is no UTF-8 BOM, so Excel garbles `₹` and Malayalam. The blob URL is also revoked immediately after `click()`, which can cancel downloads in some browsers. | `src/components/shared/data-table.tsx:70-92`                                               |
| F6  | No `error.tsx`, `global-error.tsx`, `not-found.tsx` or `loading.tsx` anywhere.                                                                                                                                                                                                                                                                                                                      | `src/app`                                                                                  |
| F7  | No security headers (CSP, HSTS, frame-ancestors).                                                                                                                                                                                                                                                                                                                                                   | `next.config.ts`                                                                           |
| F8  | Demo credentials are prefilled on the login page, and the role switcher is available in every build.                                                                                                                                                                                                                                                                                                | login page, user menu                                                                      |
| F9  | The Docker runtime image reinstalls dependencies instead of using `output: "standalone"`. CI uses Node `22` while `package.json` pins `22.13.x`.                                                                                                                                                                                                                                                    | `Dockerfile`, `ci.yml`                                                                     |
| F10 | Five files are over 950 lines: `master-data-page`, `product-master-services`, `pricing-page`, `product-form`, `product-list`.                                                                                                                                                                                                                                                                       | `src/features`, `src/services`                                                             |
| F11 | No component or hook tests. The e2e suite has 6 tests and 1 visual baseline.                                                                                                                                                                                                                                                                                                                        | `tests/`                                                                                   |
| F12 | Heavy libraries (Recharts, dnd-kit, jsbarcode, papaparse) are imported statically, and there is no bundle budget or Lighthouse baseline (`PERFORMANCE-REPORT.md` says so).                                                                                                                                                                                                                          | features, CI                                                                               |
| F13 | `plan.md` and the root `TODO.md` still describe Phase 1, and about 30 docs overlap.                                                                                                                                                                                                                                                                                                                 | docs                                                                                       |

## 2. Target frontend architecture

```
 UI (app routes, features, shared components)
        │  only calls hooks
        ▼
 Query hooks (TanStack Query)          query keys include company/branch/division
        │  only calls ports
        ▼
 Service ports  (src/services/ports/<module>.ts — interfaces, Zod-typed)
        │
        ├── mock adapter  → in-memory engines + seed data      (demo, default)
        ├── msw adapter   → real fetch path, MSW handlers         (tests, contract)
        └── http adapter  → apiFetch to /v1 (generated client)    (future backend)
        ▲
 Selected in one place: src/services/registry.ts (from NEXT_PUBLIC_DATA_MODE)
```

Rules:

1. UI never imports `@/mocks` or concrete `*-services.ts` (enforced with an ESLint `no-restricted-imports` rule).
2. Zod schemas are the contract. An OpenAPI document is generated from them (`zod` → OpenAPI 3.1), so a backend team gets a spec that matches what the UI actually sends and expects.
3. Money is integer paise and quantities are decimal strings everywhere outside the display layer.
4. The engines in `src/services/*-engine.ts` and `sales-tax.ts` stay pure and framework-free, so they can later move unchanged into a shared package for the backend.

## 3. Additions and changes

| Area                | Add or change                                                                                                                                                                            | Why                                                                               |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Testing             | **Vitest + Testing Library** (component and hook tests), **MSW** (network-level mocks), `fast-check` (property tests for tax and rounding)                                               | No component tests today; money logic needs stronger guarantees                   |
| Component workshop  | **Storybook 9** with visual regression snapshots (Playwright or Chromatic)                                                                                                               | Replaces the ad-hoc `/dev/components` page as the reference for shared components |
| Large tables        | **@tanstack/react-virtual**; saved views (column order, visibility, filters) per user                                                                                                    | Ledgers and stock lists with thousands of rows                                    |
| Spreadsheets        | **exceljs** (or SheetJS) running in a **Web Worker** for `.xlsx` import and export; keep papaparse for CSV                                                                               | Users will expect Excel; parsing must not freeze the UI                           |
| Printing            | Print stylesheet + dedicated print routes for invoice, challan, PO, GRN (A4 and 80 mm thermal); QR rendering for the future IRN                                                          | Counter and dispatch need printed documents                                       |
| i18n                | **next-intl** replacing the home-grown `messages.ts`; Noto Sans Malayalam; Indian digit grouping (lakh/crore) in formatters                                                              | Malayalam support is planned                                                      |
| Drafts / resilience | Autosave form drafts to IndexedDB (`idb-keyval`), unsaved-changes guard, retry with the same idempotency key                                                                             | Branch counters with unreliable connections                                       |
| Error handling      | Route-level error/loading/not-found files, a typed `ApiError` toast mapper, a maintenance/read-only banner                                                                               | Required for production                                                           |
| Monitoring          | **Sentry** (browser errors, performance, session replay with masking) + Web Vitals reporting                                                                                             | You need to see real-world errors                                                 |
| Feature flags       | Typed flag config per company/branch, read through one hook (swappable for Unleash later)                                                                                                | Roll modules out gradually                                                        |
| Performance         | `next/dynamic` for charts, drag-and-drop, barcode and import code; `@next/bundle-analyzer` with budgets; Lighthouse CI; evaluate the React Compiler (`reactCompiler: true`) by measuring | Large client bundle; no baseline today                                            |
| Security            | CSP with nonces, HSTS, `frame-ancestors 'none'`, Referrer-Policy, Permissions-Policy; file size and type limits on imports; demo login and role switcher only when `DATA_MODE=mock`      | Hardening that doesn't need a backend                                             |
| Code structure      | Split oversized files into sub-components and hooks; one folder per feature (`components/`, `hooks/`, `columns.ts`, `schema.ts`)                                                         | Easier review and testing                                                         |
| Delivery            | `output: "standalone"` Docker image, CI using `.nvmrc`, preview deploys per PR, Dependabot + CodeQL + gitleaks                                                                           | Smaller image; safer pipeline                                                     |

**Not adding:** Redux, GraphQL, micro-frontends, another component library or icon set.

## 4. Phases

Durations assume 1–2 frontend engineers and are rough estimates.

### Phase A — Safety net and quick fixes (1–2 weeks)

> **Status (28 Oct 2026): done on branch `frontend-hardening`**, except branch protection on `main` (needs GitHub admin) and Docker verification (Docker wasn't running). Phase A also found and fixed defects outside the original list: approval rules, landed cost, inventory balances and reversals, the viewer redirect on Products, the e2e mobile project running WebKit, and the mobile search button label. Items left open, including one tax question for finance, are in `docs/TODO.md` under "Frontend Phase A follow-ups". `plan.md` and the root `TODO.md` were not rewritten. They now point here, and reconciling them remains open.

1. Commit the working tree in logical commits; protect `main`; PR + CI required (F1).
2. Fix the CSV export: header text from `meta.label` or string headers only, formula-injection escaping, BOM, delayed `revokeObjectURL`, per-page filename (F5).
3. Fix the API client: `crypto.randomUUID()` for IDs, real scope headers from the store, safe parsing of non-JSON errors, drop or define `hybrid` (F4).
4. Add `error.tsx`, `global-error.tsx`, `not-found.tsx` and `loading.tsx` at the root and per route group (F6).
5. Security headers in `next.config.ts`; demo credentials and role switcher only in mock mode (F7, F8).
6. Standalone Docker build; CI uses `node-version-file: .nvmrc` (F9).
7. Set up Vitest + Testing Library, with first tests for `DataTable`, `PermissionGate`, the formatters and the CSV export.
8. Update `plan.md`, the root `TODO.md` and `docs/TODO.md` to the real state; merge the overlapping docs (F13).

**Exit:** CI green on typecheck, lint, format, unit, component and e2e; no behaviour change in the demo.

### Phase B — Backend-ready data layer (2–3 weeks)

> **Status (28 Oct 2026): done on branch `frontend-hardening`.** Changes from the original steps: OpenAPI schemas are generated from the TypeScript types rather than Zod (step 5), because only Product Master has Zod schemas. Organization structure and demo sign-in still read seed data, pending a `/v1/me` bootstrap. Branch-level permissions are not enforced for five modules until their seeds are consistent. See `docs/DATA-LAYER.md` and "Frontend Phase B follow-ups" in `docs/TODO.md`.

1. Define a port interface per module (catalog, inventory, sales, purchasing, accounts, workflow, group, reporting, audit) and a registry chosen by `NEXT_PUBLIC_DATA_MODE` (F2).
2. Point every hook at its port; ESLint rule blocks `@/mocks` and concrete service imports in UI code.
3. Money refactor to integer paise in types, engines, forms and formatters; property tests for tax, discount and rounding (F3).
4. MSW handlers for each port, reusing the in-memory engines. Run the e2e suite in both `mock` and `msw` modes.
5. Generate `api-contract/openapi.yaml` from the Zod schemas, and check in CI that it is up to date. This becomes the handoff spec for the backend.

**Exit:** switching `DATA_MODE` between `mock` and `msw` changes nothing visible, and the generated spec covers every port.

### Phase C — Structure and performance (2 weeks)

1. Split the five oversized files into feature folders (F10).
2. Dynamic imports for heavy libraries; bundle analyzer with per-route budgets in CI (F12).
3. Lighthouse CI on the five busiest routes (dashboard, product list, invoice list, stock, ledger) with performance and accessibility thresholds.
4. Virtualize the large tables; switch them to the manual (server-shaped) pagination, sorting and filtering mode that `DataTable` already supports.
5. Turn presentational shells (page headers, layout, static settings pages) into Server Components where they need no client state.

**Exit:** budgets enforced in CI; Lighthouse baseline recorded in `PERFORMANCE-REPORT.md`.

> **Status (28 Oct 2026): items 1–4 done.** Bundle budgets and Lighthouse run in CI, and the baseline is in `PERFORMANCE-REPORT.md`. Item 3 audits login, dashboard, invoices, stock and products. The ledger was swapped for login, since it is a plain list page like invoices. Item 5, moving presentational shells to Server Components, is still open. See "Frontend Phase C follow-ups" in `docs/TODO.md`.

### Phase D — Enterprise UX features (3–4 weeks)

1. Saved table views and column preferences per user.
2. `.xlsx` import and export in a Web Worker, with a dry-run preview, row-level errors and size limits.
3. Print routes and print CSS for invoice, challan, PO and GRN (A4 and 80 mm), with a QR placeholder for the IRN.
4. Form drafts autosaved to IndexedDB, unsaved-changes guard, consistent keyboard shortcuts across modules (extending `product-keyboard-shortcuts`).
5. Notification centre and maintenance/read-only banner, driven by ports.
6. Feature-flag hook, with per-company/branch flags in the mock data.

**Exit:** every listed feature has component tests and an e2e test.

### Phase E — Quality, accessibility and localisation (2–3 weeks)

1. Storybook for all of `components/shared` and `components/ui`, with visual snapshots in CI.
2. Expand e2e coverage to one happy path per module plus permission-denied paths; run axe on every e2e page and fail CI on serious violations.
3. Keyboard and screen-reader pass (dialogs, tables, comboboxes), contrast check in light and dark modes; update `ACCESSIBILITY-REPORT.md` with the results.
4. Migrate to next-intl; add Malayalam once translations are supplied; Indian number grouping in formatters.

**Exit:** WCAG 2.1 AA checks pass on core routes; Malayalam is selectable once the translation set is complete.

### Phase F — Production delivery (1 week)

1. Sentry and Web Vitals reporting, with environment and release tags.
2. Preview deploys per PR; staging and production environments for the frontend.
3. Dependabot, CodeQL, gitleaks; versioned releases with changelog.

**Exit:** the frontend can be deployed, monitored and rolled back as a standalone product running in mock mode.

**Total:** about 11–15 weeks.

## 5. Decisions needed

| Decision                                                         | Default assumed                                      |
| ---------------------------------------------------------------- | ---------------------------------------------------- |
| Where to host the frontend (Vercel, AWS Amplify/ECS, own server) | Docker image, host-agnostic                          |
| Supported browsers and devices                                   | Latest Chrome/Edge/Safari; tablets for counter staff |
| Print formats needed                                             | A4 invoice/challan/PO/GRN plus 80 mm thermal receipt |
| Malayalam: full UI, or printed documents only                    | Full UI, once translations are provided              |
| Who uses the demo (internal, client demos, training)             | Client demos and UAT, so demo mode stays switchable  |

## 6. Handoff to a future backend

When a backend starts, it receives: the generated OpenAPI spec, the MSW handlers (executable examples of every endpoint), the pure engines (to reuse for server-side calculations) and the e2e suite (to run against the real API). The frontend then switches `DATA_MODE=http` and only the `http` adapters need writing.
