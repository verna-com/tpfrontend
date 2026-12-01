# Phase 1 implementation notes

For the verified prototype-to-production sequence and phase exit gates, see
[`PHASE-ROADMAP.md`](./PHASE-ROADMAP.md).

- [ ] Replace placeholder company/legal-entity names and synthetic GSTIN values after confirmation; see `CONTENT-TO-CONFIRM.md`.
- [ ] Replace the provisional orange accent and temporary structural monogram when official HHYS brand assets arrive.
- [ ] Translate the centralized UI catalog and expose Malayalam only after the translated message set is complete; English is the supported Phase 1 interface language.
- [ ] Revisit npm's five high-severity development-only audit findings when a compatible Next 16 fix is available. The chain is `eslint-config-next` → `@next/eslint-plugin-next` → `fast-glob` → `micromatch` → `braces`; `braces <=3.0.3` is covered by [GHSA-vfj7-8cjw-p6xm](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm). `npm audit --omit=dev` reports no production dependency advisories. npm's automatic fix downgrades `eslint-config-next` to 14.2.35 (a major-version change), so do not apply it to this Next 16.4.2 app; recheck when compatible upstream packages are available.
- [ ] Implement remaining sales, purchasing, inventory, accounting and reporting workflows in later phases; Product Master is the Phase 2 exception and remains frontend-only with scoped mock data.
- [ ] Replace the frontend-only demo session and mock services with approved production API/auth contracts in a later phase.

No hidden business module work is planned for Phase 1. Product behavior and acceptance criteria are tracked in the project-root `TODO.md`.

## Product Master / Phase 2 open work

- [ ] Keep Product Master frontend-only and mock-backed until a later approved API/backend phase. The mock service, local drafts and synthetic seed are not production persistence or authorization.
- [ ] Confirm and replace real GST/HSN rates and codes, unit/conversion ratios, price-list and tax-inclusive rules, catalog scope, SKU/barcode pattern, warranties, brand/model data and branch mappings before live use; see `CONTENT-TO-CONFIRM.md` and `PRODUCT-MODEL.md`.
- [ ] Track any remaining Product Master UI and acceptance gaps in the project-root `TODO.md`; do not treat documentation or synthetic seed data alone as proof of behavior.

The project-root `TODO.md` owns Product Master acceptance tracking. This document records implementation notes and remaining dependencies only.

## Frontend Phase A follow-ups

- [ ] **Needs finance decision:** `calculateDocument` in `src/services/sales-tax.ts` subtracts a document-level discount from the taxable value without recalculating GST, so tax is charged on the undiscounted amount. Confirm whether document discounts are pre-supply (reduce taxable value and tax) or post-tax, then fix and test.
- [x] `ageing()` in `src/services/accounts-engine.ts` defaults `asOf` to today instead of the fixed date `2026-10-23`; callers can still pass a date.
- [x] `runReport()` in `src/services/reporting-service.ts` filters rows by the requested `companyId` and `branchId` before totalling, and stamps `generatedAt` with the current time. Covered by `reporting-service.test.ts`.
- [ ] Replace `'unsafe-inline'` in the script CSP with per-request nonces via `proxy.ts`.
- [ ] Unknown URLs render the not-found page with HTTP 200 (soft 404) because the response streams before `notFound()` runs. Harmless for an internal app; revisit if this matters.
- [ ] Commit Linux visual baselines for CI (command in `TESTING.md`).
- [ ] Verify the Docker image builds and starts (`docker compose up --build`); Docker was not running when Phase A was made.

## Frontend Phase B follow-ups

- [x] Organization structure and the signed-in user come from `GET /v1/me` (`services.identity.get`) in `http` mode; the seed organization is only a demo fallback. `/v1/me` is in the endpoint table and the OpenAPI document. Covered by `bootstrap.test.ts`.
- [x] Edit forms send `If-Match` from the record's ETag, so a concurrent save fails with 412 and shows a reload message (`useProductVersion` + `useUpdateProduct`). Unsafe requests echo Django's `csrftoken` cookie as `X-CSRFToken`.
- [x] Branch-level permissions are enforced in `src/services/mock-list.ts` now that seeds pair each branch with its company (`seedOrg`). `company-trading` still has no branches, so it has no documents.
- [ ] The group module (`src/services/group-services.ts`) uses its own company IDs (`company-tiles`, …) that do not match the organization seed (`company-retail`, …). Align them.
- [ ] Inventory `scopeMatches` lets rows from any permitted company through when a different company is selected. Confirm the intended rule.
- [ ] Mock adapters, seed data and MSW are bundled in every data mode. Load them only for `mock` and `msw` builds.
- [ ] MSW is pinned to 2.15.0. Upgrade to 3.x after reviewing its migration notes.
- [ ] `formatINR` shows whole rupees everywhere, as it did before paise. Decide whether invoices, receipts and price lists should show paise (₹1,180.50).
- [ ] `ReportResult.totals` mixes money (paise) and plain-number columns in one `Record<string, number>`; the column `type` says which. Consider separate money totals in the contract.
- [ ] The OpenAPI schemas are generated from the TypeScript types, not from Zod as the plan first said. Only Product Master has Zod schemas; the other modules have two each. Add Zod schemas for request bodies when real validation is needed.

