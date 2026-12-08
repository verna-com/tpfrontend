# Changelog

## Employee master CRUD and the Administration hub with audit log

The People & HR employee directory and the Administration section are now fully working modules, wired through the same contract chain as every other list service.

- **Employee master** (`/employees`). Add, edit and view employees in the directory. Editing reuses the add dialog prefilled with the employee's job details; the monthly salary field belongs to creation only. Deactivating (View > Deactivate, after confirmation) marks the employee as resigned and inactive with a deactivation reason, date and actor — there is no hard delete, so history and payroll stay intact. The employee master is exposed as `hr.employees` (`GET/POST/PATCH /v1/hr/employees`) in the API contract, backed by the same mock/http adapter pair and MSW handlers as the other resources, and scoped like every list: permissions (`employees:view/create/edit`), company and branch grants, and rows outside scope never leave the mock server.
- **Administration hub** (`/administration`). One landing page for the section: company, branch and user counts, the audit-event total, quick links into Branches, Users & roles, Audit log, Settings, Security center and System status, and the five most recent audit entries with relative timestamps.
- **Audit log** (`/administration/audit`). A read-only, paginated, searchable and sortable trail of user actions (`administration.auditLogs`, `GET /v1/administration/audit-logs`) seeded with a 14-entry `AuditEntry` trail that stays fresh relative to first load. Scope rules apply as usual: company-level entries show everywhere, branch entries only in their branch.
- **Navigation.** The Administration section gains Overview (`/administration`) and Audit log (`/administration/audit`) entries; system status, security center, data management, integrations and logs stay as planned screens. Roles see them via `admin:system:view` and `admin:logs:view`.

## Cards over the page - profile and product forms

The account menu's profile and the product form no longer take over the screen as separate pages. They open as cards over the page you are on, and closing them returns you to exactly where you were.

- **Profile.** "My profile" in the account menu opens the same details, access and preference sections in a scrollable card. The regional settings dialog opens on top of it, and the Close button sits in a fixed footer so it stays reachable. `/profile` still resolves for direct links.
- **Products.** New product (list header and command palette) and Edit product (list row and product page) open the form in a wide card. Saving or cancelling returns to the page behind it; a created product lands in the list immediately instead of sending the user to the edit page.
- **Unsaved changes.** Closing the product card with Escape, the close button or the overlay asks before discarding edits, matching Cancel. The direct `/products/new` and `/products/:id/edit` routes keep working for bookmarks and old links.
- **Accessibility.** Product form selects now take their accessible name from their visible label, and the new dialog tests include the axe smoke gate.

## Sidebar navigation — sections and pages in one rail

The top-bar section pills are gone. One sidebar now holds both levels: the eight sections (Home, Sales, Inventory, Procurement, Finance, Reports, Attendance, Admin) are collapsible groups, and each section's pages sit directly beneath its header.

- **One map instead of two.** The active section opens automatically and stays open while you work in it; the current page is a filled pill and its section header carries the primary icon. Sections you are not using collapse, so the whole map fits a laptop screen without the old squeeze-to-fit button heights.
- **Built for the long tail.** Opening a section is remembered in the browser (`expandedSections` in the demo store), so a reload returns you to the same tree. The list scrolls inside its card with a soft edge shadow, and the current page is scrolled into view.
- **Icon rail kept.** Collapsing still gives the compact icon rail with tooltips. Clicking a section icon in that mode expands the sidebar and opens that section, so no destination is hidden behind an unlabelled glyph.
- **Top bar rebalanced.** The section pills are replaced by a section / page location crumb, which keeps orientation when the rail is collapsed or on phones. The brand, command palette, scope, role and account pills are unchanged.
- **Mobile.** The drawer uses the same grouped tree and keeps sign-out at the bottom. Section and page expansion, active state and ARIA (`aria-expanded`, `aria-current`, labelled group buttons) follow the desktop behaviour.
- **Accessibility.** Section headers are disclosure buttons; page links are links; active state is communicated by fill, weight and `aria-current`, not colour alone. The collapsed rail keeps text alternatives through tooltips and `aria-label`.
- The stored demo state moves to version 1 so an existing browser that had the old icon-only rail opens the new sidebar once.

