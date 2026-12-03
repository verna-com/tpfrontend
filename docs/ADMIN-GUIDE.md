# Admin guide

Use Settings to review workflow, group and accounts policies. Audit entries are append-only in the prototype. Backup, restore, role changes and high-risk settings require server-side controls in production.

## Branches & showrooms (Masters > Company & branches)

Branches are physical business locations — showrooms, warehouses and offices — owned by a company. Each branch records code, name, type, address, district, state, PIN, GSTIN, phone, email, bank details (printed on quotes and invoices) and status.

- Creating a branch also creates its default stock locations (main store, damaged bay, transit), so the new location can hold stock and sell immediately.
- Deactivating a branch (Inactive) keeps its history but removes it from the company/branch scope selectors; activate it again to bring it back.
- Masters > Locations manages the stock locations inside each branch: shop floors, godowns, yards, damaged bays and transit. Each location can be sellable, allow negative stock, and carry an in-charge user.
- Branch GSTIN, district and state are placeholders for the demo and must be confirmed with the client's accountant before live use.
