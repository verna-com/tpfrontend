# Content to confirm with HHYS

The app uses explicit placeholders where business-source information is not yet confirmed. Replace seed values only after the client confirms them.

- **Group and legal companies:** Confirm the legal group name, actual registered company names, legal names, company count and ownership hierarchy. Current “HHYS Retail Group”, “Niche Interiors”, and “HHYS Materials Trading” company/legal names are illustrative placeholders only.
- **Company → branch mapping:** Confirm which legal entity operates Kayamkulam (Alappuzha), Kollam (NH 47, Pallimukku), and Kochi (“Niche Interiors” by HHYS). Current seed distributes the first two under a retail placeholder and Kochi under an interiors placeholder; the third placeholder entity is included for group-scope testing.
- **GST details:** Confirm each company's GST registration number, registered and branch addresses, invoice prefix, legal invoice identity, and applicable state/branch registrations. All seeded GSTINs are synthetic test values and must never be used on actual documents.
- **Exact division catalog:** Confirm names, spelling, editability, ownership model and branch availability for the current 11 placeholders: Kohler Exclusive Showroom; SS Steel Division; Hardware; Steel & Cement; Roofing Structural; Paints & Coatings; Sanitary; Electrical & Lighting; Tiles; Door Lock; Modular Kitchen. Seed branch mappings are realistic mock assignments, not verified client data.
- **Brands:** Confirm brand names, exclusive dealership details (including Kohler), future product-brand relationships and any brand assets.
- **Brand assets:** Supply the official logo/wordmark, favicon and exact brand accent colors. The near-black/near-white primary follows the provided UI reference; orange `#F95B15` is a provisional accent. Replace the accent and temporary monogram through CSS variables/assets after approval.
- **Locale/business policy:** Confirm desired date display, rounding/decimal rules, GST/HSN conventions, FY-specific reporting and language needs. Defaults are India, GST, HSN, INR, DD/MM/YYYY, 1 April FY and English. Country, currency, tax labels, date format and FY start are editable from the user menu. English is the supported Phase 1 UI language; add Malayalam only after translated strings are prepared in the central catalog.
- **Demo content:** Confirm whether the seeded Kerala staff names, test phone numbers and demonstration amounts should be retained or replaced before later phases.

## Product Master confirmations still required

- **Company, branch and division mapping:** Confirm the legal group/company hierarchy, which company operates each branch, each division’s owning company and branch availability, and whether a division catalog is shared at group scope or owned by one company.
- **Official brands and authorization:** Supply the official brand list, confirm the Kohler-only authorization claim and its permitted divisions/branches, and provide authoritative model identifiers. Seed brand names and model labels are placeholders.
- **Categories and attributes:** Approve the three-level category tree and the attribute list for every division, including options, units, which attributes are variant axes, and spelling/editability rules.
- **GST and HSN:** Accountant confirmation is required for every GST rate, cess rule, HSN/SAC code, tax-inclusive calculation rule and company/branch applicability. Synthetic seeded rates and `DEMO-HSN-*` codes are not valid tax configuration.
- **Price lists:** Confirm price-list names, default list, tax-inclusive versus tax-exclusive treatment, effective-date/versioning rules, rounding and who may approve or change prices.
- **Catalog scope:** Confirm group-vs-company catalog ownership, branch availability, and whether a shared product can have company-specific variants, costs or prices.
- **SKU and barcode pattern:** Confirm the official SKU pattern, sequence/uniqueness scope, barcode source and whether model identifiers are embedded.
- **Conversions and warranties:** Confirm each SKU’s box/piece/sq.ft/sq.m, tonne/piece weight, bag/kg and pack/L ratios, rounding, sale/purchase/stock units, and official warranty terms by brand/model.
- **Brand assets and real media:** Provide the official brand/logo colour, logo/wordmark and favicon, plus approved product images, documents and accessibility alt text. The orange accent and empty seed media remain provisional.
- **Inventory rules:** Confirm weighted-average versus FIFO costing, negative-stock policy, location structure per branch, adjustment approval thresholds, tile shade-mixing rules, serial-tracked and expiry-controlled products, count frequency and inter-company transfer tax treatment before live use.
- **Sales and billing rules:** Confirm GST registrations and invoice series per company, e-invoice/e-way applicability, invoice stock-issue timing, discount and credit-limit thresholds, tile breakage and partial-box policy, invoice/receipt formats, bank details, terms templates and customer price-list assignments. Kerala/INR assumptions are provisional.
- **Purchasing rules:** Confirm supplier master and brand-principal relationships, PO approval thresholds, receipt tolerances, landed-cost allocation practice, direct-purchase policy, ITC/reverse-charge handling, steel weight variance, tile shade capture, supplier terms and purchase document formats. Kerala/INR/GST assumptions remain provisional.

**Demo boundary:** All Product Master demo records—including companies, brands, model names, SKUs, barcodes, prices, costs, GST rates, HSN codes, units, warranties and media placeholders—are synthetic. They must not be used for live quotations, invoices, purchases, stock movements or any other live transaction.
