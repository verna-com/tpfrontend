# Phase 1 outcomes

> Acceptance checklist from Phases 1–2. Some boxes predate later work and still need reconciling against the code. Current frontend work follows [`docs/FRONTEND-PLAN.md`](docs/FRONTEND-PLAN.md).

## 1. Foundation, tooling and project conventions

- [x] Build only the foundation of a large internal ERP + CRM web app for HHYS Inframart, Phase 1 of 12; do not build real business module screens.
- [x] Use Next.js (latest stable), App Router, TypeScript strict with `noUncheckedIndexedAccess`, Tailwind CSS + shadcn/ui (Radix primitives) as the only component system, lucide-react as the only icon library, TanStack Table, TanStack Query, React Hook Form + Zod, Zustand, Recharts via shadcn chart components, date-fns, sonner, cmdk, and next-themes.
- [x] Use Prettier with Tailwind plugin; `npm run check` runs typecheck + lint + format check. Provide `build`, `typecheck`, and `lint` scripts. No `any`, unused code, or TODO without an entry in `docs/TODO.md`.
- [x] Preserve the requested structure: `src/app/(auth)/login`, `src/app/(app)/layout.tsx`, dashboard, module placeholder route(s), 403, `src/app/dev/components`; `src/components/ui`, `layout`, `shared`; per-module empty feature folders; `src/lib`, `services`, `mocks`, `store`, `types`, `hooks`; and `docs`.

## 2. HHYS visual system, accessibility and responsive shell

- [x] Use a professional, calm, data-dense enterprise UI with neutral base, one confident primary colour and semantic success/warning/danger/info colours; all tokens as CSS variables for colours, radius, spacing and shadows; full light and dark mode through next-themes. Primary brand colour is a placeholder to be replaced with exact brand colours later and documented.
- [x] Use Inter or Geist via next/font and tabular numbers for every money and quantity column. Provide comfortable/compact density toggle in Zustand, applied globally.
- [x] Sidebar collapses to icons on tablet and a drawer on mobile; tables scroll horizontally with sticky first column.
- [x] Keyboard navigation, visible focus rings, proper aria labels, status never conveyed by colour alone. Use the project HHYS/Vertix theme: floating rounded enterprise shell, pill controls/actions, restrained placeholder orange accent, soft shadows and compact icon rail; orange is not used as small body text; maximum one orange-gradient hero card per screen. Honor reduced motion.
- [x] Icon map is centralized in `src/lib/icons.ts`; components import icons only through it, except inside `components/ui`. Use named Lucide imports, 16px icons in buttons/inputs/table cells, 20px in sidebar/topbar, 24px+ only in empty states/page headers; stroke 1.75, currentColor. Icon-only buttons have aria-label and shadcn Tooltip; decorative icons have `aria-hidden="true"`.

## 3. Group/company/branch/division context and locale

- [x] Model Group -> Company -> Branch -> Division -> Products. Company fields: id, name, legalName, gstin, address, logo, invoicePrefix, currency, financialYearStart. Branch fields: id, companyId, name, type (`showroom|warehouse|office`), address, phones[]. Division fields: id, name, slug, shared-across-group flag or companyId. User fields: id, name, email, roleId, companyAccess[], branchAccess[]. Include Role and Permission.
- [x] Seed 2–3 placeholder companies and the 3 real branches distributed among them; map all 11 divisions realistically to branches without assigning every division to every branch. Exact company/branch/division mapping is unconfirmed; use realistic placeholders and flag for confirmation.
- [x] Seed divisions: Kohler Exclusive Showroom, SS Steel Division, Hardware, Steel & Cement, Roofing Structural, Paints & Coatings, Sanitary, Electrical & Lighting, Tiles, Door Lock, Modular Kitchen. Division seed data must be editable later. Products later need Brand and Division fields.
- [x] Seed branches: Kayamkulam (Alappuzha), Kollam (NH 47, Pallimukku), Kochi (“Niche Interiors” by HHYS). Businesses are a Kerala construction-materials retail group trading since 1920, positioned as “everything under a single roof”; this is an internal back-office app, not the public website.
- [x] Locale settings are editable: India, GST, HSN codes, INR with lakh/crore grouping, DD/MM/YYYY, financial year beginning 1 April, English. Centralize all UI strings so Malayalam can be added later.
- [x] Company switcher lists accessible companies plus “All companies (Group view)” for permitted roles. Branch switcher is filtered by company and includes “All branches”. Division filter includes “All divisions”. Keep selections in Zustand + localStorage and expose `useCompany()`, `useBranch()`, `useDivision()`. Show a coloured company chip in topbar at all times. Every service call receives companyId, branchId and divisionId.
- [x] Changing company, branch or division updates topbar chip, switcher options and dashboard numbers.

