/**
 * TP One seed — loads the Phase 3 fixtures (the frontend mock seeds) into
 * PostgreSQL. Runs with ts-node + tsconfig-paths so `@/` resolves to the
 * frontend source tree; the frontend service modules are pure TypeScript and
 * Node-safe (the contract suite already runs them under a node environment).
 *
 *   npm run db:seed
 */
import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcrypt";
import { setMockLatency } from "@/services/mock-latency";
import { useAppStore } from "@/store/use-app-store";
import { mockServices } from "@/services/adapters/mock";
import { inventorySeed } from "@/services/inventory-services";
import { salesSeed } from "@/services/sales-services";
import { reportDefinitions } from "@/lib/report-definitions";
import { branches, companies, demoUsers } from "@/mocks/seed";
import { roles } from "@/lib/permissions";
import type { ListQuery } from "@/services/ports";

const prisma = new PrismaClient();

type Row = Record<string, unknown>;

const asRow = (value: unknown): Row => value as Row;
const str = (value: unknown): string => String(value ?? "");

/** Owner-admin demo session, like the contract suite's signInAs("owner-admin"). */
function signInAsOwner() {
  setMockLatency(false);
  useAppStore.setState({ userId: "user-01" });
}

/**
 * The frontend mock derives branch grants from the SELECTED company, so group
 * scope yields empty branch grants and branch-scoped resources (the catalog)
 * return no rows. Snapshots therefore run at company scope, exactly like the
 * contract suite's `retail` scope.
 */
const companyScope = { companyId: "company-tp", branchId: null, divisionId: null };

function listQuery(extra: Partial<ListQuery> = {}): ListQuery {
  return { ...companyScope, page: 1, pageSize: 100000, ...extra } as ListQuery;
}

/** Snapshots one mock list port and returns the rows in seed order. */
async function snapshot(
  service: { list(query: ListQuery): Promise<{ rows: Row[] }> },
  query: ListQuery = listQuery(),
): Promise<Row[]> {
  const result = await service.list(query);
  return result.rows;
}

function columns(row: Row) {
  return {
    companyId: typeof row.companyId === "string" ? row.companyId : null,
    branchId: typeof row.branchId === "string" ? row.branchId : null,
    divisionId: typeof row.divisionId === "string" ? row.divisionId : null,
    status: typeof row.status === "string" ? row.status : null,
  };
}

async function storeDocRows(
  resource: string,
  rows: Row[],
  keyOf: (row: Row) => string,
) {
  await prisma.docRow.createMany({
    data: rows.map((row, index) => ({
      resource,
      key: keyOf(row),
      ...columns(row),
      seq: index + 1,
      data: row as object,
    })),
  });
}

