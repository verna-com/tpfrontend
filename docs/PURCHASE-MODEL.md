# Purchasing model

```text
Requisition -> PurchaseOrder -> GoodsReceipt -> StockPostingService.postGoodsReceipt
                                      \-> SupplierBill (3-way match)
GoodsReceipt / SupplierBill -> PurchaseReturn / DebitNote
SupplierBill -> SupplierPaymentLite (Phase 6 allocation extension)
SupplierItem + ReorderRule -> indicative reorder assistant
```

Purchase orders move draft → pending-approval → approved → sent → partially-received → received → closed, or cancelled. GRNs move draft → posted → cancelled; posted GRNs are immutable and cancellation uses a reversal through the inventory posting boundary. Bills are locked after posting and corrections use debit notes.

Landed charges are allocated across receipt lines by value, quantity or weight and added to the received cost per base unit. Purchase units remain visible alongside stock units. Steel receipts preserve theoretical and actual weight and expose percentage variance. Receipt accounting requires accepted + rejected + damaged = received; accepted stock posts to the delivery location, damaged stock to the damaged bay, and rejected stock remains outside inventory.

Three-way matching compares PO quantity/rate, accepted GRN quantity and supplier-bill quantity/rate with configured tolerances. Outcomes are matched, price-variance, qty-variance or unmatched. Reverse-charge and ITC flags are stored on bills; GST portal integrations are not included.

Phase 6 extends supplier bills/payments into the full payables ledger and ageing. Phase 8 connects approval workflows to PO, receipt, discount and variance stubs. All seed data is synthetic.
