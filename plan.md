# HHYS Inframart ERP + CRM — Phase 1 Plan

> Historical Phase 1 plan. The code now covers Phases 1–12; current frontend work follows [`docs/FRONTEND-PLAN.md`](docs/FRONTEND-PLAN.md).

## Scope and implementation approach

Build only the frontend foundation for a large internal ERP + CRM, Phase 1 of 12. Deliver an authenticated demo shell, design tokens, permission-aware navigation, group/company/branch/division context, typed in-memory mock services, reusable shared components, Kerala demo seed data, an organization-aware dashboard and route placeholders. Add a user-menu regional preferences editor backed by persisted locale state so country, currency, tax labels, date format and financial-year start affect shared formatters. English is the Phase 1 interface language; the centralized catalog prepares for later Malayalam translation. Do not implement transactional/business-module screens, backend APIs, a database or real authentication.

Use Next.js App Router, strict TypeScript with `noUncheckedIndexedAccess`, Tailwind CSS, shadcn-style Radix primitives and lucide-react. Add TanStack Table and Query, React Hook Form + Zod, Zustand, Recharts through a shadcn-style chart wrapper, date-fns, sonner, cmdk and next-themes. Use Geist through `next/font`; pin Node/npm metadata, use Prettier with its Tailwind plugin and provide `build`, `typecheck`, `lint`, `format:check` and combined `check` scripts. Centralize the English UI catalog for later Malayalam support; keep domain models and Zod schemas in `src/types` and semantic icons in `src/lib/icons.ts`.

Keep mock datasets behind typed services and TanStack Query hooks. Product-list requests carry company, branch and division context plus pagination/search/sort/filter options; role scope constrains the demo data. Mock list service methods simulate 200–600 ms latency and expose error injection. Zustand stores the demo session/role override, selected organization context, shell state, density and locale preferences in local storage. Permission helpers are shared by route access, navigation and sensitive cost/margin presentation. Future API implementations can replace mock services without changing shared UI.

## Project structure

- `src/app/(auth)/login`: mock email/password sign-in and demo role picker.
- `src/app/(app)`: authenticated demo layout, dashboard, branded 403 route and a catch-all module placeholder route for every sidebar destination.
- `src/app/dev/components`: non-navigation shared-component showcase with 500 mock product rows.
- `src/components/ui`: Radix/shadcn-style primitives and chart wrapper; `src/components/layout`: shell, sidebar, topbar, organization switchers, user menu and command palette; `src/components/shared`: generic data table, headers, cards, statuses, form field, numeric/date controls, regional-preferences editor, empty/loading/confirmation patterns and permission boundary.
- `src/features/<module>`: empty future boundaries for CRM, sales, procurement, inventory, finance/admin and reporting work; no business module screens in Phase 1.
- `src/lib`: theme/app constants, central English messages, permissions, navigation, formatters, utilities and icon map.
- `src/services`: typed product/dashboard/auth contracts and mock implementations; `src/mocks`: group/company/branch/division/user seeds and product/customer/transaction generators.
- `src/store`: persisted demo/session/organization/UI/locale preferences; `src/types`: domain interfaces and Zod schemas; `src/hooks`: organization, locale, query and unit-conversion hooks.
- `docs`: architecture, design tokens, client content awaiting confirmation and the Phase 1 implementation TODOs.

## Design system

**Design Movement.** Reuse the supplied HHYS theme: a Vertix-inspired fintech dashboard adapted for compact construction-retail operations, with data-dense enterprise readability.

**Core Principles.** Scope before numbers; calm high-signal hierarchy; actions must be obvious and reversible in the demo; status and permission are communicated with words/icons as well as color.

**Color Philosophy.** A soft cool-grey canvas and floating white surfaces keep long operational sessions calm. Near-black/near-white pill actions carry hierarchy, following the HHYS reference. The vivid orange `#F95B15` is a provisional accent for focus, progress and restrained emphasis—not small body text. The official logo and accent color are unconfirmed. Semantic success, warning, danger and info colors remain tokenized and paired with labels/icons. Dark mode has complete canvas, card and control tokens.

**Layout Paradigm.** A floating rounded application shell organizes work around a compact grouped icon rail, a persistent top pill bar and a second compact scope row for company/branch/division. The dashboard uses an asymmetric chart-plus-receivables composition; operational modules later inherit the same page header and table frame. Tablet keeps an icon rail; mobile uses a drawer. Tables scroll horizontally with a sticky first column.

**Signature Elements.** (1) A colored active-company chip always visible beside company switching. (2) Soft floating cards, pill controls and compact status chips. (3) Exactly one orange-gradient KPI hero per screen, with other KPI cards kept quiet.

