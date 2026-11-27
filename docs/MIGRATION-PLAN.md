# Migration plan

Inventory legacy registers, Excel, billing/accounting exports and enquiry lists. Clean duplicate parties by phone/GSTIN, normalise units, tile sizes, shades, Kerala addresses and PIN codes, validate GSTIN/HSN, then load organisation, users, masters, prices, opening stock/batches, open balances, open orders and CRM. Every import is dry-run, staged, resumable, idempotent, audited and reversible through reversal entries. Reconcile legacy totals before sign-off.