## Layout fixes — squeezed rail buttons, cards and pills

Found by visiting all 94 routes at desktop, tablet and phone sizes, including short laptop screens (1536 × 700 and 1280 × 640, a 1080p screen at 125% zoom), with the page rail collapsed and pinned.

- **Page rail:** in sections with many pages (Procurement has 8, Reports 7) on a short screen, the page buttons were squeezed to as little as 27 px while other sections kept 44 px, so those sections looked different. Every rail button now has one height, set from the screen height so the longest section fits: 44 px on tall screens, down to 32 px (36 px on a 1080p laptop at 125% zoom). Below about 650 px of height the pages list scrolls instead, with a soft edge shadow, and the current page is scrolled into view. The pages card also fits its pages instead of filling the rail (a role with 3 report pages saw a mostly empty card); Help and Sign out stay at the bottom. The theme and account cards had fully round ends, which made them ovals once they held 2 or 3 rows. All three cards now share the pages card's corners.
- **Sidebar toggle:** "Show page names" and "Hide page names" are now "Expand sidebar" and "Collapse sidebar", with sidebar panel icons instead of a pin.
- **Pricing:** the price-list card stretched to the height of the price table (about 1,100 px of empty card). On the selected list, the green status badge had almost no contrast, and the default list was labelled "Active" instead of "Default".
- **Product form:** the tab bar wrapped onto two or three rows at 1024 px and narrower and turned into an oval. It is now one row that scrolls sideways, like the page tabs. Tab labels no longer wrap.
- **Stat cards:** on phones, change labels such as "Needs attention" wrapped inside a pill and turned it into an oval; the pill now becomes a rounded box when it wraps, and its icon no longer shrinks.
- **Development only:** the Next.js dev badge moved to the bottom right, where it no longer covers Sign out.
- **No role switching after sign-in.** The role is picked on the sign-in page. The profile menu's "Demo role switcher" is gone: it kept you on the current page even when the new role could not open it (so you landed on Access denied), and the menu kept showing the signed-in person's name while the app acted as another demo user. To try another role, sign out and pick it. Every menu link was checked for all nine roles: none leads to Access denied. Access denied now says to sign in with a role that has access, instead of switching roles.

## Access consistency — what a role is offered

An audit of every role (a crawler following every link on every reachable page, plus a code review) found pages offering links, buttons and figures the role is not allowed. The menus were already filtered by the navigation table; links written inside pages were not.

- **Links inside pages follow the route rules.** `useCanOpen()` (in `components/shared/can.tsx`) asks the same question as the route guard. The Stock page's New transfer / New adjustment / Start count, the Settings hub, the report catalogue and the shared home widgets (quick actions, feeds, "View all") now show only what the role can open. Before, a purchase officer clicking New transfer on Stock landed on Access denied.
- **Create buttons need the create permission.** A page's primary action is now `{ label, permission }` and hidden without it: the accountant no longer sees New invoice or New purchase order, the sales executive no longer sees New challan. The command palette's New invoice needs `invoices:create`; Export filtered log needs `audit:export`.
- **Cost stays with cost roles.** Columns can carry a permission (`moneyColumn(key, header, permission)`); list screens drop them for other roles. The stock ledger's unit cost and the stock reports valuation need `stock:viewValue`; the purchase order value needs `purchase:viewCost`. Dashboard sales, receivables, payables and stock value cards show "Restricted" without the matching permission (a branch manager has no payables access).
- **Reports:** the catalogue lists only reports the role may run, a report page checks the same rule (Access denied), and an unknown report id is "Page not found" instead of silently showing the sales register.
- **Smaller fixes:** viewers no longer see stock quantities on the product page; the product page's Edit button opens the edit form (it reloaded the same page); `/notifications` needs `notifications:viewOwn`, and the bell and its approvals item follow the same permissions; four Group tabs without a screen showed the Group overview and its figures, and now say the module is coming.
- **Command palette:** pages and quick actions now use the route guard's own check, and a unit test proves each role is offered exactly its menu pages. Items are no longer all capitals (the heading style leaked into the group), Settings tabs read "Admin › Settings" instead of a bare "Group" or "Notifications", New product is no longer labelled a mock action (it opens the real form), and Search products by SKU focuses the product search box (`/products?focus=search`), also when already on Products.
- **Regression test:** `links inside pages` in `tests/e2e/roles.spec.ts` checks every in-page link for eight roles.
- Remaining findings (row scoping in the mock services, approvals routing, session hygiene) are listed under "Access consistency follow-ups" in `docs/TODO.md`.