**Interaction Philosophy.** Changes of company, branch, division, demo role and density should be immediately legible and reversible. Keyboard navigation is first-class: Cmd/Ctrl+K opens navigation/quick actions, focus rings remain visible, and menus expose permission-filtered options. The local role switcher is a demo affordance, not an authorization boundary.

**Animation.** Use short 150–250 ms ease-out transitions for hover lift, menus and popovers; avoid animating dense table rows or data. Respect `prefers-reduced-motion`, remove decorative motion when reduced, and never use animation to communicate a business status.

**Typography System.** Geist Sans via `next/font` for UI and headings; page titles are bold and tightly tracked, card titles semibold, helper copy muted, and dense tables compact. All money and quantities use tabular numerals and Indian-locale formatting.

**Brand Essence.** A clear operations workspace for the people coordinating HHYS Inframart’s companies, branches and product divisions. Personality: grounded, capable, clear.

**Brand Voice.** Headlines are direct and specific; actions use short verbs; helper copy explains scope or demo limits without sales language. Examples: “Everything under one roof. One clear view behind the counter.” and “Switch your scope; see the numbers follow.”

**Wordmark & Logo.** Until official artwork is provided, use a compact HHYS “H” monogram built as a roofline/structural mark inside a charcoal rounded tile with one orange stroke. Treat it as a temporary application mark—not an approved corporate wordmark.

**Signature Brand Color.** Provisional HHYS orange `#F95B15`, used as an accent/focus color pending logo and palette confirmation; it is not represented as verified corporate brand color.

## Runtime and route model

Use only client-side demo session state; login persists a selected demo user, and the app route guard redirects unsigned users to `/login`. Permission-denied module routes reach `/403`; Sales Executive does not see cost price/margins or restricted menu destinations. Every navigation destination has a PageHeader and the “Module coming in a later phase” EmptyState; dashboard and developer showcase are the only non-placeholder app screens. Dashboard KPIs/chart derive deterministically from selected scope. Ship a static `public/manus-routes.json` covering the root, login, dashboard, 403, showcase and all module paths before starting the configured development server. Do not enable server or database services.

## Completion and handoff

Provide `docs/ARCHITECTURE.md` (under two pages), `docs/DESIGN-TOKENS.md`, `docs/CONTENT-TO-CONFIRM.md` and `docs/TODO.md`. Preserve unresolved legal entity/GST/mapping/logo/palette details as explicit client confirmations. Hand off the Phase 1 foundation and a concise checklist of what was built and what to review, then stop for the Phase 2 prompt.

## Phase 2 — Product Master plan (proposed)

### Scope and implementation approach

Build the Product Master only. Keep the application frontend-only, with realistic synthetic in-memory services, and do not add a database, API, stock workflows, billing, procurement, CRM or approval processing. Reuse the Phase 1 shell, organization context, CSS tokens, shared DataTable, PageHeader, StatCard, StatusBadge, form primitives, MoneyInput, QuantityInput, permission helpers, icon map, mock-service latency/error conventions and English message catalog.

Model products, variants, categories, brands, units and per-product conversions, division attributes, editable tax/HSN records, price lists, price entries, and activity history as typed entities with Zod schemas. Product records carry group/company catalog scope, owning company where applicable, branch availability, division/category/brand, status, images/documents/tags, HSN/tax, batch/serial tracking and warranty. Variants carry SKU/barcode, attribute values, unit overrides, status, and branch reorder/minimum quantities as data only. Keep the Phase 1 component-showcase fixtures separate from the real Product Master entities and service so existing Phase 1 behavior remains stable.

Implement scoped, typed mock services for Products, Variants, Categories, Brands, Units, Attributes, Taxes, Price Lists and Pricing. Follow the existing 200–600 ms mock latency/error-injection contract and pass company, branch, division and role-allowed scopes through list/get/mutation calls. Add TanStack Query hooks with organization-aware cache keys and invalidation; use optimistic updates for status toggles. Generate at least 600 parent products and 1,500 variants across the existing 11 divisions and three branches. Use fictional brands except Kohler; use clearly dummy Kohler model names, synthetic tax/HSN data, and mark all new catalog seeds as dummy data in client-confirmation documentation.

### Screens and navigation

Add `/products`, `/products/[id]`, `/products/new`, `/products/[id]/edit`, and `/products/pricing`; add master routes below `/masters/` for categories, brands, units/conversions, attributes, tax/HSN, price lists and divisions. Add the Products and Masters destinations to permission-filtered navigation and the command palette; keep stock, billing, purchasing and CRM routes as their existing later-phase placeholders.

