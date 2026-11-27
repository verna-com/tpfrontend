# Performance report

Budgets live in `performance-budgets.json`; CI enforces them on every push (`.github/workflows/ci.yml`).

## How to measure

```sh
npm run build
npm run budget        # first-load JS per route, gzip, against the budgets
npm start             # in another terminal
npm run lighthouse    # signed-in Lighthouse audits; HTML and JSON in lighthouse-report/
```

- `npm run budget` reads `.next/diagnostics/route-bundle-stats.json`, which `next build` writes, and gzips each route's first-load chunks the way a browser downloads them. It fails when a route or a single first-load chunk is over budget.
- `npm run lighthouse` signs in through a Playwright Chromium started with a remote debugging port. The Lighthouse CLI (pinned in the budgets file and fetched with `npx`, so it never enters the dependency tree) attaches to that browser without clearing storage, so it audits signed-in pages. Desktop preset, simulated throttling.

## Budgets

| Check                                                            | Budget                 |
| ---------------------------------------------------------------- | ---------------------- |
| First-load JS, any route (gzip)                                  | 310 KB                 |
| `/dashboard`                                                     | 270 KB                 |
| `/login`                                                         | 300 KB                 |
| `/products/new`, `/products/[productId]/edit` (the product form) | 330 KB                 |
| `/dev/components` (hidden developer showcase)                    | 350 KB                 |
| Largest single first-load chunk                                  | 80 KB                  |
| Lighthouse performance / accessibility / best practices          | ≥ 85 / 95 / 90         |
| Largest contentful paint / total blocking time / layout shift    | ≤ 2.5 s / 200 ms / 0.1 |

Lighthouse audits `/login`, `/dashboard`, `/invoices`, `/stock` and `/products`.

To raise a budget, change `performance-budgets.json` and say why in the pull request. First try to lazy-load what the first paint does not need: `next/dynamic` for components, `import()` for libraries.

## Baseline (Phase C, 28 Oct 2026, mock data mode)

First-load JS, gzip:

| Route                 | Before Phase C | After  |
| --------------------- | -------------- | ------ |
| `/dashboard`          | 448 KB         | 259 KB |
| `/invoices`           | 357 KB         | 298 KB |
| `/products`           | 362 KB         | 302 KB |
| `/masters/categories` | 375 KB         | 301 KB |
| `/login`              | 311 KB         | 290 KB |
| Smallest route        | 295 KB         | 243 KB |

What moved out of the first load:

- **Recharts** (109 KB): loads with the management dashboard's chart only.
- **Mock data and services** (about 60 KB): the registry loads the mock adapter on first use, and builds in `http` mode never download it.
- **zod** (about 44 KB): left the app shell. Environment variables are checked by hand. The locale settings dialog and the master-data editor load on first open. An unused zod schema in `types/settings.ts` was deleted.
- **cmdk**: loads when the command palette opens.
- **@dnd-kit**: loads with the category tree.
- **Product import dialog** and **variant generator**: load on first use.
- Role homes load one per role, so a warehouse user never downloads the management dashboard.

Lighthouse, signed in, desktop:

| Route        | Performance | Accessibility | Best practices | LCP   | TBT   | CLS   |
| ------------ | ----------- | ------------- | -------------- | ----- | ----- | ----- |
| `/login`     | 100         | 100           | 100            | 0.2 s | 10 ms | 0     |
| `/dashboard` | 100         | 100           | 100            | 0.5 s | 30 ms | 0.002 |
| `/invoices`  | 100         | 100           | 100            | 0.4 s | 20 ms | 0.045 |
| `/stock`     | 100         | 100           | 100            | 0.4 s | 20 ms | 0     |
| `/products`  | 99          | 100           | 100            | 0.4 s | 60 ms | 0.083 |

Fixed along the way, because the first Lighthouse run flagged them:

- **`/stock` scored 72, with 962 ms of blocking time.** The mock stock service rebuilt every balance by scanning the whole ledger once per variant and location. It now makes one pass over the ledger (`ledgerTotals` in `inventory-services.ts`), with a unit test proving the same result.
- **Status pills failed colour contrast** (3.9:1 and 4.2:1). The light-theme `--warning` and `--destructive` tokens are darker: `#8f5c00` and `#b3332f` now reach 5:1 or better on their soft backgrounds and on white.
- **CSP violation on every page that uses zod.** Zod probes for `eval` with `Function("")`, which the CSP blocks. `src/lib/zod-config.ts` switches zod to its jitless mode, and each schema module imports it.

## Large lists

- List pages fetch one page at a time (`useServerTable`): the page, page size, debounced search and sort go to the data layer, not a fixed 500 rows. The previous page stays on screen while the next one loads.
- `DataTable` virtualizes any page over 60 rows (`@tanstack/react-virtual`), so a 250-row page or the 5,000-balance stock overview renders only the rows in view.

## Not covered yet

- No React Profiler or real-user (field) data: everything here is lab data against the mock data layer.
- Mobile Lighthouse (4× CPU throttling) is not in CI; the budgets use the desktop preset.
- Turning presentational shells into Server Components (FRONTEND-PLAN Phase C item 5) is still open.