async function main() {
  signInAsOwner();

  // ── Wipe everything (idempotent re-seed) ────────────────────────────────
  await prisma.docRow.deleteMany();
  await prisma.sequence.deleteMany();
  await prisma.paymentAllocation.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.invoiceLine.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.grnLine.deleteMany();
  await prisma.goodsReceipt.deleteMany();
  await prisma.poLine.deleteMany();
  await prisma.purchaseOrder.deleteMany();
  await prisma.movement.deleteMany();
  await prisma.stockBatch.deleteMany();
  await prisma.priceEntry.deleteMany();
  await prisma.priceList.deleteMany();
  await prisma.variant.deleteMany();
  await prisma.product.deleteMany();
  await prisma.hSNCode.deleteMany();
  await prisma.taxRate.deleteMany();
  await prisma.attributeDefinition.deleteMany();
  await prisma.unit.deleteMany();
  await prisma.brand.deleteMany();
  await prisma.category.deleteMany();
  await prisma.division.deleteMany();
  await prisma.supplierItem.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.bankAccount.deleteMany();
  await prisma.paymentTerm.deleteMany();
  await prisma.paymentMode.deleteMany();
  await prisma.activityLog.deleteMany();
  await prisma.idempotencyRecord.deleteMany();
  await prisma.user.deleteMany();
  await prisma.role.deleteMany();
  await prisma.location.deleteMany();
  await prisma.branch.deleteMany();
  await prisma.company.deleteMany();

  // ── Org, roles and users (typed tables) ─────────────────────────────────
  for (const company of companies) {
    const row = asRow(company);
    await prisma.company.create({
      data: {
        id: str(company.id),
        groupId: typeof row.groupId === "string" ? row.groupId : null,
        name: str(company.name),
        legalName: typeof row.legalName === "string" ? row.legalName : null,
        code: typeof row.code === "string" ? row.code : null,
        state: typeof row.state === "string" ? row.state : null,
        gstin: typeof row.gstin === "string" ? row.gstin : null,
        currency: typeof row.currency === "string" ? row.currency : "INR",
        isActive: row.isActive !== false,
        data: row as object,
      },
    });
  }
  for (const branch of branches) {
    const row = asRow(branch);
    await prisma.branch.create({
      data: {
        id: str(branch.id),
        companyId: str(branch.companyId),
        code: str(row.code ?? branch.id),
        name: str(branch.name),
        type: str(row.type ?? "showroom"),
        state: typeof row.state === "string" ? row.state : null,
        gstin: typeof row.gstin === "string" ? row.gstin : null,
        phone: typeof row.phone === "string" ? row.phone : null,
        email: typeof row.email === "string" ? row.email : null,
        address: typeof row.address === "object" ? row.address : null,
        isActive: row.isActive !== false,
      },
    });
  }
  for (const location of inventorySeed.locations) {
    await prisma.location.create({
      data: {
        id: str(location.id),
        branchId: str(location.branchId),
        name: str(location.name),
        type: str(location.type),
        allowNegativeStock: location.allowNegativeStock === true,
        isSellable: location.isSellable !== false,
      },
    });
  }
  for (const role of roles) {
    await prisma.role.create({
      data: {
        id: role.id,
        name: role.name,
        permissions: role.permissions as object,
      },
    });
  }
  const passwordHash = bcrypt.hashSync("demo", 10);
  for (const user of demoUsers) {
    await prisma.user.create({
      data: {
        id: user.id,
        username: user.email,
        passwordHash,
        name: user.name,
        roleId: user.roleId,
        maxDiscountPct: user.maxDiscountPct ?? 0,
        companyAccess: user.companyAccess as object | null,
        branchAccess: user.branchAccess as object | null,
      },
    });
  }

  // ── Contract resources (doc store) ──────────────────────────────────────
  const byId = (row: Row) => str(row.id);

  await storeDocRows(
    "catalog.products",
    await snapshot(mockServices.catalog.products),
    byId,
  );
  await storeDocRows(
    "catalog.variants",
    await snapshot(mockServices.catalog.variants),
    byId,
  );
  await storeDocRows(
    "catalog.categories",
    await snapshot(mockServices.catalog.categories),
    byId,
  );
  await storeDocRows(
    "catalog.divisions",
    await snapshot(mockServices.catalog.divisions),
    byId,
  );
  await storeDocRows(
    "catalog.brands",
    await snapshot(mockServices.catalog.brands),
    byId,
  );
  await storeDocRows(
    "catalog.units",
    await snapshot(mockServices.catalog.units),
    byId,
  );
  await storeDocRows(
    "catalog.attributes",
    await snapshot(mockServices.catalog.attributes),
    byId,
  );
  await storeDocRows(
    "catalog.taxes",
    await snapshot(mockServices.catalog.taxes),
    byId,
  );
  await storeDocRows(
    "catalog.hsn-codes",
    await snapshot(mockServices.catalog.hsnCodes),
    (row) => str(row.code),
  );
  await storeDocRows(
    "catalog.price-lists",
    await snapshot(mockServices.catalog.priceLists),
    byId,
  );
  await storeDocRows(
    "catalog.prices",
    await snapshot(mockServices.catalog.prices),
    (row) => `${str(row.variantId)}|${str(row.priceListId)}`,
  );
  await storeDocRows(
    "catalog.activity-logs",
    await snapshot(mockServices.catalog.activityLogs),
    byId,
  );

  await storeDocRows(
    "inventory.locations",
    await snapshot(mockServices.inventory.locations),
    byId,
  );
  await storeDocRows(
    "inventory.batches",
    await snapshot(mockServices.inventory.batches),
    byId,
  );
  await storeDocRows(
    "inventory.movements",
    await snapshot(mockServices.inventory.movements),
    byId,
  );
  await storeDocRows(
    "inventory.reorderRules",
    inventorySeed.reorderRules,
    byId,
  );
  await storeDocRows(
    "inventory.settings",
    inventorySeed.settings,
    (row) => str(row.companyId),
  );

  await storeDocRows(
    "sales.customers",
    await snapshot(mockServices.sales.customers),
    byId,
  );
  await storeDocRows(
    "sales.invoices",
    await snapshot(mockServices.sales.invoices),
    byId,
  );
  const salesSettings = await mockServices.sales.settings.get(companyScope);
  await storeDocRows(
    "sales.settings",
    [asRow(salesSettings)],
    (row) => str(row.companyId ?? "default"),
  );

  await storeDocRows(
    "purchasing.suppliers",
    await snapshot(mockServices.purchasing.suppliers),
    byId,
  );
  await storeDocRows(
    "purchasing.supplier-items",
    await snapshot(mockServices.purchasing.supplierItems),
    byId,
  );
  await storeDocRows(
    "purchasing.purchase-orders",
    await snapshot(mockServices.purchasing.purchaseOrders),
    byId,
  );
  await storeDocRows(
    "purchasing.goods-receipts",
    await snapshot(mockServices.purchasing.goodsReceipts),
    byId,
  );
  await storeDocRows(
    "purchasing.supplier-bills",
    await snapshot(mockServices.purchasing.supplierBills),
    byId,
  );
  await storeDocRows(
    "purchasing.returns",
    await snapshot(mockServices.purchasing.returns),
    byId,
  );
  await storeDocRows(
    "purchasing.payments",
    await snapshot(mockServices.purchasing.payments),
    byId,
  );
  const purchaseSettings = await mockServices.purchasing.settings.get(
    companyScope,
  );
  await storeDocRows(
    "purchasing.settings",
    [asRow(purchaseSettings)],
    (row) => str(row.companyId ?? "default"),
  );

  await storeDocRows(
    "accounts.customers",
    await snapshot(mockServices.accounts.customers),
    byId,
  );
  await storeDocRows(
    "accounts.open-items",
    await snapshot(mockServices.accounts.openItems),
    byId,
  );
  await storeDocRows(
    "accounts.ledger",
    await snapshot(mockServices.accounts.ledger),
    byId,
  );
  await storeDocRows(
    "accounts.receipts",
    await snapshot(mockServices.accounts.receipts),
    byId,
  );
  await storeDocRows(
    "accounts.payments",
    await snapshot(mockServices.accounts.payments),
    byId,
  );
  await storeDocRows(
    "accounts.bank-accounts",
    await snapshot(mockServices.accounts.bankAccounts),
    byId,
  );
  await storeDocRows(
    "accounts.payment-modes",
    await snapshot(mockServices.accounts.paymentModes),
    byId,
  );
  await storeDocRows(
    "accounts.payment-terms",
    await snapshot(mockServices.accounts.paymentTerms),
    byId,
  );
  const accountsSettings = await mockServices.accounts.settings.get();
  await storeDocRows("accounts.settings", [asRow(accountsSettings)], () => "default");

  await storeDocRows(
    "dev.showcase-products",
    await snapshot(mockServices.dashboard.showcaseProducts),
    byId,
  );

  const groupSnapshot = asRow(
    await mockServices.dashboard.snapshot(companyScope),
  );
  await storeDocRows("dashboard.constants", [groupSnapshot], () => "constants");

  await storeDocRows("reporting.definitions", reportDefinitions, (row) => str(row.id));

  // Invoice number series → counters for the billing service.
  for (const series of salesSeed.numberSeries) {
    if (series.documentType !== "invoice") continue;
    await prisma.sequence.create({
      data: { id: `invoice:${series.companyId}`, value: series.nextSequence },
    });
  }

  const counts = await prisma.docRow.groupBy({
    by: ["resource"],
    _count: { _all: true },
    orderBy: { resource: "asc" },
  });
  console.log(`Seeded ${counts.length} resources:`);
  for (const count of counts)
    console.log(`  ${count.resource}: ${count._count._all}`);
  console.log(
    `Seeded ${demoUsers.length} users, ${companies.length} companies, ${branches.length} branches (password: "demo").`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