## 4. App navigation, routes and shell controls

- [x] Sidebar navigation is grouped and permission-aware with active states and mock badge counts on Approvals and Follow-ups: Overview—Dashboard; Sales—CRM (Leads, Pipeline, Follow-ups), Quotations, Sales Orders, Invoices, Returns; Customers—Customers, Payments and Ledger; Procurement—Suppliers, Purchase Orders, Goods Received; Inventory—Products, Stock, Transfers, Adjustments; Control—Approvals, Reports; Group—Companies and Branches, Inter-company; Admin—Users and Roles, Audit Log, Settings.
- [x] Topbar provides breadcrumbs, Cmd/Ctrl+K command palette with navigation and mock quick actions such as “New Invoice”, company/branch/division switchers, notification bell with popover, theme toggle and user menu.
- [x] Every sidebar item has a route with PageHeader + EmptyState and text “Module coming in a later phase”. Dashboard has 4 StatCards and one chart that react to selected company, branch and division.
- [x] `/dev/components` is hidden from normal navigation and demonstrates every shared component working with 500 mock rows.

## 5. Demo login, RBAC and protected data

- [x] Permission strings use `module:action`, e.g. `invoices:create`, `invoices:approve`, `products:viewCost`, `stock:adjust`, `reports:viewGroup`.
- [x] Default permission matrix in `lib/permissions.ts` for Owner/Admin, Company Manager, Branch Manager, Sales Executive, Billing Clerk, Warehouse Staff, Purchase Officer, Accountant, Viewer.
- [x] Provide `<Can permission="...">`, `usePermission()`, route guard in `(app)` layout redirecting unauthorized routes to a branded 403 page. Cost price and margins can be hidden by permission; Sales Executive cannot see cost.
- [x] Login page is a mock email/password form with “Demo: sign in as…” role picker. User menu includes role switcher in demo mode so permissions can be tested without logging out.
- [x] Signing in as Sales Executive hides cost data and restricted menu items; opening a restricted URL shows 403.

## 6. Shared components and formatting

- [x] Generic `DataTable<T>` uses TanStack Table and supports sorting, global search, per-column filters, column visibility menu, row selection with bulk-action bar, server-style pagination (`page/pageSize/total`), loading skeleton, empty state, density-aware rows, sticky header, CSV export and saved-views slot.
- [x] Build PageHeader (title, description, breadcrumbs, actions), StatCard (value, delta, sparkline slot), StatusBadge, EmptyState, ConfirmDialog, and React Hook Form + Zod FormField wrappers with inline errors.
- [x] MoneyInput supports ₹ and Indian digit grouping. QuantityInput supports value + unit selector with conversion hook stub. DateRangePicker presets: Today, This week, This month, This FY.
- [x] `lib/formatters`: `formatINR` (lakh/crore aware, compact option), `formatQty(value, unit)`, `formatDate`, `formatRelative`, all driven by locale settings.
- [x] StatusBadge pairs icon, text and colour: paid CheckCircle2, pending Clock, overdue AlertTriangle, rejected XCircle, draft FilePen, cancelled Ban, approved BadgeCheck, partial CircleDashed.
- [x] Add shadcn components as needed: button, card, input, textarea, label, select, dialog, sheet, tooltip, popover, command, calendar, table, checkbox, switch, tabs, badge, separator, skeleton, scroll-area, avatar, progress, alert, collapsible, dropdown-menu, breadcrumb, form, sonner, chart. Customize only through design tokens and files in `components/ui`.

## 7. Typed service layer and mock data

- [x] Each domain has a typed service interface (e.g. ProductService list/get/create/update/delete) and mock implementation backed by in-memory arrays, simulated 200–600ms delay and configurable error flag for testing error states.
- [x] Components never import mock data directly; use TanStack Query hooks (e.g. `useProducts(params)`). Every list call accepts `{ companyId, branchId?, divisionId?, page, pageSize, search, sort, filters }`.
- [x] Seed 12 demo users across all roles with varied company/branch access and realistic Kerala names and places. Include generator helpers so later phases can create 500+ product, customer and transaction rows.
- [x] Frontend only: no backend, database or real auth library. Future real API can replace the service layer without changes to UI components.

