# Testing

| Command                  | What it runs                                                                          |
| ------------------------ | ------------------------------------------------------------------------------------- |
| `npm test`               | Vitest unit and component tests (`src/**/*.test.ts(x)`, happy-dom)                    |
| `npm run test:watch`     | Vitest in watch mode                                                                  |
| `npm run check`          | typecheck → lint → format check → OpenAPI freshness → unit tests (CI runs this first) |
| `npm run test:e2e`       | Playwright smoke suite on desktop and mobile Chromium, with axe accessibility gate    |
| `npm run test:e2e:msw`   | The same suite in `msw` data mode, through the HTTP adapter and MSW (port 3001)       |
| `npm run test:stabilize` | `check` followed by `test:e2e`                                                        |
| `npm run budget`         | First-load JS per route against `performance-budgets.json` (after `npm run build`)    |
| `npm run lighthouse`     | Signed-in Lighthouse audits against the budgets (needs `npm start` running)           |

## Unit and component tests

Tests sit next to the code they cover (`sales-tax.ts` → `sales-tax.test.ts`) and must import the real module. Do not re-implement the logic inside the test. The engines (`sales-tax`, `purchase-engine`, `accounts-engine`, `workflow-engine`, `group-engine`), inventory posting, audit chain, reporting totals, permissions, CSV export and the API client are covered.

Component tests use Testing Library. Wrap components that use Radix tooltips in `TooltipProvider` (see `data-table.test.tsx`). Set demo identity with `useAppStore.setState(...)` (see `can.test.tsx`).

### Contract test

`src/services/adapters/contract.test.ts` runs every port through the HTTP adapter against the MSW handlers (in Node, with `msw/node`) and checks that the result equals the in-memory adapter's. It covers every collection in `src/services/api/resources.ts` automatically, plus actions, query encoding, writes, error mapping and session-derived permissions. Simulated latency is switched off with `setMockLatency(false)`.

## End-to-end tests

`tests/e2e/stabilization.spec.ts` covers sign-in, the command palette, the mobile drawer, cost-data hiding for viewers, high-use routes and a dashboard visual baseline. Every page check also runs axe and fails on serious or critical violations. Run it in both data modes; `product rows load through the active data layer` checks that msw mode really served `/api/v1` responses. Next.js allows one dev server per project folder, so run the two modes one after the other.

`tests/e2e/roles.spec.ts` checks each role's sections and, in `links inside pages`, signs in as every role but Owner / Admin, opens the first tab of every page that role can reach, and fails on any link in the page body that the route guard would refuse. Menus filter themselves; this catches hand-written links (buttons, cards, widgets) that point a role at Access denied. It runs once, on desktop with mock data, and takes about three minutes.

The dashboard visual test waits for the figures, the lazily loaded chart and the sign-in toast to finish before taking its screenshot, because a half-loaded page can also look stable. `list pages page and search through the active data layer` checks server-side paging and search in both modes.

Visual baselines are stored per platform (`dashboard-<project>-<platform>.png`) because font rendering differs between operating systems. Only Windows baselines exist today, so the visual test is skipped on Linux CI until Linux baselines are committed. Generate them with Docker running:

```sh
docker run --rm -v "$PWD":/work -w /work mcr.microsoft.com/playwright:v1.64.1-noble \
  sh -c "npm ci && npx playwright test -g 'visual baseline' --update-snapshots"
```
