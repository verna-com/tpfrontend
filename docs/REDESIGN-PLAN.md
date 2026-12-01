# Role-based redesign plan

Status: approved 28 Oct 2026 (role table §5 as proposed; grouped sidebar with a collapsible icon rail). R1–R3 done. Covers the whole frontend, from sign-in to every module, using the `hhys-erp-theme` skill (the "Vertix" look adapted for ERP) and the six reference screens. Progress is tracked in §9.

## 1. What the analysis found

### Roles see far more than their job

The role matrix below was measured from `src/lib/permissions.ts` and `src/lib/navigation.ts`.

| Role             | Menu items today | Problems                                                                 |
| ---------------- | ---------------- | ------------------------------------------------------------------------ |
| Owner / Admin    | 59 in 10 groups  | One long scrolling sidebar                                               |
| Company Manager  | 58               | Almost identical to Owner, including Group and Admin                     |
| Branch Manager   | 53               | Gets Masters, Users & Roles, supplier price lists and all of Procurement |
| Sales Executive  | 25               | Sees Cheques, Finance books and Stock ledger                             |
| Billing Clerk    | 12               | Reasonable                                                               |
| Warehouse Staff  | 17               | Sees Payables and a financial dashboard (sales, receivables, payables)   |
| Purchase Officer | 25               | Sees Sales overview, Counter billing, Receivables                        |
| Accountant       | 26               | Reasonable, plus Stock reports                                           |
| Viewer           | 4                | Reasonable                                                               |

### Hidden pages are still reachable

Only Product Master pages and the placeholder route check permissions. Accounts, workflow, group, reports and settings pages check nothing, and sales, inventory and purchasing check only some actions. A Viewer can open `/receivables` by typing the URL. Hiding menu items is not access control: every route needs a central guard.

### One dashboard for everyone

Every role lands on the same Owner dashboard: today's sales, receivables, payables, stock value. Warehouse staff need pending receipts, transfers and counts. Sales executives need their pipeline and follow-ups.

### Structure and layout

- 94 pages exist, but only 59 have menu entries. About 35 pages (receivables tabs, report tools, group views, approval tools, settings areas) can only be reached by URL or from inside other pages.
- Duplicates: "Inter-company" appears twice; "Goods Received" and "Goods receipt" are separate pages; "Payments and Ledger" overlaps with Receipts.
- Tables show raw IDs (`customer-1`), statuses as plain text without badges, and long scrolling pages instead of fitted, paginated tables. Page actions sit under the title instead of on the right.
- Bug: the sign-in toast shows the typed email (`arun@hhys.in`) for every role instead of the user's own.

### Already in good shape

The tokens, cards, orange accent, pill buttons and gradient hero card already follow the theme. The data layer (ports, registry, paise), permission catalogue and test suite from Phases A–B carry over unchanged. This is a restructure and restyle, not a rewrite.

## 2. Principles

