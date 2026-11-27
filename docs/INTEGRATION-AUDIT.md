# Integration audit

Service interfaces currently use typed mock services with list/get methods and pure engines for tax, stock, ledger, approvals, group consolidation, reports and audit. In production these are SERVER-AUTHORITATIVE: stock posting, ledger posting, taxes/totals, numbering, approvals, credit, scope filtering, automation, reports and audit hash chains. Pure calculators are SHARED previews only; the server wins.

The HTTP boundary is `src/lib/api/client.ts` and `data-provider.ts`. Components use hooks rather than adapters. Mock seeds remain in mock mode; HTTP mode must exclude them from production bundles. Client-only state includes layout, theme, density and draft UI. No token is stored in localStorage or sessionStorage.