## Access consistency follow-ups

Found in the October 2026 access audit; not fixed yet. The UI-level part of the audit (links, actions and figures a role is offered but not allowed) is fixed; see CHANGELOG.

Rows and routing in the mock services:

- [ ] Notifications: everyone sees every user's notifications. The seed uses `user-1`… while users are `user-01`…, and the list is not filtered by the session user.
- [ ] Inventory lists ignore branch access: `scopeMatches` in `inventory-services.ts` never checks the user's branches, and batches, serials and reorder rules apply no scope.
- [ ] Approvals: the inbox lists every pending request in scope instead of the ones assigned to the user. "My requests" filters on `user-1`, which matches nobody. A third of the seeded policies route to the accountant, who holds no approvals permission. Decide: grant the accountant approvals, or route those requests elsewhere.
- [ ] Reports run without the user's scope and grants, so a viewer at one branch sees every company's figures.
- [ ] Sales executives see all orders and receivables, not only their own (REDESIGN-PLAN says "own").
- [ ] Mock `get(id)` methods and `movements.post` ignore scope; mock services check scope but never action permissions.
- [ ] Decide whether a sales executive without `invoices:view` should see invoice totals on the Sales overview.

- [ ] Command palette: cmdk 1.1.1 never reorders groups (it registers a group by its id but looks it up by its name), so a better quick-action match still lists below the Pages group ("sku" shows Stock counts first). Upgrade cmdk when fixed, or list quick actions first.

Session and demo shortcuts:

- [ ] Audit entries are written with a hard-coded `actorId: "demo"`, `actorRole: "admin"`. Let the server (and the mock adapter) stamp the actor from the session.
- [ ] Any role can change currency, tax system and financial-year start in "Regional and tax preferences". The choice relabels rupee amounts (₹18,500 becomes $18,500) and stays for the next user on the browser. These are organisation settings; keep only per-user display choices there.
- [ ] Product edit drafts are saved as soon as the form opens and restored over newer data on the next visit. Save only once the form changes, drop drafts older than the product, and clear them on sign-out.
- [ ] The query cache survives sign-out, and audit query keys lack the user, so the next user in the same tab can briefly see the previous user's audit list. Clear the cache on sign-in and sign-out.
- [ ] An `http` build accepts a `userId` left in localStorage by a demo session. Return no user outside demo mode, or key the stored session by data mode.
- [ ] A production build without `NEXT_PUBLIC_DATA_MODE` falls back to `mock`, with one-click owner sign-in. Require the variable in production builds.
- [ ] `/dev/components` ships in production builds; the accountant can open it.
- [ ] The demo sign-in ignores the typed email and signs in the selected role's user.
- [ ] `/products/<id>/edit` is guarded by `products:view`; the page then redirects to `/403` itself. Route rules match prefixes only, so this needs pattern support in `navigation.ts`.

## Frontend Phase C follow-ups

- [ ] Server Components for presentational shells (FRONTEND-PLAN Phase C item 5).
- [ ] Generate Linux visual baselines (see `docs/TESTING.md`) so the dashboard visual test also runs in CI.
- [ ] Export CSV on server-paged lists exports only the page on screen. Add an "export all" that asks the server.
- [ ] Master pages for brands, units, attributes and price lists have no page header or Add button, so new rows can't be created there. Some master column headers reuse unrelated copy (units has three columns headed "Unit").
- [ ] Product list: category, brand and status filters go back to page 1, but tracking, price list and missing-data filters don't.
- [ ] Pricing: a failed inline price save shows its error banner the next time the bulk dialog opens (they share one error flag).
- [ ] `ProductKeyboardShortcuts` is not mounted anywhere, and nothing focuses the product search shortcut target.
- [ ] Mobile Lighthouse (4× CPU throttling) is not in CI.
- [ ] Once, in about 20 runs, the axe smoke test on mobile reported a serious violation that did not reproduce. If it recurs, capture the violation list from the report.

## Redesign follow-ups

- [ ] R4: move module pages onto the templates. Show customer and supplier names instead of IDs (the ports should return display names), put page actions in the header, and merge duplicate screens.
- [ ] Invoices have no invoice date field, so homes cannot show "billed today". Add `invoiceDate` to `SalesInvoice`.
- [ ] Personal approval delegation now needs `delegation:manageAll` because the Delegation tab sits under Admin. Add a personal delegation setting to the profile.
- [ ] Sales targets on the sales home are synthetic (125% of current order value). Replace with real targets once defined.
