# Approval hooks

| Area       | Hook                                | Document/action                                      | Default policy           |
| ---------- | ----------------------------------- | ---------------------------------------------------- | ------------------------ |
| Sales      | invoice discount and cancellation   | INVOICE_DISCOUNT / INVOICE_CANCEL                    | threshold policy         |
| Sales      | quotation and returns               | QUOTATION_DISCOUNT / SALES_RETURN                    | threshold policy         |
| Inventory  | adjustments, counts, transfers      | STOCK_ADJUSTMENT / STOCK_COUNT_POST / STOCK_TRANSFER | quantity/value threshold |
| Purchasing | requisitions, orders, cancellations | PURCHASE_REQUISITION / PURCHASE_ORDER / PO_CANCEL    | value threshold          |
| Accounts   | receipts, write-offs, refunds       | RECEIPT_CANCEL / WRITE_OFF / REFUND                  | finance threshold        |
| Suppliers  | bank changes and payments           | SUPPLIER_BANK_CHANGE / SUPPLIER_PAYMENT              | two-step finance policy  |
| Admin      | role and permission changes         | USER_ROLE_CHANGE                                     | owner approval           |

The Phase 8 service layer exposes the common gate, snapshot, decision, delegation, automation, and notification contracts. Mutating services should call `checkApproval` before changes and verify a matching, unused approved request server-side.
