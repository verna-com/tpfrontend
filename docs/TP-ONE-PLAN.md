# TP One — Redesign & Implementation Record

> Source specs: [TP_One_Core_Masters_Documentation.pdf](./TP-ONE/TP_One_Core_Masters_Documentation.pdf) and [TP_One_Main_Modules_Documentation_Updated.pdf](./TP-ONE/TP_One_Main_Modules_Documentation_Updated.pdf) (drafts dated 27 Nov 2026, "TP Group (Building Materials) — Prototype v1.0").

## Decisions (locked)

- **Brand:** TP Group; product name **TP One**. This repo (`tpgroup`) is the only codebase; the HHYS repo (`../hhys`, tag `pre-tpgroup`) is a frozen reference and is deleted after UAT sign-off.
- **Scope:** exactly the PDFs. Modules kept: Dashboard, Master Data, Inventory (simplified), Purchase, Sales/Billing (POS), Payment, Reports. Cut: Quotation, Delivery/Challan, HRMS (never built), CRM, workflow/approvals, automation, group/inter-company, audit screens, notifications, deep finance screens, transfers/adjustments/counts/serials.
- **Architecture:** keep the frontend ports/adapters design (`src/services/ports.ts`, adapters, generated `api-contract/openapi.yaml`). Backend implements that contract.
- **Backend:** Node 22 + TypeScript + NestJS + Prisma + PostgreSQL, in `backend/`. JWT auth (username/password + role claims); OTP login deferred.
- **Roles (PDF 1 §3):** Owner, Manager, Salesperson, Cashier, Storekeeper, Accountant — each with branch access and a per-user `maxDiscount%`.
- **Inventory (PDF 2 §4):** UI shows product, In qty, Out qty, purchase threshold, last updated; current stock = In − Out. Internally the append-only movement ledger remains the source of truth; batch/shade tracking kept for tiles; serials dropped.
- **Brand placeholders:** legal names, GSTINs, bank details, logo and brand colours are placeholders until TP Group confirms. HSN/GST mapping (e.g. 6907 for tiles) must be confirmed with the client's accountant.

## Phase summary

| Phase | Scope                                                   | Exit gate                                           |
| ----- | ------------------------------------------------------- | --------------------------------------------------- |
| 0     | Baseline: freeze HHYS, new `tpgroup` repo               | `npm run check` + build green in new repo           |
| 1     | Rebrand to TP Group / TP One                            | zero HHYS strings in `src/`                         |
| 2     | Scope cut to the 7 PDF modules                          | nav shows exactly the 7 modules; removed routes 404 |
| 3     | TP Group seeds, masters, simplified inventory UI        | TP demo data end-to-end in mock mode                |
| 4     | Backend foundation (`backend/`)                         | contract-test parity in `http` mode                 |
| 5     | Frontend ↔ backend wiring, real login                   | full e2e green against PostgreSQL API               |
| 6     | Core flows end-to-end (PDF 2 §9)                        | reconciliation + idempotency tests pass             |
| 7     | Dashboard & reports (PDF 2 §2/§8) with PDF/Excel export | Lighthouse + axe pass; exports reconcile            |
| 8     | Hardening, UAT, deployment, cutover                     | client UAT sign-off; old HHYS removed               |

## Open questions for the client

1. Legal name, GSTINs (KLP/SBY/CLT), bank details, invoice prefixes.
2. HSN + GST rate per category; intra/inter-state handling for walk-ins.
3. "Inventory simplified" vs batch/shade tracking — how much detail does Phase 1 need?
4. Credit terms: defaults per customer type, late-fee policy.
5. Whether OTP-based login is required at go-live.
