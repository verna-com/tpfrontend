# Architecture

Phase 1 is a frontend-only Next.js App Router foundation. There is no API, database or real authentication. Demo identity (the role is picked at sign-in), organization scope, density and regional preferences persist in the browser; mock business data stays in memory behind typed services.

## Folders and ownership

- `src/app`: route composition. `(auth)` holds sign-in; `(app)` wraps the dashboard and module screens in the demo-session guard and application shell. `/403` is the branded access-denied route. `/dev/components` is hidden from normal navigation and guarded by `reports:viewGroup`.
- `src/components/ui` owns shadcn-style Radix primitives and the Recharts wrapper. `src/components/layout` owns shell/navigation; `src/components/shared` owns tables, forms, controls, states and permission boundaries.
- `src/features/<module>` owns bounded feature UI. Product Master uses `src/features/products`; master-data screens use a sibling bounded area rather than reaching into seed records.
- `src/types` owns domain interfaces and Zod schemas. `src/mocks` owns Kerala placeholders and `product-master-seed.ts`. `src/services` owns replaceable contracts and in-memory implementations. `src/hooks` owns organization context, locale preferences, TanStack Query calls and unit conversion. UI consumes hooks, never seed records directly.
- `src/store` owns the demo session, company/branch/division selection, density and regional settings persisted to `localStorage`. `src/lib` owns formatters, permissions, navigation, icons and centralized English UI strings. `docs` contains implementation and confirmation guidance.

## Product Master model and data access

Product Master types live in `src/types/product-master.ts` and their Zod schemas in `product-master.schemas.ts`. The typed set includes `Product`, `Variant`, `Category`, `Brand`, `Unit`/`UnitConversion`, `AttributeDefinition`, media/document assets, branch stock settings, `TaxRate`, `HSNCode`, `PriceList`, `PriceEntry` and `ActivityLog`. A product owns catalog identity, organization scope, tax/unit references and conversion groups; a variant owns SKU/barcode, attribute values, unit overrides, branch stock settings and `costPrice`. Schemas are the input boundary even while data is mocked.

The scoped mock service reads `productMasterSeed` for catalog data and the shared Phase 1 organization seed for editable divisions, through contracts intended for future API adapters. Every list/get/mutation receives `companyId`, optional `branchId`/`divisionId`, permitted company/branch IDs, pagination, search, sort and filters; it enforces group/company catalog visibility and available branches before returning rows. Mock methods retain the Phase 1 simulated 200–600 ms delay and configurable error state. TanStack Query hooks include company, branch and division scope in query keys; mutations invalidate the Product Master query prefix so scoped views refresh consistently. A future API replaces only the implementation and must enforce the same scope server-side.

## Product routes, permissions and drafts

The reserved Product Master routes are `/products`, `/products/new`, `/products/[productId]`, `/products/[productId]/edit`, `/products/pricing`, and `/masters/categories`, `/masters/brands`, `/masters/units`, `/masters/attributes`, `/masters/taxes`, `/masters/price-lists` and `/masters/divisions`. Navigation and `public/manus-routes.json` must stay aligned with these paths.

Use granular `products:view`, `products:create`, `products:edit`, `products:delete`, `products:viewCost`, `products:managePricing`, `products:import`, `products:editInventorySettings`, `masters:manage` and `taxes:manage` permissions. Cost, margin, price actions, tax masters and exports are least-privilege; unauthorized cost must be absent from rendered data and serialized exports, not merely masked. Scope is always company/branch/division-aware. These are demo UI checks, never a server security boundary.

Unsubmitted product forms may be saved as local persisted drafts, keyed by demo user and organization context. Drafts are browser-only, clearly labelled, rehydrated behind the client boundary and excluded from mock transactions; master edit sheets remain transient unless explicitly saved. A later API phase must replace product drafts with authenticated server drafts.

## Existing conventions and later phases

The regional editor uses React Hook Form and Zod, then saves locale settings locally. English remains the only active Phase 1 UI language; Malayalam waits for a complete translated catalog. Use CSS-variable design tokens and shared components, include organization IDs in every query key/call, and update routes/docs/TODOs with each module. Do not treat synthetic seeds, client permissions or local drafts as production records.

## Inventory / Phase 3

Inventory uses `src/types/inventory.ts`, `src/services/inventory-services.ts` and `src/hooks/use-inventory.ts`. The posting service is the sole stock mutation boundary; balances are derived from the append-only movement ledger. Inventory stays frontend-only and mock-backed, with scope carried through company, branch, division and location query keys. Product Master conversions are reused for entered quantities.

## Sales and billing / Phase 4

Sales uses `src/types/sales.ts`, `src/services/sales-services.ts`, `src/services/sales-tax.ts` and `src/hooks/use-sales.ts`. Tax totals are pure functions using integer paise internally. Posted invoices are immutable and stock effects must call the Phase 3 posting boundary; e-invoice, e-way and approval workflows are explicit stubs for later phases.

## Purchasing / Phase 5

Purchasing uses `src/types/purchasing.ts`, `src/services/purchasing-services.ts`, `src/services/purchase-engine.ts` and `src/hooks/use-purchasing.ts`. Receipt, landed-cost and three-way-match rules are pure, typed mock logic. Goods receipt stock effects must use the Phase 3 posting boundary; payables, approval and supplier-ledger workflows remain later-phase extensions.