## Frontend Phase C — Structure and performance

See `docs/PERFORMANCE-REPORT.md` for the numbers.

- **Smaller downloads.** First-load JS (gzip): dashboard 448 → 259 KB, invoices 357 → 298 KB, products 362 → 302 KB, masters 375 → 301 KB, smallest route 295 → 243 KB. Recharts, the mock data layer, zod, cmdk, @dnd-kit, the import dialog, the variant generator and the editors now load only when used, and each role downloads only its own home.
- **Budgets in CI.** `npm run budget` fails a build when a route's first-load JS or a single chunk grows past `performance-budgets.json`. A new `lighthouse` job audits five signed-in pages. They score 99–100 on performance, accessibility and best practices.
- **Large lists.** List pages ask the data layer for one page at a time, with search and sort done server side, instead of loading 500 rows. Tables virtualize pages over 60 rows. The page-size menu offers 10 to 250 rows; before, it showed 500 rows with no way to page.
- **One list page for every module.** Shared `ModuleScreen`, `ListScreen` and `listPage()`, column helpers (`columns`, `moneyColumn`), `StatGrid`, `AttentionCard`, `AddButton`, and helpers `sumBy`, `countWhere`, `useNames`, `formatCount`. Sales, purchasing and inventory pages went from 1,545 to 968 lines.
- **Large files split.** The master-data page, pricing page, product list, product form, product-master services and role homes were each 750 to 1,350 lines. They are now 70 modules of at most 300 lines, with the same exports. The rendered pages were compared before and after.
- **Fixed:**
  - `/stock` blocked the page for nearly a second while the mock service rescanned the ledger for every balance.
  - Warning and error pills failed colour contrast; the light-theme tokens are darker.
  - Zod's eval probe caused a CSP violation.
  - The unused `eyebrow` prop and an unused settings schema are gone.

## Responsive pass

- Top bar uses "priority+" section tabs: as many tabs as fit, the rest in a More menu that shows the active section's name. Fixes the overlapping and clipped top bar at 1536–1600px, which is a 1920 screen at 120–125% browser zoom. Brand, search and user-name labels appear only from 1800px.
- Page actions (New invoice, New purchase order, …) moved into the page header on 14 Sales, Procurement and Inventory pages.
- Table cells stay on one line and the table scrolls sideways inside its card, instead of breaking codes like "INV/26-27/00001".
- Stat cards: two per row on phones and tablets, four on wide screens; compact amounts on Group pages.
- Masters: category rows wrap on phones, and the buttons say Edit, Delete and "Add category" (they wrongly read "Save changes" and "Product deleted.").
- Placeholder screens no longer say "Phase 1".
- New e2e test checks for top-bar overlap and sideways scrolling at 390, 768, 1024, 1280, 1536, 1600 and 1920px. A full audit of every route at eight widths found no problems.

## Redesign R2–R3 — Shared templates and role homes

