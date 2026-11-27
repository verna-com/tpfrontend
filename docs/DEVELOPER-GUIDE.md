# Developer guide

Add a module through typed models, a port and its mock and HTTP adapters (see `DATA-LAYER.md`), query hooks, a shared feature page and a route. Screens and hooks import data only through `@/services/registry`; ESLint enforces this. New settings belong in `settingsRegistry`, reports in `src/lib/report-definitions.ts`, and mutations must record an audit entry (`useRecordAudit`). Reuse existing formatters, permission gates and UI primitives.