## 8. Documentation and unresolved business content

- [x] `docs/ARCHITECTURE.md` under 2 pages covers folder conventions, service-layer pattern, permission model and how to add a module.
- [x] `docs/DESIGN-TOKENS.md` covers colours, spacing, typography and icon rules.
- [x] `docs/CONTENT-TO-CONFIRM.md` flags unconfirmed company/branch/division mapping, GST details, exact division list, brand colours and logo.
- [x] Record any remaining TODOs in `docs/TODO.md`.

## 9. Validation and acceptance evidence

- [x] `npm run check` and `npm run build` pass with no errors or warnings; `tsc --noEmit` and `npm run lint` pass with zero errors; no console errors.
- [x] Verify company/branch/division switching updates chip, options and dashboard values; Sales Executive cost/menu restrictions and 403; dark mode; density toggle; mobile drawer; Cmd/Ctrl+K; and shared-component showcase with 500 rows.
- [x] Verify no imports from lucide-react outside `src/lib/icons.ts` and `components/ui`; no other icon library in package.json; no Material UI.
- [x] Dashboard Lighthouse accessibility score is 90 or above.
- [x] Deliver a checklist of what was built and what to test, then stop and wait for the Phase 2 prompt.

# Phase 2 outcomes — Product Master

## 1. Product Master entities and validation

- [ ] **Product Master domain model and editable schemas.** Define Category with `id`, `name`, `slug`, `parentId` (three levels), `divisionId`, `sortOrder` and `status`; Brand with `id`, `name`, `logo`, `divisionIds[]`, `isAuthorizedDealer` (true for Kohler), `defaultWarrantyMonths` and `status`; Unit with `id`, `name`, `symbol` and `type` (`count | weight | length | area | volume | pack`); and per-product UnitConversion with `baseUnit` plus alternate units containing factor-to-base, along with `saleUnit`, `purchaseUnit` and `stockUnit` per product. Conversion examples: Tiles—1 box to N pieces, X sq.ft and Y sq.m; Steel—1 tonne = 1000 kg and 1 piece to its weight-per-piece in kg; Cement—1 bag = 50 kg; Paint—1 pack to N litres.
- [ ] **Division-specific attributes and catalog entities.** AttributeDefinition has `id`, `name`, `type` (`text | number | select | multiselect | colour`), `options[]`, `unit`, `divisionIds[]` and `isVariantAxis` (e.g. size, finish, shade). Seed attributes: Tiles—size mm, finish, shade/colour, surface, thickness, pieces per box, coverage per box, design series; Steel—grade, diameter, thickness, length, weight per piece; Cement—grade OPC/PPC and bag weight; Roofing—sheet thickness, length, coating and colour; Paints—shade code, base, pack size and finish type; Sanitary/Kohler—collection, model number, colour and warranty; Electrical—wattage, voltage, colour temperature and warranty; Hardware—material, size and finish; Door Lock—type, finish and handle style; Modular Kitchen—module type, material and dimensions.
- [ ] **Product, Variant, tax and price data.** Product (parent) has `id`, `name`, `description`, `divisionId`, `categoryId`, `brandId`, `productType` (`standard | variant | kit-set | service-charge`), `catalogScope` (`group | company`) with nullable `ownerCompanyId`, `availableBranchIds[]`, `status` (`active | draft | discontinued`), `images[]`, `documents[]`, `tags[]`, `hsnCode`, `taxId`, `trackBatch`, `trackSerial`, `warrantyMonths`, `createdAt` and `updatedAt`. Variant (SKU) has `id`, `productId`, `sku`, `barcode`, `attributeValues{}`, unit overrides, `images[]`, `status`, and `reorderLevel`/`minStock` per branch as data only; stock workflows are Phase 3. TaxRate has `id`, `name`, `gstPercent`, `cessPercent`, `isActive`; HSNCode has `code`, `description`, `defaultTaxId`. Seed editable common tax slabs 0, 5, 12, 18 and 28; confirm rates and HSN codes with the HHYS accountant. PriceList has `id`, `name` (MRP, Retail, Dealer, Contractor, Project/Special), `isDefault`, `status`, `taxInclusive`; PriceEntry has `variantId`, `priceListId`, `unit`, `price`, `effectiveFrom`, `effectiveTo`, `changedBy`, `reason`, plus per-variant `costPrice` gated by permission. Include mock ActivityLog entries for product changes.