Taken from the theme skill and from established role-based ERP design: Microsoft Business Central [Role Centers](https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/developer/devenv-designing-role-centers) and SAP Fiori [spaces and pages](https://www.sap.com/design-system/fiori-design-web/v1-139/foundations/integration-and-services/sap-fiori-launchpad/sap-fiori-launchpad-spaces).

1. **Each role gets a home built for its day's work**: KPIs, task queues and quick actions for that job, not a shared dashboard.
2. **Show only what the role uses.** Navigation, home widgets, page actions and money columns all follow permissions, and every route is guarded.
3. **Sections are work areas, pages are tasks.** One grouped sidebar holds the sections and their pages; the active section opens itself and the current page is marked. Related pages become tabs on one page (Leads · Pipeline · Follow-ups) instead of separate menu items.
4. **Fit the screen.** Pages are designed for a 1440×900 laptop without page scroll where possible. Tables paginate inside their card with sticky headers; long forms open in drawers or steppers.
5. **One visual system.** Tokens from the skill, shadcn primitives, lucide icons, light and dark modes, WCAG AA.

## 3. Shell (every signed-in page)

```
┌───────────────────────────────────────────────────────────────────────────────┐
│ (●) HHYS Inframart │ Home  Sales  Inventory  Procurement  Finance  Reports  … │ 🔍 🔔 ✓3 │ [Company ▾][Branch ▾] (AM) Arun ▾ │
├────┬──────────────────────────────────────────────────────────────────────────┤
│ ☀ │  Page title                                              [ secondary ] [ + Primary ] │
│ ☾ │  One-line subtitle                                                        │
│    │  ┌ stat ┐ ┌ stat ┐ ┌ stat ┐ ┌ stat ┐                                    │
│ ▣ │  ┌──────────── main card (table / grid) ────────────┐ ┌─ side panel ─┐ │
│ ▣ │  │ tabs · search · filters · export   (paginated)   │ │ live feed /   │ │
│ ▣ │  └───────────────────────────────────────────────────┘ └ quick action ┘ │
│ ⟲ │                                                                          │
│ ⇥ │                                                                          │
└────┴──────────────────────────────────────────────────────────────────────────┘
```

- **Top pill bar**: logo pill; a section / page location crumb; search (command palette), notifications, approvals inbox with count; company, branch and division as compact pill dropdowns (hidden when the user has only one choice); user pill with avatar, name, role and email.
- **Sidebar**: one grouped card with the sections the role can open; each section expands to show its pages, the active section opens itself and the current page is a filled pill. A collapse toggle narrows it to an icon rail with tooltips; clicking a section icon there expands it again. Theme controls and the collapse toggle sit at the bottom. Expansion and rail width are remembered per user.
- **Responsive**: below 768px the sidebar becomes a drawer with the same grouped tree; the location crumb in the top bar keeps orientation.
- **The app frame is the height of the screen.** The page scrolls only when its content truly does not fit; tables and feeds scroll inside their cards.

## 4. Sections and pages

Pages marked † merge pages that exist today into tabs. Every page keeps its current route, so links still work.

| Section         | Pages (left rail)                                                                                                                                                                                                  |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Home**        | Role home (see §6)                                                                                                                                                                                                 |
| **Sales**       | Overview · Customers · CRM† (Leads · Pipeline · Follow-ups) · Quotations · Orders† (Orders · Challans) · Invoices† (Invoices · Credit notes · Debit notes) · Counter billing                                       |
| **Inventory**   | Stock overview · Products† (Products · Pricing) · Movements† (Ledger · Transfers · Adjustments) · Batches & serials† · Stock counts · Alerts & reorder                                                             |
| **Procurement** | Overview · Suppliers† (Suppliers · Price lists) · Requisitions · Purchase orders · Goods receipt† (merges Goods Received and Goods receipt) · Supplier bills · Returns · Reorder assistant                         |
| **Finance**     | Overview · Receivables† (Open items · Ageing · Credit · Collections · Statements) · Receipts† (Receipts · Advances · Cheques · Settlements) · Payables† (Bills due · Supplier payments) · Books                    |
| **Reports**     | Catalogue · KPIs · Builder · Saved & scheduled† · Data quality · Reconciliation                                                                                                                                    |
| **Group**       | Overview · Companies & branches · Inter-company† (Transactions · Relationships · Settlements) · Consolidated† (Stock · Receivables · Payables · Performance) · Shared masters                                      |
| **Admin**       | Masters† (Categories · Brands · Units · Attributes · Tax & HSN · Price lists · Divisions) · Users & roles · Approval rules† (Policies · Delegation · Insights) · Automation† (Rules · Runs) · Audit log · Settings |

Global, outside the sections: the approvals inbox (top bar), Notifications, Profile and Help (user menu).

## 5. What each role sees (proposed: needs HHYS sign-off)

✔ full · ◐ read-only or limited · — hidden

| Section     | Owner | Co. Manager                                       | Br. Manager                           | Sales Exec                       | Billing Clerk                          | Warehouse            | Purchase Off.      | Accountant                     | Viewer           |
| ----------- | ----- | ------------------------------------------------- | ------------------------------------- | -------------------------------- | -------------------------------------- | -------------------- | ------------------ | ------------------------------ | ---------------- |
| Sales       | ✔     | ✔                                                 | ✔ own branch                          | ◐ CRM, quotes, orders, customers | ◐ counter billing, invoices, customers | —                    | —                  | ◐ invoices, credit/debit notes | —                |
| Inventory   | ✔     | ✔                                                 | ✔ own branch                          | ◐ stock lookup, no cost          | ◐ stock lookup, no cost                | ✔ no cost/value      | ◐ stock, alerts    | ◐ valuation                    | ◐ products       |
| Procurement | ✔     | ✔                                                 | ◐ requisitions, PO approval, receipts | —                                | —                                      | ◐ goods receipt only | ✔                  | ◐ POs, supplier bills          | —                |
| Finance     | ✔     | ✔                                                 | ◐ receivables, receipts (branch)      | ◐ own customers' dues            | ◐ receipts, cheques                    | —                    | ◐ payables view    | ✔                              | —                |
| Reports     | ✔     | ✔                                                 | ◐ branch                              | ◐ own sales                      | —                                      | ◐ stock reports      | ◐ purchase reports | ✔                              | ◐ shared reports |
| Group       | ✔     | — (single company)                                | —                                     | —                                | —                                      | —                    | —                  | ◐ consolidated finance         | —                |
| Admin       | ✔     | ◐ users, approval rules, settings for own company | —                                     | —                                | —                                      | —                    | —                  | ◐ Tax & HSN, audit log         | —                |

Permissions in `src/lib/permissions.ts` will be trimmed to match this table, so menus, guards and page actions agree.

## 6. Role homes

Each home fits one screen and uses a pattern from the reference images.

| Role             | Hero (one orange card)        | Other blocks                                                                                                                            |
| ---------------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Owner            | Today's sales, group-wide     | Company cards (like the "Wallets" tiles), income vs expense chart, approvals waiting, recent activity table                             |
| Company Manager  | Today's sales, company        | Branch comparison, receivable ageing, stock alerts, approvals waiting                                                                   |
| Branch Manager   | Today's branch sales          | Approvals waiting, stock alerts, staff targets (progress rings), recent invoices                                                        |
| Sales Executive  | My sales this month vs target | Target rings (the Savings & Goals pattern), follow-ups due today, pipeline by stage, a "quick quote" panel (the Quick transfer pattern) |
| Billing Clerk    | Today's billed amount         | A "quick invoice" panel, today's invoices, receipts to record, cheques due                                                              |
| Warehouse Staff  | Receipts to process today     | Task cards (pending receipts, transfers in transit, counts due, low stock), live feed of stock movements. No money anywhere.            |
| Purchase Officer | Open PO value                 | POs awaiting approval, reorder suggestions, deliveries due, supplier dues                                                               |
| Accountant       | Receivables due this week     | Payables due, ageing bars, cheques to deposit, bank account cards (the Manage card pattern), reconciliation status                      |
| Viewer           | Today's sales (read-only)     | KPI cards and a shared report list                                                                                                      |

## 7. Page templates

Every screen is built from a small set of templates, so layout, alignment, spacing and pagination are the same everywhere.

| Template      | Reference       | Used for                                                                                                                                                                                                  |
| ------------- | --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Role home** | Overview        | §6                                                                                                                                                                                                        |
| **Register**  | Activity        | Invoices, orders, quotations, POs, receipts, stock movements, audit log. Four stat cards, then a pill tab filter with counts, search, export and a paginated table, with an optional live-feed side panel |
| **Directory** | Contacts        | Customers, suppliers, users. Pill filters, a card grid with pagination (cards per page sized to fit the screen), and a quick-action panel                                                                 |
| **Targets**   | Savings & Goals | Sales targets, collection targets, budget limits                                                                                                                                                          |
| **Controls**  | Manage          | Settings, approval rules, permissions, credit limits. Control rows with switches, and sliders for limits                                                                                                  |
| **Detail**    | (new)           | Customer, product, invoice, supplier. Header card with key figures and actions, then tabs (Overview · Documents · Ledger · Activity)                                                                      |
| **Form**      | (new)           | A drawer for short forms; a stepper page for long ones (product, invoice) with a sticky action bar                                                                                                        |

Table rules: names instead of IDs; status always as a dot or icon plus the word; money right-aligned in tabular figures; 10 / 25 / 50 rows per page, with the default chosen to fit the screen; a sticky header; a compact density option.

## 8. Sign-in

Keep today's split layout and copy, which matches the theme. Changes:

- Show role cards (icon, role name, what you can do) instead of the dropdown in demo mode.
- After sign-in, go to that role's home.
- Fix the toast email bug.
- Remember the last role used in demo mode.

## 9. Delivery in phases

| Phase                              | Scope                                                                                                                                                                                         | Exit check                                                                                         |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| **R1 Shell and access** (1–1.5 wk) | Theme tokens aligned with the skill; new top bar, rail and scope pills; a section/page navigation model; one central route guard; trimmed role permissions; role-based landing; sign-in fixes | Each role sees only its sections; typing a forbidden URL shows Access denied (e2e for all 9 roles) |
| **R2 Templates** (1 wk)            | Register, Directory, Targets, Controls, Detail and Form templates; fit-to-screen layout; paginated table and card grid; status badges                                                         | Template stories, component tests, axe clean                                                       |
| **R3 Role homes** (1 wk)           | The nine homes in §6                                                                                                                                                                          | Visual baseline per role at 1440×900 with no page scroll                                           |
| **R4 Modules** (2–3 wk)            | Sales → Inventory → Procurement → Finance → Reports → Group → Admin moved onto templates, with tab merges, names instead of IDs (the ports return display names) and duplicates removed       | Every page reached from the rail; e2e smoke per section in both data modes                         |
| **R5 Polish** (0.5–1 wk)           | Dark mode pass, tablet and mobile layouts, keyboard and screen-reader pass, motion, empty and error states                                                                                    | Lighthouse accessibility ≥ 95 on core routes                                                       |

This absorbs the earlier Phase C work: fixed-height layout, pagination and splitting the oversized feature files.

## 10. Decisions needed

1. **Role matrix (§5).** It is a business decision; the table is a proposal.
2. **Sidebar: icons only or labelled.** Resolved: a labelled grouped sidebar, collapsible to an icon rail with tooltips. ERP users with 6–8 pages per section usually prefer labels.
3. **Brand colour.** The orange `#F95B15` from the skill stays until HHYS supplies its logo colours.
4. **Group section.** Only the Owner and Accountant see it, because they are the only demo users with more than one company.
