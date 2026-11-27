# Inventory model

Inventory is ledger-first. A `StockMovement` is append-only and the only mutation path is `stockPostingService.post`; `StockBalance` is derived by aggregating posted movements by variant, batch and location. Corrections create a `REVERSAL` movement rather than deleting history.

```text
Product -> Variant -> Batch / Serial
Location -> StockMovement (from/to) -> StockBalance (derived)
StockMovement -> Transfer / Adjustment / Count reference
Variant + Location -> ReorderRule -> Alert
Company -> CostingSettings (weighted-average now; FIFO extension point)
```

Entered quantities are converted to the variant/product base unit using the Phase 2 conversion group, while `enteredQuantity` and `enteredUnit` remain on the ledger for auditability. Outbound movements are blocked when they would make available stock negative unless the company setting explicitly allows it. Batch-tracked products require a batch; serial-tracked products require one serial per entered item.

Receipts update weighted-average cost, transfers carry the current cost, and adjustments use the current cost. Reservations are represented as a separate read-only input to availability and are intentionally a Phase 4 integration point. Locations include main stores, damaged bays and virtual in-transit locations per branch.

Transfers post `TRANSFER_OUT` at dispatch and `TRANSFER_IN` at receipt. Short and damaged quantities remain explicit on transfer lines; damaged quantities are routed to a damaged bay and shortages are flagged for reconciliation. Inter-company tax/pricing treatment remains a later phase. Adjustments and counts use the same posting service and expose an approval badge stub; actual approvals are Phase 8.

Phase 4 sales calls `postSale`/`postSaleReturn` adapters over the same movement contract. Phase 5 purchasing calls `postGoodsReceipt`/`postPurchaseReturn`; neither phase edits balances directly.

All inventory records in the mock seed are synthetic demo data. They are not opening balances, tax records, warranties or live stock.
