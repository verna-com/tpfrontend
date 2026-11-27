# Reports and dashboards model

Report definitions are registered centrally and executed by `runReport`. The service returns rows, totals, chart-ready series, applied filters, scope summary, freshness and warnings. Screens must not calculate business values themselves. Reports are operational management information only; they are not statutory accounts, GST returns, or audited financial statements.

Future reports should add a definition and dataset selector, reuse existing tax/costing/ageing engines, and include permission and reconciliation notes. Scope and permission filtering belongs in the service layer before data reaches the client. Phase 11 can add richer CRM analytics and Phase 12 can add production integrations.
