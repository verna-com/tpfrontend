# Backend rules

The backend must own stock movement atomicity, reservations, negative-stock policy, costing, tax rounding, invoice numbering, ledger append-only writes, allocation, ageing, credit, approvals, automation limits, inter-company mirrors/elimination, report scope and audit chains. A post operation is atomic across document status, numbering, stock, ledger, audit and notifications. Client calculations are previews only. All rules from Phase 2–11 require server-side permission and scope validation.
