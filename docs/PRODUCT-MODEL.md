# Product Master model

> **Data status:** Every record in `src/mocks/product-master-seed.ts` is synthetic demo data. Seed brands, products, SKUs, barcodes, prices, units, warranties, GST rates and HSN codes are not valid business, tax or statutory data and must not be used for live transactions.

## Entity view

```text
Company group
├── Company (legal owner when catalogScope = company)
│   └── Branches ── availableBranchIds
└── Group catalog (catalogScope = group; ownerCompanyId = null)

Division
├── Category L1
│   └── Category L2
│       └── Category L3 (product categoryId points here)
├── Brand ── authorization / default warranty
├── AttributeDefinition ── isVariantAxis
└── Product
    ├── unit conversions ── UnitConversion ── UnitFactor → Unit
    ├── taxId → TaxRate; hsnCode → HSNCode
    ├── media / documents / batch / serial / warranty
    ├── Variant (one sellable combination)
    │   ├── attributeValues, SKU, barcode, unitOverrides
    │   ├── costPrice (variant-level)
    │   ├── branch stock settings
    │   └── PriceEntry ── PriceList + effective date range + unit

Product ── ActivityLog (history; product-level actions)
```

`Product` is the catalog identity and policy container. A `Variant` is the independently sellable, stockable and priceable combination under that product. A standard product may have one variant; a variant product has one or more generated or explicitly entered variants; kits and service charges remain separate product types.

An active product requires a nonblank HSN code and tax-rate reference before publish. Draft products may remain incomplete and are included in the catalog's missing-price/HSN data-quality view.

### Scope

- `catalogScope: "group"` makes a product available to permitted companies in the group. It has no single owner company (`ownerCompanyId: null`), but still has explicit `availableBranchIds` and division ownership.
- `catalogScope: "company"` assigns `ownerCompanyId` and limits the catalog record to that company and its permitted branches.
- Scope is separate from stock. Availability says where the catalog item may be used; later inventory workflows will hold branch quantities. Every list, detail and mutation must apply active company, branch and division permissions.

## Categories and attributes

Each division has a **three-level category tree**: Level 1 parent → Level 2 child → Level 3 leaf. `Category.parentId` links the levels; `divisionId`, status and sort order stay on every node. Products should normally point to a Level 3 leaf. Do not encode category names in components, and do not let a node exceed depth three without an approved model change.

`AttributeDefinition` describes a reusable field: text, number, select, multiselect or colour, optional unit/options, the divisions where it is valid, and whether it is a variant axis. Non-axis attributes describe the product; axis values distinguish variants.

To add a division’s attributes: (1) confirm the division and category tree; (2) add a stable attribute ID, label, type, options and unit; (3) set `divisionIds` to the division and `isVariantAxis` only when each selected value changes the sellable SKU; (4) validate the definition with the Zod schema; (5) add or update the division’s category, brand, unit and conversion fixtures; and (6) test permissions, search, CSV shape and a representative product. Keep the seed entry marked synthetic until the client confirms the official vocabulary.

## Variant generation and safeguard

For selected axis definitions, the product editor computes the Cartesian product of the selected option values. Each combination becomes one `Variant` with `attributeValues`, a unique SKU and barcode, inherited defaults plus any `unitOverrides`, and its own cost and branch stock settings. Non-axis attributes do not multiply variants. A division may instead enter a deliberate variant list when values are not enumerable.

Before generating, calculate the number of combinations. If the result is **over 200 variants**, do not silently generate or save them: show the count and the axes causing it, require an explicit confirmation, and preferably ask the user to narrow the axes or import a reviewed list. The UI must keep the user’s unsaved choices recoverable and report any duplicate SKU/barcode before commit. This safeguard is a frontend rule until a backend validates it too.

## Units and conversion groups

A product can carry one or more conversion groups. Each `UnitConversion` declares a `baseUnit`; each `UnitFactor.factorToBase` says how many base units are in one alternate unit. Sale, purchase and stock units are explicit on the product and may be overridden per variant. Never infer a ratio from a display label or silently convert across unrelated groups.

The synthetic examples illustrate the shape only:

| Division example | Base and alternate units  | Illustrative seeded factors (not approved)              |
| ---------------- | ------------------------- | ------------------------------------------------------- |
| Tiles            | pieces ↔ box, sq.ft, sq.m | 1 box = 8 pcs; 1 box = 10.5 sq.ft; 1 box = 0.97548 sq.m |
| Steel            | kg ↔ tonne, piece         | 1 tonne = 1,000 kg; 1 piece = 6.2 kg                    |
| Cement           | kg ↔ bag                  | 1 bag = 50 kg                                           |
| Paint            | litre ↔ pack              | 1 pack = 4 L                                            |

The client must confirm SKU-specific coverage, piece weight, pack size and rounding. A conversion is not a warranty, tax rule or price rule.

## Pricing, tax and cost

`PriceList` names a commercial list and records status, default selection and whether its prices are tax-inclusive. `PriceEntry` belongs to a **variant**, price list and unit; it stores the amount, `effectiveFrom`, optional `effectiveTo`, actor and reason. A list may have future-dated entries, but overlapping effective ranges for the same variant/list/unit must be rejected or resolved before activation. Price history is append-only in intent; corrections create a new dated entry rather than rewriting history.

`Variant.costPrice` is the cost basis for that exact variant and is non-negative. Do not use a product-level fallback, copy cost between variants, or expose cost/margin without `products:viewCost`. Tax calculation uses the product’s `taxId` and `hsnCode` references plus the selected list’s tax-inclusive policy; the seeded rates and codes await accountant/client confirmation and are not production tax configuration.

## Synthetic seed boundary

The seed deliberately contains 600 complete synthetic products, one incomplete draft for data-quality states (601 total), 1,620 variants, placeholder companies, divisions, brands, categories, attributes, tax/HSN records, price lists, costs, warranties, media placeholders and dates so screens can be exercised. It is not a catalog import, official Kohler authorization, GST/HSN master, pricing approval or inventory opening balance. Replace or confirm every business value before any live transaction; the project-root `TODO.md` owns acceptance tracking.
