# Sales and billing model

```text
CustomerLite -> Quotation (revisions) -> SalesOrder -> DeliveryChallan -> SalesInvoice
                                                       \\-> SalesReturn / CreditNote
SalesInvoice -> PaymentReceiptLite (Phase 6 allocation extension)
SalesInvoice -> StockPostingService.postSale (invoice timing)
```

Quotes move draft → sent → accepted/rejected/expired → converted. Orders move draft → confirmed → partially-delivered → delivered → invoiced, or cancelled. Challans move draft → dispatched → delivered. Posted invoices are locked; corrections use a credit/debit note or a permissioned cancellation with a reversal movement.

Document numbers use a company/document/FY number series. Draft numbers may be previewed, but posted invoices consume the next gapless sequence. Number series and invoice formats remain editable settings.

Tax calculations use integer paise internally. Exclusive prices calculate tax on the discounted taxable value; inclusive prices back-calculate the taxable value. Intra-state supply splits GST into CGST and SGST, while inter-state supply uses IGST. Round-off is a separate rupee amount and amount-in-words uses Indian lakh/crore grouping.

Confirming an order creates reservations; cancellation releases them. Delivery or invoicing converts reservations into SALE movements through the Phase 3 posting service. Tile lines retain entered units and support boxes, pieces, sq.ft and sq.m with an optional breakage allowance. Mixed shade lines show a warning and require a reason to proceed.

Phase 6 extends CustomerLite with the full ledger, receipts and allocation. Phase 8 plugs approval workflows into discount/credit-limit overrides and pending-approval documents. E-invoice and e-way bill fields are stubs only. All seeded records are synthetic demo data.