## 2. Scoped mock services and query hooks

- [ ] **Replaceable Product Master service layer.** Create typed interfaces and mock implementations for ProductService, VariantService, CategoryService, BrandService, UnitService, AttributeService, TaxService, PriceListService and PriceService. Use in-memory arrays, simulated 200–600ms latency and configurable error injection, following the Phase 1 pattern. All list calls accept `{ companyId, branchId?, divisionId?, page, pageSize, search, sort, filters }`; get/create/update/delete operations honor explicit organization scope. TanStack Query hooks cover each service (`useProducts`, `useProduct`, `useVariants`, etc.), use organization-aware cache keys and invalidate affected queries on mutations. Status toggles use optimistic updates. Components consume hooks, not seed arrays.

## 3. Synthetic product catalog and conversions

- [ ] **Seeded catalog at the requested scale.** Generate at least 600 products and 1,500 variants realistically across all 11 divisions and 3 branches; Tiles and Hardware have the most variants. Use fictional brand names except Kohler. Do not invent real Kohler model numbers; use clearly dummy names such as “Kohler Sample Basin 01”. Mark every seed product as dummy data in the documentation.
- [ ] **Division-specific unit and price seed examples.** Tile examples include box/pcs/sq.ft/sq.m conversions with mathematically correct factors; steel includes weight-per-piece and kg/tonne conversions; cement includes bag weight; paints include pack sizes. Every variant has price entries in at least Retail, Dealer and Contractor lists, plus a cost price.

## 4. Product list, detail and scope-aware presentation

- [ ] **Product list at `/products`.** Show a PageHeader, black-pill “+ New product” action, Import and Export pills, and four StatCards: Total products, Active, Draft, Missing price/HSN (data-quality warning); at most one uses the orange gradient. Provide pill tabs All / Active / Draft / Discontinued with count chips, division chips, and filters for category, brand, tracking (batch/serial), price list and missing data. Use the shared DataTable with column chooser, sortable columns, saved views, row quick-view side sheet, row actions (edit, duplicate, activate/deactivate, view history), and bulk actions (change category, change status, export, update price). Provide grid/list toggle; product cards show image, brand, division chip and price range. Respect global company, branch and division filters in rows and stat cards.
- [ ] **Product detail at `/products/[id]`.** Header includes image, name, status badge, brand, division and action pills. Tabs are Overview, Variants, Pricing, Units, Stock, Documents and Activity. Stock displays the placeholder card text “Stock view arrives in Phase 3”. Cost price and margin sections are visible only with `products:viewCost`.

## 5. Product create/edit, variant generation and unit conversion

- [ ] **Product forms at `/products/new` and `/products/[id]/edit`.** Use a tabbed or stepper form with sticky action bar and Basic info, Attributes (dynamic by division/category), Units and conversions, Variants, Pricing, Tax (HSN + GST), Inventory settings (batch/serial tracking, reorder levels per branch, branch availability), Media and documents. Division selection drives applicable attributes and unit presets (e.g. Tiles loads box/pcs/sq.ft/sq.m and tile attributes). Use React Hook Form + Zod, inline errors, unsaved-changes warning, autosave draft to local state, duplicate-SKU detection, and save as draft or publish.
- [ ] **Variant generator and SKU/barcode behavior.** Select variant-axis attributes (e.g. size × finish × shade), preview the combination matrix, generate SKUs automatically, then edit price, barcode and status in an inline grid. Warn before generating more than 200 combinations. Generate SKU/barcode using a configurable pattern such as `{DIV}-{BRAND}-{SEQ}` and show a Code128 barcode preview.
- [ ] **Unit conversion builder behavior.** Provide a live calculator (enter 25 boxes and show pcs, sq.ft and sq.m) and validate impossible factors. Confirm the acceptance examples: create a tile product with size × finish × shade variants, generated SKUs, and correct conversions for 25 boxes; create a steel product sold in kg and tonne with weight-per-piece, and verify its conversions.

## 6. Price lists, price grid and bulk update