- Every role lands on its own home that fits a 1440×900 screen without scrolling: management (chart plus a tabbed approvals/invoices/ageing panel), sales (target rings, follow-ups, recent orders), counter billing (quick actions, latest invoices, cheques), warehouse (task list and stock-movement feed, quantities only), procurement (deliveries and bills due), finance (bank card, ageing bars, cheques) and viewer (shared reports).
- Page header in the reference style: large title, muted subtitle, actions on the right.
- Every table shows status columns as pills (dot plus word) and ISO timestamps as readable dates by default.
- Seed data now pairs each document's branch with its own company, so branch-scoped users see their branch's documents; branch-level permissions are enforced in the mock server.
- Fixed: a global `button { font: inherit }` rule outranked Tailwind utilities, so text sizes on buttons were ignored. Element defaults now sit in `@layer base`.

## Redesign R1 — Role-based shell and access

See `docs/REDESIGN-PLAN.md`.

- New shell following the `hhys-erp-theme` skill: top pill bar with section tabs, a left page rail (icons with tooltips; pin to show names), a working-scope pill, and a screen-height frame where only the content area scrolls.
- One navigation table (`src/lib/navigation.ts`: sections → pages → tabs) drives the top bar, rail, mobile drawer, command palette and route guard. Related pages are grouped as tabs (e.g. Orders · Delivery challans).
- Central route guard: a role cannot open by URL a page it cannot see. A unit test checks every page in the app has an access rule.
- Role permissions rewritten to the approved table: e.g. Warehouse Staff sees only Home, Inventory, Goods receipt and Stock reports, with no money; Branch Manager no longer gets Admin or Masters.
- Sign-in: role cards instead of a dropdown, the email follows the chosen role, the welcome message shows the user's real email, and the last role is remembered.
- Old duplicate placeholder URLs redirect to their merged pages.

## Frontend Phase B — Backend-ready data layer

See `docs/DATA-LAYER.md`.

- Typed ports per module with a registry choosing the data mode: `mock` (in memory), `msw` (HTTP adapter answered by an MSW service worker) or `http` (real backend). Screens and hooks import data only through the registry; ESLint enforces it.
- Hooks no longer send permission lists. The mock server derives permitted companies and branches from the demo session, as a real server would. Query keys include the user.
- One resource table drives the HTTP adapter, the MSW handlers and `api-contract/openapi.yaml`. The spec is generated (102 paths, 210 schemas) from the table and the TypeScript types, and CI checks it is current. The earlier hand-written spec is kept as `planned.openapi.yaml`.
- A contract test checks that every port returns the same result over HTTP as in memory. The e2e suite runs in both mock and msw modes.
- All money is now integer paise, in types, seeds, engines, forms, CSV and approval thresholds. A text capture of 122 pages before and after showed every formatted amount unchanged. Three screens that had been printing raw numbers (stock ledger unit cost, approval amounts, inter-company totals) now show currency.
- Fixed: accounts, group, workflow and purchasing lists ignored the selected company and permissions. Stock balances ignored company scope. Inventory overview read seed data for product names. The CSV export of the stock overview included "Value at cost" for roles that cannot see it. Landed-cost shares could leave paise unallocated.
- The msw-mode app shows an error with a reload button if the mock API worker does not start within 15 seconds, instead of loading forever.

## Frontend Phase A — Safety net and fixes

See `docs/FRONTEND-PLAN.md`.

