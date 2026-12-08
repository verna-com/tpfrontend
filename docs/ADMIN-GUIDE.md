# Admin guide

Use Settings to review workflow, group and accounts policies. Audit entries are append-only in the prototype. Backup, restore, role changes and high-risk settings require server-side controls in production.

## Employees (People & HR > Employees)

The employee directory is the master record for everyone in the group: code, name, designation, department, branch, joining date and lifecycle status.

- **Add employee** records the job details and, when a monthly basic salary is given, creates the first salary structure. The remaining personal, identity and bank fields come from defaults and are completed later.
- **Edit** updates job details on the existing record; the salary is managed under Payroll > Salary structures, not here.
- **Deactivate** (in the employee's detail dialog) marks the employee as resigned and the record inactive, with reason, date and actor recorded on the record. There is no hard delete, so payroll history and reports keep the employee. Use Edit to re-open a record if needed.
- Creating and editing need the `employees:create` / `employees:edit` permissions; viewing compensation needs `employees:viewSalary`.

## Administration hub & audit log

The Administration section opens on an overview (`/administration`): company, branch and user counts, the audit-event total, quick links into Branches, Users & roles, Settings and the planned system screens, and the five most recent audit entries.

- The **audit log** (`/administration/audit`) is a read-only, searchable and sortable trail of user actions across modules (actor, role, module, action, entity, summary). Entries are append-only; company-level entries show in every branch view, branch entries only in their branch.
- The hub needs `admin:system:view`; the audit log needs `admin:logs:view`.

## Branches & showrooms (Masters > Company & branches)

Branches are physical business locations — showrooms, warehouses and offices — owned by a company. Each branch records code, name, type, address, district, state, PIN, GSTIN, phone, email, bank details (printed on quotes and invoices) and status.

- Creating a branch also creates its default stock locations (main store, damaged bay, transit), so the new location can hold stock and sell immediately.
- Deactivating a branch (Inactive) keeps its history but removes it from the company/branch scope selectors; activate it again to bring it back.
- Masters > Locations manages the stock locations inside each branch: shop floors, godowns, yards, damaged bays and transit. Each location can be sellable, allow negative stock, and carry an in-charge user.
- Branch GSTIN, district and state are placeholders for the demo and must be confirmed with the client's accountant before live use.