- [ ] **Pricing screen at `/products/pricing`.** Provide a price-list manager and grid where rows are variants and columns are price lists, with inline editing and effective dates. Show margin percentage only with `products:viewCost`. Price history opens in a per-variant drawer. Mark where Phase 8 approval will hook in using a “Requires approval” stub badge; do not build approvals.
- [ ] **Bulk price update preview and confirmation.** Wizard chooses scope (division/brand/category/selection), price list, percentage or fixed change, and rounding rule. Preview the accurate before/after diff with warnings for negative margin; do not apply a negative-margin change without explicit confirmation. Verify a bulk preview shows accurate before/after values and blocks the negative-margin change until confirmation.

## 7. Master data and CSV import/export

- [ ] **Master screens under `/masters/...`.** Provide DataTable plus create/edit sheets for Categories (three-level tree with drag-to-reorder), Brands, Units and conversions, Attributes, Tax and HSN, Price lists, and Divisions (edit names/status/branch mapping, building on Phase 1). Keep rates and HSN records editable data, not hardcoded business logic.
- [ ] **CSV import wizard and permission-aware export.** Upload CSV, map columns, validate with row-level errors, preview, then import; provide a downloadable template. Export the current view to CSV. Use PapaParse loaded via dynamic import. Verify CSV import rejects bad rows with clear errors and imports good rows; exports respect permissions and omit unauthorized cost/margin fields entirely.

## 8. Permissions, data minimization and company scope

- [ ] **Product Master permission matrix.** Extend `lib/permissions.ts` with `products:view`, `products:create`, `products:edit`, `products:delete`, `products:viewCost`, `products:managePricing`, `products:import`, `products:editInventorySettings`, `masters:manage` and `taxes:manage` so tax-master and warehouse inventory-setting access can stay least-privileged. Owner/Admin has all; Company Manager and Branch Manager have all except delete; Purchase Officer has view/create/edit plus viewCost; Accountant has view plus viewCost plus tax masters; Sales Executive has view only and NO cost or margin; Billing Clerk has view only; Warehouse Staff has view plus edit inventory settings only; Viewer has view only. Document the matrix. Apply permissions to menus, routes, fields, forms, price actions and exports. Unauthorized cost/margin must be absent from the UI and serialized CSV, not visually masked.
- [ ] **Organization-aware Product Master behavior.** Every product list/detail/mutation and relevant aggregate respects permitted company/branch access plus the selected company, branch and division. Switching company, branch or division filters the list and stat cards. Group/company catalog ownership and branch availability remain separate from later stock-level workflows.

## 9. Product Master navigation and shortcuts

- [ ] **Navigation and command palette.** Put Products under Inventory and add a new Masters area; add route-aware breadcrumbs and permission-filtered links. Add command-palette entries “New product”, “Go to Pricing” and “Search products by SKU/barcode”. Add `N` for new product, `/` to focus search, and a shortcuts help dialog. Include all user-facing routes, including dynamic product routes and masters routes, in `public/manus-routes.json`.

## 10. Responsive quality, docs and Phase 2 handoff

- [ ] **Product Master states and accessibility.** Every screen has loading skeletons, empty states, error states with retry, and responsive behavior; tables scroll with sticky first column and forms stack on mobile. Provide keyboard navigation, aria labels on icon buttons, icon-plus-text status, and visible focus rings. Performance uses server-style pagination, memoized columns, and dynamic imports for CSV and barcode libraries; avoid unnecessary client components. Money uses INR with lakh/crore formatting via existing formatters; quantities use `formatQty` with unit. No `any`, strict TypeScript, and no hardcoded company, branch, division or brand names in components. Verify the product list renders 600+ rows smoothly and works in dark mode, compact density and mobile layouts.
- [ ] **Product Master documentation and completion criteria.** Add `docs/PRODUCT-MODEL.md` with a text entity diagram, unit-conversion rules, pricing rules, variant-generation rules and instructions for adding a new division’s attributes. Update `docs/ARCHITECTURE.md`, `docs/CONTENT-TO-CONFIRM.md` (GST/HSN rates, attribute lists per division, group-vs-company catalog scope, price-list names, SKU pattern, real brand list) and `docs/CHANGELOG.md` if a Phase 1 defect is minimally fixed. Run `npm run check` and `npm run build` with no errors; no console errors; product-list Lighthouse accessibility is 90+. After handoff checklist, stop and wait for the Phase 3 prompt.