- Replaced the Node test files, which re-implemented logic instead of importing it, with Vitest tests against the real engines, services, permissions, CSV export, API client and shared components.
- Fixed approval rules treating `AND` conditions as OR, landed-cost `NaN` when the allocation basis totals zero, and inventory balances (reversed receipts added stock, all-location totals ignored receipts, outbound value was added). Stock reversals now post before the original is marked reversed, and they respect the negative-stock policy.
- Fixed the viewer role being redirected to `/403` from Products: inline Create/Import actions used the page-level `PermissionGate`.
- CSV exports now escape spreadsheet formulas, include a UTF-8 BOM, use visible columns only and never print header functions. Product imports are capped at 5 MB.
- API client: UUID correlation and idempotency IDs, real scope headers, safe handling of non-JSON and network errors; removed the undefined `hybrid` data mode.
- Added root and app error boundaries, a global error page, a not-found page and an app loading state. Unknown URLs show "Page not found" instead of "Access denied".
- Added security headers (CSP, HSTS, frame, referrer and permissions policies). Demo credentials and role switching only appear in mock mode.
- Docker: standalone output, non-root user, health check, `.dockerignore`, `NEXT_PUBLIC_*` passed as build arguments. CI uses `.nvmrc`; Node/npm engine ranges no longer block installs on newer patch versions.
- Playwright mobile project now runs on Chromium (it silently required WebKit). Fixed the search button's accessible name on mobile.

## Phase 5 — Purchasing and suppliers foundation

- Added supplier, supplier-item, requisition, purchase-order, GRN, supplier-bill, return, payment-lite and purchasing-settings models with Zod schemas.
- Added purchase tax totals, landed-cost allocation, unit/weight variance, receipt validation, over-receipt tolerance, three-way-match and return-cap helpers.
- Added scoped mock procurement services/hooks and synthetic suppliers, requisitions, purchase orders, GRNs, bills, returns and payments.
- Added Purchase overview, Suppliers, Requisitions, Purchase Orders, Goods Receipt, Supplier Bills, Purchase Returns, Supplier Price Lists and Reorder Assistant routes.
- Added purchasing documentation and client confirmation items for supplier, tolerance, ITC, landed-cost, weight and shade rules.

## Phase 4 — Sales and billing foundation

- Added typed CustomerLite, quotation, order, challan, invoice, return, payment, number-series and sales-settings models with Zod boundaries.
- Added integer-paise tax and totals functions for inclusive/exclusive pricing, intra/inter-state GST, round-off, amount-in-words and tile breakage calculations.
- Added scoped mock sales services/hooks and seeded customers, quotations, orders, challans, invoices, returns and payments.
- Added Sales overview, quotations, orders, challans, invoices, counter billing, returns, customers-lite and debit-note routes.
- Added sales model documentation and client confirmations for GST, numbering, credit, discount, tile and invoice rules.

## Phase 3 — Inventory foundation

- Added typed inventory entities for locations, batches, serials, ledger movements, derived balances, reservations, transfers, adjustments, counts, reorder rules and costing settings.
- Added a single mock posting engine with base-unit conversion, negative-stock, batch and serial guards, plus scoped TanStack Query hooks and synthetic branch inventory data.
- Added Stock Overview, Ledger, Batches, Serials, Transfers, Adjustments, Counts, Alerts and Reports routes with permission-aware stock value presentation.
- Added inventory model documentation and client confirmations for costing, locations, shade control, expiry, counts and inter-company treatment.

## 2026-10-23 — Build resilience

- Removed the build-time `next/font/google` network dependency so the app uses the existing Geist/system fallback stack when offline or behind a proxy. `npm run build` now completes without fetching Google Fonts.

## Phase 2 — Product Master documentation

- Added `docs/PRODUCT-MODEL.md` with the typed product/variant entity model, group/company scope, three-level categories, unit conversion groups, pricing and cost rules, variant-axis generation safeguard, and division-attribute extension guidance.
- Updated architecture guidance for Product Master types and Zod schemas, scoped mock services with TanStack Query, product/master routes, permission-aware data minimization and browser-persisted drafts.
- Expanded client confirmation and open-work notes for catalog scope, brands, attributes, tax/HSN, units, prices, SKUs, warranties and media.
- Scope remains frontend-only and mock-backed. Seed records are synthetic and not valid business, GST, HSN or live-transaction data. No application code, routes, package files or services were changed.

This entry documents the approved Phase 2 handoff scope; final validation is recorded in the implementation handoff.