The product list uses the shared DataTable, scope-aware service pagination, data-quality stats, status/division/category/brand/tracking/price-list filters, saved-view slot, CSV export, bulk actions, row quick-view and grid/list presentation. Extend the shared DataTable only where controlled search/sort/filter callbacks are needed for service pagination; retain its current showcase defaults. Product detail provides Overview, Variants, Pricing, Units, Stock placeholder, Documents and Activity tabs. Product create/edit uses React Hook Form + Zod, dynamic division/category attributes, units/conversions, variants, pricing/tax, inventory settings, media and documents, autosaved local drafts, duplicate-SKU validation, and draft/publish states. The variant generator builds an attribute-axis matrix, supports inline SKU/barcode/price/status editing, and warns before more than 200 combinations. Unit conversion includes a live calculator and rejects impossible factors. SKU generation follows a configurable `{DIV}-{BRAND}-{SEQ}` pattern; barcode preview uses Code128.

Pricing contains editable price lists and a variant-by-list price grid. Its bulk-update wizard scopes by division/brand/category/selection, applies percentage or fixed adjustments with a rounding rule, previews before/after values, warns and requires explicit confirmation for negative-margin outcomes, and leaves Phase 8 approval as a “Requires approval” stub. Master screens reuse DataTable and create/edit sheets; Categories has a reorderable three-level tree. CSV import uses a dynamically loaded parser, row-level validation, column mapping, preview and a downloadable template; export respects role-visible columns. Preserve accessible keyboard operation, responsive tables/forms, loading/empty/error-retry states, and the existing light/dark and comfortable/compact modes.

### Permissions, privacy and organization scope

Add `products:view`, `products:create`, `products:edit`, `products:delete`, `products:viewCost`, `products:managePricing`, `products:import`, `products:editInventorySettings`, `masters:manage` and `taxes:manage`. The two additional permissions keep tax-master access and warehouse inventory-setting edits least-privileged. Owner/Admin has all; Company/Branch Managers have all except delete; Purchase Officer has view/create/edit and viewCost; Accountant has view, viewCost and tax-master access; Sales Executive, Billing Clerk and Viewer have view only; Warehouse Staff can view and edit inventory settings only. Apply permissions to navigation, routes, forms, cost/margin cells, price actions, quick actions and export serialization. Cost and margin data must be omitted from both UI and CSV results for roles without `products:viewCost`, never merely visually masked. Every query and mutation must honor permitted company and branch scope plus the selected division.

### Project structure and documentation

Add typed Product Master models/schemas under `src/types/`, generators and seeds under `src/mocks/`, mock service contracts/implementations under `src/services/`, organization-aware query hooks under `src/hooks/`, and bounded screen/form/table components under `src/features/products/` and `src/features/masters/`. Route files live under `src/app/(app)/products/` and `src/app/(app)/masters/`. Extend `src/lib/permissions.ts`, `src/lib/navigation.ts`, `src/lib/messages.ts`, the command palette and `public/manus-routes.json`. Persist only local autosave drafts in browser state; business entities remain in-memory demo data. Add `docs/PRODUCT-MODEL.md`, update Architecture and Content-to-Confirm docs, and create `docs/CHANGELOG.md` if a Phase 1 defect is found and minimally fixed.

### Dependencies, design and build workflow

Keep the existing Next.js 16, strict TypeScript, Tailwind v4, Radix/shadcn and Lucide-via-central-map stack. Add Papaparse with types for CSV and JsBarcode with types for Code128 previews; dynamically import both at their use sites. Use an accessible drag-sort utility for category reorder without introducing a second component library. Keep the Vertix-inspired HHYS theme exactly: soft grey canvas, floating white cards, pill controls, black primary actions, provisional orange accent, restrained single gradient KPI, soft shadows, token-only colors, complete dark mode, and AA contrast. Direct microcopy stays short and operational; all interface copy remains centralized in `src/lib/messages.ts`.

After approval, first update the complete outcome-based `TODO.md`, inspect/reuse TypeScript diagnostics, and restart the existing Preview service on its configured port so it loads the synchronized project environment. Implement in incremental batches, keep `/manus-routes.json` synchronized, run `npm run check` and `npm run build`, and verify the supplied acceptance behaviors in the existing demo Preview. Do not enable server/database or publish publicly. When accepted, commit and push the verified Phase 2 state to canonical `origin/main` as the checkpoint, then provide the built/tested checklist and stop for the Phase 3 prompt.
