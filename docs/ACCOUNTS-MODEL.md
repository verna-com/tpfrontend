# Accounts model

Phase 6 introduces a party sub-ledger for customers and suppliers. `LedgerPostingService` is the only write path and entries are append-only; reversals create a compensating entry. Open items are derived from posted invoices/bills and allocations, so payment status is not manually edited.

Receipts and supplier payments support partial allocation, oldest-first allocation, manual allocation, advances, and cheque/PDC lifecycle. Credit exposure, credit holds, ageing buckets, reconciliation, reminders, statements, and account policy settings are represented in the service layer. Demo records are marked with `dummy: true` and use integer paise.
