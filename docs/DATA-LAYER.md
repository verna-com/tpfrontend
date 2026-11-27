# Data layer

Screens never know where data comes from. They call hooks in `src/hooks`; the hooks call **ports**, typed interfaces in `src/services/ports.ts`; and one **registry** (`src/services/registry.ts`) picks the implementation for the current data mode.

```
screens ─▶ hooks ─▶ services (registry) ─┬─ mock adapter ─▶ in-memory services        (mock)
                                          └─ HTTP adapter ─▶ /api/v1 ─┬─ MSW worker ─▶ mock adapter   (msw)
                                                                      └─ real backend                 (http)
```

## Data modes

Set `NEXT_PUBLIC_DATA_MODE` at build time (it is inlined into the bundle).

| Mode           | What answers requests                                                                            | Use                                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| `mock` default | In-memory services, called directly                                                              | Demos, fastest local work                                                                   |
| `msw`          | The HTTP adapter sends real `fetch` requests; the MSW service worker answers them in the browser | Checks the exact requests a backend will receive. Needs localhost or HTTPS (service worker) |
| `http`         | A real backend at `NEXT_PUBLIC_API_BASE_URL`                                                     | Not available yet                                                                           |

Demo sign-in, where you pick a role, is available in `mock` and `msw`, and hidden in `http`. There is no switching roles after sign-in: sign out and pick another role.

In `mock` mode the registry hands out a stand-in that loads the mock adapter, with every seed and engine, on the first call. It starts loading in the background as the app starts. Every port method returns a promise, so callers can't tell the difference. The seeds stay out of every page's first download, and an `http` build never downloads them.

## Paging, search and sort

List pages use `useServerTable` (`src/components/shared/module-screen.tsx`). It sends `page`, `pageSize`, a debounced `search` and `sort` to the port. The table only shows what comes back. The mock services apply them in `pageOf` (`src/services/mock-list.ts`): search across all fields, sort by a field or nested path (`totals.grandTotal`), natural order for document numbers. A real backend must accept the same parameters (see `api-contract/openapi.yaml`). `useListQuery` keeps the previous page on screen while the next one loads, but only within the same list, user and scope.

## Rules

- **Screens and hooks import data only through `@/services/registry`.** ESLint (`@typescript-eslint/no-restricted-imports` in `eslint.config.mjs`) blocks value imports from `@/mocks/*` and concrete `@/services/*` modules in `src/app`, `src/components`, `src/features` and `src/hooks`. Type-only imports are allowed.
- **Clients never send their own permissions.** Ports take the selected scope (`companyId`, `branchId`, `divisionId`), sent as `X-Scope-*` headers. The server derives the permitted companies and branches from the session. In mock and msw modes, `src/services/demo-session.ts` does this from the signed-in demo user, using the same rules as the company and branch switchers.
- **Query keys include the user** (`useQueryScope` in `src/hooks/use-query-scope.ts`), so one demo user's cached results are never shown to another.

## One table, three consumers

`src/services/api/resources.ts` lists every `/v1` endpoint the UI uses: collections with their operations, plus actions such as settings, report runs and bulk price changes. Three things are built from it:

1. `src/services/adapters/http.ts`: the HTTP adapter.
2. `src/mocks/handlers.ts`: the MSW handlers, which answer by calling the mock adapter. Mock service errors are mapped to RFC 9457 problems (`not found` → 404, scope violations → 403, others → 422), so the UI sees the same error message in every mode.
3. `scripts/generate-openapi.ts`: `api-contract/openapi.yaml`, with schemas generated from the TypeScript types in `src/types`.

## Adding an endpoint

1. Add the method to the port in `ports.ts` and implement it in `adapters/mock.ts`.
2. Add the path to `resources.ts` (a collection operation, or an entry in `actions`).
3. Implement it in `adapters/http.ts`. For an action, also add it to `actionHandlers` in `mocks/handlers.ts`; typecheck fails until you do.
4. Run `npm run openapi` and commit the regenerated `api-contract/openapi.yaml`. CI fails if it is stale (`npm run openapi:check`).
5. `src/services/adapters/contract.test.ts` checks every collection automatically. Add a case for a new action.

## Money

Every amount is an integer number of **paise** (`Paise` in `src/types/money.ts`; ₹1 = 100 paise). That covers stored data, port and API payloads, engine inputs and outputs, and approval thresholds. The generated contract declares `Paise` as an integer.

- Display: `formatINR(paise)` in `src/lib/formatters.ts`. It currently shows whole rupees, as before the change.
- Input: `MoneyInput` takes and emits paise and shows rupees. Plain number fields convert with `toPaise`/`toRupees` from `src/lib/money.ts`.
- Arithmetic: `multiplyPaise(amount, quantity)` and `percentOf(amount, percent)` round to whole paise. Landed-cost allocation hands out leftover paise by largest remainder, so shares always add up to the total.
- CSV: mark money columns with `meta: { money: true }` (or `moneyKeys` on `ResourceTable`) so exports contain rupees. `meta: { exportable: false }` keeps a column the user cannot see out of the file.
- Two fields depend on another field: `SalesLine.discountValue` and `BulkPriceAdjustmentRequest.amount` are percents or paise depending on their type field.

## Not behind ports yet

- Organization structure (companies, branches, divisions) and the demo user list are still read from seed data in every mode, in `src/hooks/use-org-context.ts`. They should come from a `/v1/me` bootstrap before `http` mode can work.
- The report catalogue (`src/lib/report-definitions.ts`) is frontend configuration. Running a report goes through the port.
