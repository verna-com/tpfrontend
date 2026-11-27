import { HttpStatus, Injectable } from "@nestjs/common";
import { DocsService } from "../common/docs.service";
import { PrismaService } from "../prisma/prisma.service";
import {
  ListQueryParsed,
  ListResult,
  pageOf,
  parseListQuery,
  rowInScope,
} from "../common/list";
import { badRequest, notFound, unprocessable } from "../common/problem";
import type { Request } from "express";
import type { Scope, SessionUser } from "../common/scope";
import { CatalogContext, num, str } from "./catalog-context";
import {
  activityInScope,
  brandLookup,
  categoryLookup,
  divisionEntityInScope,
  divisionInScope,
  divisionLookup,
  globalScope,
  priceEntryInScope,
  priceEntryLookup,
  priceEntrySearchText,
  productInScope,
  productLookup,
  productSearchText,
  simpleScope,
  variantInScope,
  variantLookup,
  variantSearchText,
} from "./resource-defs";

type Row = Record<string, unknown>;
type Json = Record<string, unknown>;
/** Unit conversion table shape, matching the frontend mock product rows. */
type UnitConversions = {
  baseUnit: string;
  alternateUnits: { unit: string; factorToBase: number }[];
}[];

const multiplyPaise = (value: number, quantity: number) =>
  Math.round(value * quantity);
const percentOf = (value: number, percent: number) =>
  Math.round((value * percent) / 100);

// ── Resource table ──────────────────────────────────────────────────────────

interface ResourceDef {
  docResource: string;
  engine: "listResult" | "pageOf" | "none";
  idField: string;
  composite?: boolean; // key = two path segments (variantId/priceListId)
  ops: ("list" | "get" | "create" | "update" | "delete")[];
  scope?: (row: Row, scope: Scope, ctx: CatalogContext) => Promise<boolean> | boolean;
  searchable?: (row: Row, ctx: CatalogContext) => Promise<string> | string;
  lookup?: (row: Row, key: string, ctx: CatalogContext) => Promise<unknown> | unknown;
  getScoped?: boolean; // apply the scope check to get (default true)
  /** Error strings mirror the in-memory services for contract parity. */
  notFoundMessage?: string;
  outsideScopeMessage?: string;
}

const CRUD = ["list", "get", "create", "update", "delete"] as const;
const READ = ["list", "get"] as const;
const LIST = ["list"] as const;
const DEFAULT_NOT_FOUND = "Record not found in the current organization scope.";
const DEFAULT_OUTSIDE = "Record is outside the current organization scope.";

const simple = (
  docResource: string,
  ops: readonly ResourceDef["ops"][number][] = READ,
): ResourceDef => ({
  docResource,
  engine: "pageOf",
  idField: "id",
  ops: [...ops],
  scope: simpleScope,
  getScoped: true,
});

const global = (docResource: string, searchable: (row: Row) => string, ops = CRUD): ResourceDef => ({
  docResource,
  engine: "listResult",
  idField: "id",
  ops: [...ops],
  scope: globalScope,
  searchable,
  lookup: (row, key) => row[key],
});

const RESOURCES: Record<string, ResourceDef> = {
  "catalog.products": {
    docResource: "catalog.products",
    engine: "listResult",
    idField: "id",
    ops: [...CRUD],
    scope: productInScope,
    searchable: productSearchText,
    lookup: productLookup,
    notFoundMessage: "Product not found in the current organization scope.",
    outsideScopeMessage: "Product is outside the current organization scope.",
  },
  "catalog.variants": {
    docResource: "catalog.variants",
    engine: "listResult",
    idField: "id",
    ops: [...CRUD],
    scope: variantInScope,
    searchable: variantSearchText,
    lookup: variantLookup,
    notFoundMessage: "Variant not found in the current organization scope.",
  },
  "catalog.categories": {
    docResource: "catalog.categories",
    engine: "listResult",
    idField: "id",
    ops: [...CRUD],
    scope: divisionEntityInScope,
    searchable: (category) =>
      `${str(category.name)} ${str(category.slug)} ${str(category.divisionId)}`,
    lookup: categoryLookup,
    notFoundMessage: "Category not found in the current organization scope.",
    outsideScopeMessage: "Category is outside the current organization scope.",
  },
  "catalog.divisions": {
    docResource: "catalog.divisions",
    engine: "listResult",
    idField: "id",
    ops: ["list", "get", "update"],
    scope: divisionInScope,
    searchable: (division) =>
      `${str(division.name)} ${str(division.slug)} ${str(division.companyId ?? "")}`,
    lookup: divisionLookup,
    notFoundMessage: "Division not found in the current organization scope.",
  },
  "catalog.brands": {
    docResource: "catalog.brands",
    engine: "listResult",
    idField: "id",
    ops: [...CRUD],
    scope: divisionEntityInScope,
    searchable: (brand) =>
      `${str(brand.name)} ${((brand.divisionIds as string[]) ?? []).join(" ")}`,
    lookup: brandLookup,
    notFoundMessage: "Brand not found in the current organization scope.",
    outsideScopeMessage: "Brand is outside the current organization scope.",
  },
  "catalog.units": global("catalog.units", (unit) => `${str(unit.name)} ${str(unit.symbol)} ${str(unit.type)}`),
  "catalog.attributes": {
    docResource: "catalog.attributes",
    engine: "listResult",
    idField: "id",
    ops: [...CRUD],
    scope: divisionEntityInScope,
    searchable: (attribute) =>
      `${str(attribute.name)} ${str(attribute.type)} ${((attribute.options as string[]) ?? []).join(" ")}`,
    lookup: (attribute, key) => attribute[key],
    notFoundMessage: "Attribute not found in the current organization scope.",
    outsideScopeMessage: "Attribute is outside the current organization scope.",
  },
  "catalog.taxes": global("catalog.taxes", (tax) => `${str(tax.name)} ${str(tax.gstPercent)}% ${str(tax.cessPercent)}%`),
  "catalog.hsnCodes": {
    ...global("catalog.hsn-codes", (hsn) => `${str(hsn.code)} ${str(hsn.description)} ${str(hsn.defaultTaxId)}`),
    idField: "code",
    notFoundMessage: "HSN code not found in the current organization scope.",
  },
  "catalog.priceLists": global("catalog.price-lists", (list) => `${str(list.name)} ${str(list.status)}`),
  "catalog.prices": {
    docResource: "catalog.prices",
    engine: "listResult",
    idField: "variantId",
    composite: true,
    ops: [...CRUD],
    scope: priceEntryInScope,
    searchable: priceEntrySearchText,
    lookup: priceEntryLookup,
    notFoundMessage: "Price entry not found in the current organization scope.",
  },
  "catalog.activityLogs": {
    docResource: "catalog.activity-logs",
    engine: "listResult",
    idField: "id",
    ops: ["list", "get"],
    scope: activityInScope,
    searchable: (log) =>
      `${str(log.action)} ${str(log.actor)} ${str(log.details)} ${str(log.productId)}`,
    lookup: (log, key) => log[key],
  },
  // Inventory (custom engines in the service)
  "inventory.balances": { docResource: "inventory.balances", engine: "none", idField: "id", ops: ["list"] },
  "inventory.batches": { docResource: "inventory.batches", engine: "pageOf", idField: "id", ops: ["list"], scope: () => true },
  "inventory.movements": { docResource: "inventory.movements", engine: "pageOf", idField: "id", ops: ["list"], scope: movementScope },
  "inventory.locations": { docResource: "inventory.locations", engine: "pageOf", idField: "id", ops: ["list"], scope: locationScope },
  // Sales / purchasing / accounts (simple scoped lists)
  "sales.customers": simple("sales.customers"),
  "sales.invoices": { ...simple("sales.invoices"), ops: [...READ, "create"] },
  "purchasing.suppliers": simple("purchasing.suppliers"),
  "purchasing.supplierItems": simple("purchasing.supplier-items"),
  "purchasing.purchaseOrders": simple("purchasing.purchase-orders"),
  "purchasing.goodsReceipts": simple("purchasing.goods-receipts"),
  "purchasing.supplierBills": simple("purchasing.supplier-bills"),
  "purchasing.returns": simple("purchasing.returns"),
  "purchasing.payments": simple("purchasing.payments"),
  "accounts.customers": simple("accounts.customers"),
  "accounts.openItems": simple("accounts.open-items", LIST),
  "accounts.ledger": simple("accounts.ledger", LIST),
  "accounts.receipts": simple("accounts.receipts", LIST),
  "accounts.payments": simple("accounts.payments", LIST),
  "accounts.bankAccounts": simple("accounts.bank-accounts", LIST),
  "accounts.paymentModes": simple("accounts.payment-modes", LIST),
  "accounts.paymentTerms": simple("accounts.payment-terms", LIST),
  "dev.showcaseProducts": {
    docResource: "dev.showcase-products",
    engine: "none",
    idField: "id",
    ops: ["list"],
    scope: (row, scope) => showcaseInScope(row, scope),
  },
};

function movementScope(movement: Row, scope: Scope): boolean {
  const { companyId, branchId, allowedCompanyIds } = scope;
  if (
    companyId &&
    movement.companyId &&
    movement.companyId !== companyId &&
    !allowedCompanyIds.includes(str(movement.companyId))
  )
    return false;
  if (branchId && movement.branchId && movement.branchId !== branchId)
    return false;
  return true;
}

function locationScope(location: Row, scope: Scope): boolean {
  if (
    !scope.companyId ||
    location.companyId === scope.companyId ||
    scope.allowedCompanyIds.includes(str(location.companyId))
  ) {
    return !scope.branchId || location.branchId === scope.branchId;
  }
  return false;
}

// Mirrors the mock productService inScope: grant arrays are always present,
// so an EMPTY allowedBranchIds/CompanyIds list excludes every row (group view).
function showcaseInScope(item: Row, scope: Scope): boolean {
  return (
    (!scope.companyId || item.companyId === scope.companyId) &&
    scope.allowedCompanyIds.includes(str(item.companyId)) &&
    (!scope.branchId || item.branchId === scope.branchId) &&
    scope.allowedBranchIds.includes(str(item.branchId)) &&
    (!scope.divisionId || item.divisionId === scope.divisionId)
  );
}

// ── Service ─────────────────────────────────────────────────────────────────

@Injectable()
export class ApiService {
  constructor(
    private readonly docs: DocsService,
    private readonly prisma: PrismaService,
  ) {}

  private ctx() {
    return new CatalogContext(this.docs);
  }

  private columns(row: Row) {
    return {
      companyId: typeof row.companyId === "string" ? row.companyId : null,
      branchId: typeof row.branchId === "string" ? row.branchId : null,
      divisionId: typeof row.divisionId === "string" ? row.divisionId : null,
      status: typeof row.status === "string" ? row.status : null,
    };
  }

  private async keyFor(def: ResourceDef, segments: string[]): Promise<string> {
    return def.composite ? segments.slice(0, 2).map((s) => s).join("|") : segments[0]!;
  }

  // ── list ──

  async list(
    key: string,
    request: Request,
    scope: Scope,
  ): Promise<ListResult<Row>> {
    const def = RESOURCES[key];
    if (!def) throw notFound(`Unknown resource: ${key}`);
    const params = parseListQuery(request);
    const ctx = this.ctx();
    const rows = await this.docs.all(def.docResource);

    if (key === "inventory.balances") return this.balances(params, scope, ctx);
    if (key === "inventory.batches") {
      const variantId = params.filters?.variantId;
      const filtered = rows.filter(
        (batch) => !variantId || batch.variantId === variantId,
      );
      return pageOf(filtered, params);
    }
    if (key === "inventory.movements") {
      const filtered = rows.filter((row) => movementScope(row, scope));
      return pageOf(filtered, params);
    }
    if (key === "inventory.locations") {
      const filtered = rows.filter((row) => locationScope(row, scope));
      return pageOf(filtered, params);
    }
    if (key === "dev.showcaseProducts") return this.showcase(params, scope, rows);

    if (def.engine === "pageOf") {
      const filtered = rows.filter((row) => simpleScope(row, scope));
      return pageOf(filtered, params);
    }

    // listResult engine (async scope/search/lookup)
    const visible: Row[] = [];
    for (const row of rows) {
      if (def.scope && !(await def.scope(row, scope, ctx))) continue;
      visible.push(row);
    }
    return this.listResultAsync(visible, params, def, ctx);
  }

  private async listResultAsync(
    items: Row[],
    params: ListQueryParsed,
    def: ResourceDef,
    ctx: CatalogContext,
  ): Promise<ListResult<Row>> {
    const query = params.search?.trim().toLowerCase();
    let rows = items;
    if (query && def.searchable) {
      const kept: Row[] = [];
      for (const item of items) {
        const text = await def.searchable(item, ctx);
        if (text.toLowerCase().includes(query)) kept.push(item);
      }
      rows = kept;
    }
    if (params.filters && def.lookup) {
      const kept: Row[] = [];
      for (const item of rows) {
        let match = true;
        for (const [filterKey, expected] of Object.entries(params.filters)) {
          if (expected === undefined) continue;
          const actual = await def.lookup(item, filterKey, ctx);
          if (!this.valuesEqual(actual, expected)) {
            match = false;
            break;
          }
        }
        if (match) kept.push(item);
      }
      rows = kept;
    }
    if (params.sort && def.lookup) {
      const { id, desc } = params.sort;
      const decorated = await Promise.all(
        rows.map(async (item) => ({ item, value: await def.lookup!(item, id, ctx) })),
      );
      decorated.sort((a, b) => {
        const comparison = this.compareValues(a.value, b.value);
        return desc ? -comparison : comparison;
      });
      rows = decorated.map((entry) => entry.item);
    }
    const page = Math.max(1, params.page);
    const pageSize = Math.max(1, params.pageSize);
    const offset = (page - 1) * pageSize;
    return {
      rows: rows.slice(offset, offset + pageSize),
      page,
      pageSize,
      total: rows.length,
    };
  }

  private normalize(value: unknown): string {
    return String(value ?? "")
      .trim()
      .toLowerCase();
  }

  private valuesEqual(actual: unknown, expected: unknown): boolean {
    if (expected === undefined) return true;
    if (Array.isArray(actual)) {
      return actual.some((item) => this.valuesEqual(item, expected));
    }
    if (typeof actual === "boolean") {
      return typeof expected === "boolean"
        ? actual === expected
        : actual === (this.normalize(expected) === "true" || this.normalize(expected) === "1");
    }
    if (typeof actual === "number") {
      const expectedNumber =
        typeof expected === "number" ? expected : Number(expected);
      return Number.isFinite(expectedNumber) && actual === expectedNumber;
    }
    if (typeof actual === "string") {
      const candidates = actual === "" ? [""] : String(expected).split(",");
      return candidates.some(
        (candidate) => this.normalize(actual) === this.normalize(candidate),
      );
    }
    return this.normalize(actual) === this.normalize(expected);
  }

  private compareValues(a: unknown, b: unknown): number {
    if (typeof a === "number" && typeof b === "number") return a - b;
    return this.normalize(a).localeCompare(this.normalize(b));
  }

  // ── get ──

  async get(key: string, segments: string[], scope: Scope): Promise<Row> {
    const def = RESOURCES[key];
    if (!def || !def.ops.includes("get")) throw notFound(`Unknown resource: ${key}`);
    const docKey = await this.keyFor(def, segments);
    const row = await this.docs.byKey(def.docResource, docKey);
    // The mock services return null for missing AND out-of-scope items; the
    // http adapter converts 404 → null, so throw rather than return null.
    if (!row) throw notFound(def.notFoundMessage ?? DEFAULT_NOT_FOUND);
    if (def.getScoped === false) return row;
    const ctx = this.ctx();
    if (def.scope) {
      if (!(await def.scope(row, scope, ctx)))
        throw notFound(def.notFoundMessage ?? DEFAULT_NOT_FOUND);
      return row;
    }
    if (def.engine === "pageOf") {
      if (!simpleScope(row, scope))
        throw notFound(def.notFoundMessage ?? DEFAULT_NOT_FOUND);
      return row;
    }
    if (key === "catalog.divisions") {
      return { ...row, status: row.status ?? "active" };
    }
    return row;
  }

  // ── create ──

  async create(key: string, body: Json, scope: Scope): Promise<Row> {
    const def = RESOURCES[key];
    if (!def || !def.ops.includes("create")) throw notFound(`Unknown resource: ${key}`);
    const data = body as Row;
    if (key === "catalog.products") {
      if (data.status === "active") {
        if (!str(data.hsnCode).trim())
          throw new Error("HSN code is required before an active product can be published.");
        if (!str(data.taxId).trim())
          throw new Error("Tax rate is required before an active product can be published.");
      }
    }
    const ctx = this.ctx();
    if (def.scope && !(await def.scope(data, scope, ctx)))
      throw new Error("Record is outside the current organization scope.");
    const idField = def.idField;
    const id = str(data[idField]) || `${this.idPrefix(key)}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const created = { ...data, [idField]: id };
    const docKey = def.composite
      ? `${str(created.variantId)}|${str(created.priceListId)}`
      : id;
    if (key === "catalog.hsnCodes" && (await this.docs.byKey(def.docResource, docKey)))
      throw new Error("HSN code already exists.");
    if (key === "catalog.prices" && (await this.docs.byKey(def.docResource, docKey)))
      throw new Error("Price entry already exists for this variant and price list.");
    await this.docs.put(def.docResource, docKey, created, this.columns(created), {
      prepend: true,
    });
    if (key === "catalog.divisions") return { ...created, status: created.status ?? "active" };
    return created;
  }

  private idPrefix(key: string): string {
    const map: Record<string, string> = {
      "catalog.products": "product",
      "catalog.variants": "variant",
      "catalog.categories": "category",
      "catalog.divisions": "division",
      "catalog.brands": "brand",
      "catalog.units": "unit",
      "catalog.attributes": "attribute",
      "catalog.taxes": "tax",
      "catalog.priceLists": "price-list",
    };
    return map[key] ?? "record";
  }

  // ── update ──

  async update(key: string, segments: string[], body: Json, scope: Scope): Promise<Row> {
    const def = RESOURCES[key];
    if (!def || !def.ops.includes("update")) throw notFound(`Unknown resource: ${key}`);
    const docKey = await this.keyFor(def, segments);
    const current = await this.docs.byKey(def.docResource, docKey);
    if (!current) throw notFound(def.notFoundMessage ?? DEFAULT_NOT_FOUND);
    const ctx = this.ctx();
    if (def.scope && !(await def.scope(current, scope, ctx)))
      throw notFound(def.notFoundMessage ?? DEFAULT_NOT_FOUND);
    const updated: Row = { ...current, ...body };
    if (def.composite) {
      updated.variantId = segments[0];
      updated.priceListId = segments[1];
    } else {
      updated[def.idField] = segments[0];
    }
    if (key === "catalog.products" && updated.status === "active") {
      if (!str(updated.hsnCode).trim())
        throw new Error("HSN code is required before an active product can be published.");
      if (!str(updated.taxId).trim())
        throw new Error("Tax rate is required before an active product can be published.");
    }
    if (def.scope && !(await def.scope(updated, scope, ctx)))
      throw new Error(def.outsideScopeMessage ?? DEFAULT_OUTSIDE);
    await this.docs.put(def.docResource, docKey, updated, this.columns(updated));
    if (key === "catalog.divisions") return { ...updated, status: updated.status ?? "active" };
    return updated;
  }

  // ── delete ──

  async delete(key: string, segments: string[], scope: Scope): Promise<void> {
    const def = RESOURCES[key];
    if (!def || !def.ops.includes("delete")) throw notFound(`Unknown resource: ${key}`);
    if (key === "catalog.divisions")
      throw new Error("Set the division status to inactive instead of deleting it.");
    const docKey = await this.keyFor(def, segments);
    const current = await this.docs.byKey(def.docResource, docKey);
    if (!current) throw notFound(def.notFoundMessage ?? DEFAULT_NOT_FOUND);
    const ctx = this.ctx();
    if (def.scope && !(await def.scope(current, scope, ctx)))
      throw notFound(def.notFoundMessage ?? DEFAULT_NOT_FOUND);
    await this.docs.remove(def.docResource, docKey);
    if (key === "catalog.variants") {
      // Deleting a variant removes its price entries (mock parity).
      const prices = await this.docs.all("catalog.prices");
      for (const entry of prices) {
        if (entry.variantId === segments[0])
          await this.docs.remove("catalog.prices", `${str(entry.variantId)}|${str(entry.priceListId)}`);
      }
    }
  }

  // ── inventory: balances / alert summary / posting ─────────────────────────

  private async ledgerTotals(ctx: CatalogContext) {
    const totals = new Map<
      string,
      { onHand: number; inQty: number; outQty: number; value: number; lastMovementAt?: string }
    >();
    const movements = await ctx.load("inventory.movements");
    const add = (movement: Row, locationId: string, sign: 1 | -1) => {
      const key = `${str(movement.variantId)}|${locationId}`;
      const total = totals.get(key) ?? { onHand: 0, inQty: 0, outQty: 0, value: 0 };
      total.onHand += sign * num(movement.quantityBase);
      if (sign === 1) total.inQty += num(movement.quantityBase);
      else total.outQty += num(movement.quantityBase);
      total.value += sign * num(movement.value);
      if (typeof movement.createdAt === "string") total.lastMovementAt = movement.createdAt;
      totals.set(key, total);
    };
    for (const movement of movements) {
      if (movement.toLocationId === movement.fromLocationId) continue;
      if (movement.toLocationId) add(movement, str(movement.toLocationId), 1);
      if (movement.fromLocationId) add(movement, str(movement.fromLocationId), -1);
    }
    return totals;
  }

  async purchaseThresholds(ctx: CatalogContext): Promise<Map<string, number>> {
    const rules = await ctx.load("inventory.reorderRules");
    return new Map(
      rules.map((rule) => [
        `${str(rule.variantId)}|${str(rule.locationId)}`,
        num(rule.reorderLevel),
      ]),
    );
  }

  async stockAlertSummary(
    companyId: string | null,
    branchId: string | null,
  ): Promise<{ low: number; out: number }> {
    const ctx = this.ctx();
    const totals = await this.ledgerTotals(ctx);
    const thresholds = await this.purchaseThresholds(ctx);
    const locations = await ctx.load("inventory.locations");
    const variants = await ctx.load("catalog.variants");
    let low = 0;
    let out = 0;
    for (const location of locations) {
      if (!location.isSellable) continue;
      if (companyId && location.companyId !== companyId) continue;
      if (branchId && location.branchId !== branchId) continue;
      for (const variant of variants) {
        const onHand = totals.get(`${str(variant.id)}|${str(location.id)}`)?.onHand ?? 0;
        if (onHand <= 0) out += 1;
        else if (onHand <= (thresholds.get(`${str(variant.id)}|${str(location.id)}`) ?? Infinity))
          low += 1;
      }
    }
    return { low, out };
  }

  private async balances(
    params: ListQueryParsed,
    scope: Scope,
    ctx: CatalogContext,
  ): Promise<ListResult<Row>> {
    const locations = await ctx.load("inventory.locations");
    const variants = await ctx.load("catalog.variants");
    const products = await ctx.load("catalog.products");
    const totals = await this.ledgerTotals(ctx);
    const thresholds = await this.purchaseThresholds(ctx);
    const locationsInScope = locations.filter(
      (location) =>
        movementScope(location, scope) &&
        (!params.locationId || location.id === params.locationId),
    );
    const productNames = new Map(
      products.map((product) => [str(product.id), str(product.name)]),
    );
    const rows: Row[] = [];
    for (const variant of variants) {
      for (const location of locationsInScope) {
        const total = totals.get(`${str(variant.id)}|${str(location.id)}`);
        const onHand = total?.onHand ?? 0;
        if (onHand || params.filters?.includeZero)
          rows.push({
            variantId: variant.id,
            locationId: location.id,
            onHand,
            inQty: total?.inQty ?? 0,
            outQty: total?.outQty ?? 0,
            purchaseThreshold: thresholds.get(`${str(variant.id)}|${str(location.id)}`),
            reserved: 0,
            available: onHand,
            inTransit: 0,
            valueAtCost: total?.value ?? 0,
            ...(total?.lastMovementAt ? { lastMovementAt: total.lastMovementAt } : {}),
            sku: variant.sku,
            productName: productNames.get(str(variant.productId)),
          });
      }
    }
    return pageOf(rows, params);
  }

  private async balanceFor(
    variantId: string,
    locationId?: string,
    batchId?: string,
    ctx?: CatalogContext,
  ): Promise<Row> {
    const context = ctx ?? this.ctx();
    const movements = (await context.load("inventory.movements")).filter(
      (movement) =>
        movement.variantId === variantId &&
        (!batchId || movement.batchId === batchId) &&
        ((locationId !== undefined &&
          (movement.toLocationId === locationId || movement.fromLocationId === locationId)) ||
          (locationId === undefined && movement.toLocationId !== movement.fromLocationId)),
    );
    const direction = (movement: Row) =>
      (movement.toLocationId === locationId ? 1 : 0) -
      (movement.fromLocationId === locationId ? 1 : 0);
    const onHand = movements.reduce(
      (total, movement) => total + direction(movement) * num(movement.quantityBase),
      0,
    );
    const thresholds = await this.purchaseThresholds(context);
    return {
      variantId,
      ...(batchId ? { batchId } : {}),
      locationId: locationId ?? "all",
      onHand,
      inQty: movements
        .filter((movement) => direction(movement) > 0)
        .reduce((total, movement) => total + num(movement.quantityBase), 0),
      outQty: movements
        .filter((movement) => direction(movement) < 0)
        .reduce((total, movement) => total + num(movement.quantityBase), 0),
      purchaseThreshold: thresholds.get(`${variantId}|${locationId ?? ""}`),
      reserved: 0,
      available: onHand,
      inTransit: 0,
      valueAtCost: movements.reduce(
        (total, movement) => total + direction(movement) * num(movement.value),
        0,
      ),
      ...(movements.at(-1)?.createdAt
        ? { lastMovementAt: movements.at(-1)!.createdAt }
        : {}),
    };
  }

  async postMovement(request: Json): Promise<Row> {
    const movement = request.movement as Json;
    if (!movement)
      throw badRequest("A movement is required", { movement: "Required" });
    const companyId = str(movement.companyId);
    const settingsRows = await this.docs.all("inventory.settings");
    const settings = settingsRows.find((item) => item.companyId === companyId);
    const ctx = this.ctx();
    const conversions = (request.conversion as UnitConversions | undefined) ?? [];
    const baseQuantity =
      conversions.length > 0
        ? convertInventoryQuantity(
            num(movement.enteredQuantity),
            str(movement.enteredUnit),
            str(conversions[0]!.baseUnit),
            conversions,
          )
        : num(movement.quantityBase);
    const balance = await this.balanceFor(
      str(movement.variantId),
      typeof movement.fromLocationId === "string" ? movement.fromLocationId : undefined,
      typeof movement.batchId === "string" ? movement.batchId : undefined,
      ctx,
    );
    const outbound =
      [
        "ISSUE",
        "SALE",
        "PURCHASE_RETURN",
        "TRANSFER_OUT",
        "ADJUSTMENT_LOSS",
        "DAMAGE",
        "BREAKAGE",
      ].includes(str(movement.movementType)) ||
      (movement.movementType === "REVERSAL" && !!movement.fromLocationId);
    if (outbound && num(balance.available) < baseQuantity && !settings?.allowNegativeStock)
      throw new Error("Negative stock is blocked for this company");
    if (request.trackBatch && !movement.batchId)
      throw new Error("A batch is required for this product");
    const existing = await this.docs.all("inventory.movements");
    const posted = {
      ...movement,
      id: `movement-${Date.now()}-${existing.length}`,
      movementNo: `MV-${String(existing.length + 1).padStart(6, "0")}`,
      quantityBase: baseQuantity,
      value: multiplyPaise(num(movement.unitCost), baseQuantity),
      status: "posted",
      createdAt: new Date().toISOString(),
    };
    await this.docs.put(
      "inventory.movements",
      str(posted.id),
      posted,
      this.columns(posted),
    );
    return posted;
  }

  // ── counter sale (PDF 2 §5, ported from sales-services) ───────────────────

  async counterSale(request: Json, scope: Scope, user?: SessionUser): Promise<Row> {
    const companyId = scope.companyId;
    const branchId = scope.branchId;
    if (!companyId || !branchId)
      throw new Error("Select a company and branch to bill");
    if (!user) throw new Error("Sign in to bill at the counter");
    const permittedBranchIds =
      user.branchAccess.length > 0 ? user.branchAccess : await this.allBranchIds();
    if (!permittedBranchIds.includes(branchId))
      throw new Error("Outside the current organization scope: branch not permitted");
    const lines = request.lines as Json[] | undefined;
    if (!lines || lines.length === 0) throw new Error("Add at least one line to the bill");
    const branch = await this.prisma.branch.findUnique({ where: { id: branchId } });
    const company = await this.prisma.company.findUnique({ where: { id: companyId } });
    if (!branch || !company) throw new Error("Branch or company not found");

    const customers = await this.docs.all("sales.customers");
    const customer = request.customerId
      ? customers.find((item) => item.id === request.customerId)
      : customers.find((item) => item.id === "customer-walk-in");
    if (!customer) throw new Error("Customer not found");

    const maxDiscountPct = user.maxDiscountPct;
    const cap = maxDiscountPct ?? Infinity;
    const companyStateCode = str(company.gstin).slice(0, 2) || "32";
    const supplyType =
      companyStateCode === str(customer.stateCode) ? "intra-state" : "inter-state";

    const ctx = this.ctx();
    const variants = await ctx.variants();
    const products = await ctx.products();
    const taxRates = await ctx.taxRates();
    const priceLists = await ctx.priceLists();
    const priceEntries = await ctx.priceEntries();

    const rows: Array<{ input: Json; variant: Row; product: Row; line: Row }> = [];
    for (const input of lines) {
      if (num(input.quantity) <= 0) throw new Error("Quantity must be positive");
      const variant = variants.find((item) => item.id === input.variantId);
      if (!variant) throw new Error(`Variant not found: ${str(input.variantId)}`);
      const product = products.find((item) => item.id === variant.productId);
      if (!product) throw new Error(`Product not found for ${str(input.variantId)}`);
      if (product.trackBatch && !input.batchId)
        throw new Error(`A shade batch is required for ${str(product.name)}`);
      const discountType = str(input.discountType ?? "percent");
      const discountValue = num(input.discountValue ?? 0);
      if (discountType === "percent" && discountValue > cap)
        throw unprocessable(`Discount exceeds your ${maxDiscountPct}% limit`);
      const entry =
        priceEntries.find(
          (item) =>
            item.variantId === variant.id && item.priceListId === customer.priceListId,
        ) ??
        priceEntries.find(
          (item) => item.variantId === variant.id && item.priceListId === "price-list-retail",
        );
      const rate = input.rate ?? entry?.price;
      if (rate === undefined) throw new Error(`No price entry for ${str(product.name)}`);
      const taxRate = taxRates.find((item) => item.id === product.taxId);
      if (!taxRate) throw new Error(`Tax rate not found for ${str(product.name)}`);
      const priceListRow = priceLists.find((item) => item.id === customer.priceListId);
      const unit = str(input.unit || product.saleUnit);
      const conversions = (product.unitConversions as UnitConversions | undefined) ?? [];
      const stockBase = str(conversions[0]?.baseUnit ?? unit);
      const baseQuantity = convertInventoryQuantity(
        num(input.quantity),
        unit,
        stockBase,
        conversions,
      );
      const line = this.calculateLine(
        {
          variantId: str(variant.id),
          description: str(product.name),
          hsnCode: str(product.hsnCode),
          quantity: num(input.quantity),
          unit,
          baseQuantity,
          rate: num(rate),
          priceListSource: str(customer.priceListId),
          discountType: discountType as "percent" | "amount",
          discountValue,
          taxRate: taxRate as Row,
          taxInclusive: Boolean(priceListRow?.taxInclusive),
          taxId: str(product.taxId),
          costAtSale: num(variant.costPrice),
        },
        supplyType,
      );
      rows.push({ input: input as Json, variant, product, line });
    }
    const totals = this.calculateDocument(rows.map((row) => row.line));

    const mode = str(request.paymentMode);
    const received = num(request.amountReceived ?? 0);
    if (mode === "credit" && received !== 0)
      throw new Error("A credit sale cannot receive payment at the counter");
    if (!request.customerId && mode === "credit")
      throw new Error("Walk-in sales must be paid in full");
    if (received > num(totals.grandTotal))
      throw new Error("Amount received exceeds the bill total");
    if (
      (mode === "upi" || mode === "card") &&
      received > 0 &&
      !str(request.reference).trim()
    )
      throw new Error("A UTR or approval reference is required for this payment mode");

    const sequenceId = `invoice:${companyId}`;
    const next = await this.nextSequence(sequenceId);
    const invoiceNo = `TP/26-27/${String(next).padStart(5, "0")}`;

    const paidAmount = Math.min(received, num(totals.grandTotal));
    const balanceAmount = num(totals.grandTotal) - paidAmount;
    if (!request.customerId && paidAmount < num(totals.grandTotal))
      throw new Error("Walk-in sales must be paid in full");
    const existingInvoices = await this.docs.all("sales.invoices");
    const invoice: Json = {
      id: `invoice-counter-${Date.now()}-${existingInvoices.length}`,
      invoiceNo,
      companyId,
      branchId,
      customerId: str(customer.id),
      challanIds: [],
      invoiceType: request.customerId ? "tax-invoice" : "cash-memo",
      supplyType,
      placeOfSupply: customer.stateCode,
      status: "posted",
      paymentStatus:
        paidAmount >= num(totals.grandTotal)
          ? "paid"
          : paidAmount > 0
            ? "partial"
            : "unpaid",
      dueDate: new Date(Date.now() + num(customer.creditDays) * 86400000).toISOString(),
      lines: rows.map((row) => row.line),
      totals,
      paidAmount,
      balanceAmount,
      einvoice: { status: "not-applicable" },
      ewayBill: { status: "not-applicable" },
      terms:
        mode === "credit"
          ? `Credit sale — payment due in ${str(customer.creditDays)} days`
          : "Counter sale",
      notes: request.notes,
      createdBy: user.id,
      postedAt: new Date().toISOString(),
    };

    // Stock OUT per line from the branch's main (sellable) location.
    const movementCount = (await this.docs.all("inventory.movements")).length;
    for (const [index, { input, variant, product, line }] of rows.entries()) {
      const settingsRows = await this.docs.all("inventory.settings");
      const settings = settingsRows.find((item) => item.companyId === companyId);
      const baseQty = num(line.baseQuantity);
      const balance = await this.balanceFor(
        str(variant.id),
        `${branchId}-main`,
        typeof input.batchId === "string" ? input.batchId : undefined,
      );
      if (num(balance.available) < baseQty && !settings?.allowNegativeStock)
        throw new Error("Negative stock is blocked for this company");
      if (product.trackBatch && !input.batchId)
        throw new Error("A batch is required for this product");
      const movement: Json = {
        id: `movement-${Date.now()}-${movementCount + index}`,
        movementNo: `MV-${String(movementCount + index + 1).padStart(6, "0")}`,
        movementType: "SALE",
        variantId: variant.id,
        ...(input.batchId ? { batchId: input.batchId } : {}),
        fromLocationId: `${branchId}-main`,
        quantityBase: baseQty,
        enteredQuantity: num(input.quantity),
        enteredUnit: str(input.unit || product.saleUnit),
        unitCost: num(variant.costPrice),
        value: multiplyPaise(num(variant.costPrice), baseQty),
        referenceType: "invoice",
        referenceId: invoice.id,
        notes: `Counter sale ${invoiceNo}`,
        createdBy: user.id,
        companyId,
        branchId,
        status: "posted",
        createdAt: new Date().toISOString(),
      };
      await this.docs.put(
        "inventory.movements",
        str(movement.id),
        movement,
        this.columns(movement),
      );
    }

    await this.setSequence(sequenceId, next + 1);
    await this.docs.put(
      "sales.invoices",
      str(invoice.id),
      invoice,
      this.columns(invoice),
      { prepend: true },
    );
    if (paidAmount > 0) {
      const payment: Json = {
        id: `payment-counter-${Date.now()}`,
        invoiceId: invoice.id,
        amount: paidAmount,
        mode: mode === "credit" ? "cash" : mode,
        ...(request.reference ? { reference: request.reference } : {}),
        receivedAt: new Date().toISOString(),
      };
      await this.docs.put(
        "sales.payments",
        str(payment.id),
        payment,
        { companyId, branchId, divisionId: null, status: null },
      );
    }
    return invoice;
  }

  private async nextSequence(id: string): Promise<number> {
    const row = await this.prisma.sequence.findUnique({ where: { id } });
    return row?.value ?? 1;
  }

  private async setSequence(id: string, value: number): Promise<void> {
    await this.prisma.sequence.upsert({
      where: { id },
      update: { value },
      create: { id, value },
    });
  }

  private async allBranchIds(): Promise<string[]> {
    const branches = await this.prisma.branch.findMany({ select: { id: true } });
    return branches.map((branch) => branch.id);
  }

  // ── sales-tax engine (ported) ─────────────────────────────────────────────

  private calculateLine(
    input: {
      variantId: string;
      description: string;
      hsnCode: string;
      quantity: number;
      unit: string;
      baseQuantity: number;
      rate: number;
      priceListSource: string;
      discountType: "percent" | "amount";
      discountValue: number;
      taxRate: Row;
      taxInclusive: boolean;
      taxId: string;
      costAtSale?: number;
    },
    supplyType: "intra-state" | "inter-state",
  ): Row {
    const gross = multiplyPaise(input.rate, input.quantity);
    const lineDiscount =
      input.discountType === "percent"
        ? percentOf(gross, input.discountValue)
        : input.discountValue;
    const afterDiscount = Math.max(0, gross - lineDiscount);
    const taxPercent = num(input.taxRate.gstPercent) + num(input.taxRate.cessPercent);
    const taxable = input.taxInclusive
      ? Math.round(afterDiscount / (1 + taxPercent / 100))
      : afterDiscount;
    const tax = input.taxInclusive
      ? afterDiscount - taxable
      : percentOf(taxable, taxPercent);
    const cess = percentOf(taxable, num(input.taxRate.cessPercent));
    const gst = tax - cess;
    const half = Math.round(gst / 2);
    return {
      variantId: input.variantId,
      description: input.description,
      hsnCode: input.hsnCode,
      quantity: input.quantity,
      unit: input.unit,
      baseQuantity: input.baseQuantity,
      rate: input.rate,
      priceListSource: input.priceListSource,
      discountType: input.discountType,
      discountValue: input.discountValue,
      taxableValue: taxable,
      taxId: input.taxId,
      cgst: supplyType === "intra-state" ? half : 0,
      sgst: supplyType === "intra-state" ? gst - half : 0,
      igst: supplyType === "inter-state" ? gst : 0,
      cess,
      lineTotal: taxable + gst + cess,
      ...(input.costAtSale === undefined
        ? {}
        : {
            costAtSale: input.costAtSale,
            marginValue: taxable - multiplyPaise(input.costAtSale, input.quantity),
          }),
    };
  }

  private calculateDocument(lines: Row[]): Row {
    const sum = (pick: (line: Row) => number) =>
      lines.reduce((total, line) => total + pick(line), 0);
    const lineDiscount = (
      gross: number,
      type: string,
      value: number,
    ): number => (type === "percent" ? percentOf(gross, value) : value);
    const subtotal = sum((line) => multiplyPaise(num(line.rate), num(line.quantity)));
    const lineDiscounts = sum((line) =>
      lineDiscount(
        multiplyPaise(num(line.rate), num(line.quantity)),
        str(line.discountType),
        num(line.discountValue),
      ),
    );
    const taxableValue = Math.max(0, sum((line) => num(line.taxableValue)));
    const cgst = sum((line) => num(line.cgst));
    const sgst = sum((line) => num(line.sgst));
    const igst = sum((line) => num(line.igst));
    const cess = sum((line) => num(line.cess));
    const beforeRound = taxableValue + cgst + sgst + igst + cess;
    const grandTotal = Math.round(beforeRound / 100) * 100;
    return {
      subtotal,
      discount: lineDiscounts,
      taxableValue,
      cgst,
      sgst,
      igst,
      cess,
      roundOff: grandTotal - beforeRound,
      grandTotal,
      amountInWords: this.amountInWords(grandTotal),
    };
  }

  private amountInWords(amount: number): string {
    const ones = [
      "zero","one","two","three","four","five","six","seven","eight","nine","ten",
      "eleven","twelve","thirteen","fourteen","fifteen","sixteen","seventeen","eighteen","nineteen",
    ];
    const tens = ["","","twenty","thirty","forty","fifty","sixty","seventy","eighty","ninety"];
    const underHundred = (value: number): string =>
      value < 20
        ? (ones[value] ?? "")
        : `${tens[Math.floor(value / 10)]} ${value % 10 ? ones[value % 10] : ""}`.trim();
    const underThousand = (value: number): string =>
      value < 100
        ? underHundred(value)
        : `${ones[Math.floor(value / 100)]} hundred${value % 100 ? ` ${underHundred(value % 100)}` : ""}`;
    const rounded = Math.round(amount / 100);
    if (rounded === 0) return "Zero rupees only";
    const crore = Math.floor(rounded / 10000000);
    const lakh = Math.floor((rounded % 10000000) / 100000);
    const thousand = Math.floor((rounded % 100000) / 1000);
    const rest = rounded % 1000;
    const chunks = [
      crore ? `${underThousand(crore)} crore` : "",
      lakh ? `${underThousand(lakh)} lakh` : "",
      thousand ? `${underThousand(thousand)} thousand` : "",
      rest ? underThousand(rest) : "",
    ].filter(Boolean);
    return `${chunks.join(" ")} rupees only`;
  }

  // ── showcase products (dev) ───────────────────────────────────────────────

  private async showcase(
    params: ListQueryParsed,
    scope: Scope,
    stored: Row[],
  ): Promise<ListResult<Row>> {
    let rows = stored.filter((row) => showcaseInScope(row, scope));
    const query = params.search?.trim().toLowerCase();
    if (query)
      rows = rows.filter((row) =>
        `${str(row.name)} ${str(row.sku)} ${str(row.brand)}`
          .toLowerCase()
          .includes(query),
      );
    if (params.sort) {
      const { id, desc } = params.sort;
      rows = [...rows].sort((a, b) => {
        const first = a[id];
        const second = b[id];
        const comparison =
          typeof first === "number" && typeof second === "number"
            ? first - second
            : String(first ?? "").localeCompare(String(second ?? ""));
        return desc ? -comparison : comparison;
      });
    }
    const offset = (Math.max(1, params.page) - 1) * Math.max(1, params.pageSize);
    return {
      rows: rows.slice(offset, offset + Math.max(1, params.pageSize)),
      page: Math.max(1, params.page),
      pageSize: Math.max(1, params.pageSize),
      total: rows.length,
    };
  }

  // ── dashboard snapshot (ported from mock-services) ────────────────────────

  async snapshot(scope: Scope): Promise<Row> {
    const companyId =
      scope.companyId && scope.allowedCompanyIds.includes(scope.companyId)
        ? scope.companyId
        : null;
    const branchId =
      scope.branchId && scope.allowedBranchIds.includes(scope.branchId)
        ? scope.branchId
        : null;
    const seed = [
      companyId,
      branchId,
      scope.divisionId,
      ...[...scope.allowedCompanyIds].sort(),
      ...[...scope.allowedBranchIds].sort(),
    ]
      .filter(Boolean)
      .join(":") || "group";
    const hash = [...seed].reduce((sum, char) => sum + char.charCodeAt(0), 0);
    const factor = 0.86 + (hash % 31) / 100;
    const months = ["Nov", "Dec", "Jan", "Feb", "Mar", "Apr"];
    const rupees = (value: number) => Math.round(value * factor) * 100;
    const { low: lowStock, out: outOfStock } = await this.stockAlertSummary(
      companyId,
      branchId,
    );
    const constants = (await this.docs.all("dashboard.constants"))[0] ?? {
      activity: [],
      months,
    };
    return {
      sales: rupees(1842500),
      receivables: rupees(968400),
      payables: rupees(642800),
      stockValue: rupees(8235000),
      lowStock,
      outOfStock,
      chart: months.map((month, index) => ({
        month,
        income: rupees(1260000 + index * 112000 + (hash % 37000)),
        expense: rupees(792000 + index * 65000 + (hash % 19000)),
      })),
      activity: (constants as Row).activity ?? [],
    };
  }

  // ── settings ──────────────────────────────────────────────────────────────

  async settings(resource: string, scope: Scope): Promise<Row> {
    const rows = await this.docs.all(resource);
    if (resource === "accounts.settings") return rows[0] ?? {};
    const match =
      rows.find((item) => item.companyId === scope.companyId) ?? rows[0];
    return match ?? {};
  }

  // ── reports (ported from reporting-service) ───────────────────────────────

  async runReport(id: string, params: Row): Promise<Row> {
    const definitions = await this.docs.all("reporting.definitions");
    const def = definitions.find((item) => item.id === id);
    if (!def) throw notFound(`Unknown report: ${id}`);
    let rows: Row[] = [];
    if (def.dataset === "salesDocuments") {
      const invoices = await this.docs.all("sales.invoices");
      rows = invoices
        .filter((x) => x.status === "posted")
        .map((x) => ({
          invoiceNo: x.invoiceNo,
          customerId: x.customerId,
          total: (x.totals as Row)?.grandTotal,
          status: x.status,
        }));
    }
    if (def.dataset === "openItems") {
      const openItems = await this.docs.all("accounts.open-items");
      rows = openItems.map((x) => ({
        documentNo: x.documentNo,
        partyId: x.partyId,
        outstanding: x.outstandingAmount,
        dueDate: x.dueDate,
      }));
    }
    if (def.dataset === "receipts") {
      const receipts = await this.docs.all("accounts.receipts");
      rows = receipts
        .filter((x) => x.status === "posted")
        .map((x) => ({
          receiptNo: x.receiptNo,
          customerId: x.customerId,
          amount: x.amount,
          mode: x.mode,
        }));
    }
    if (params.search)
      rows = rows.filter((x) =>
        JSON.stringify(x).toLowerCase().includes(String(params.search).toLowerCase()),
      );
    const totals: Row = {};
    const columns = (def.columns as Row[]) ?? [];
    for (const column of columns.filter(
      (x) => x.type === "money" || x.type === "number",
    ))
      totals[str(column.id)] = rows.reduce(
        (s, r) => s + Number(r[str(column.id)] ?? 0),
        0,
      );
    return {
      rows,
      totals,
      chartSeries: rows.slice(0, 12),
      appliedFilters: params,
      scopeSummary: params.companyId
        ? `Company ${params.companyId}`
        : "Permitted scope",
      generatedAt: "2026-10-23T10:00:00+05:30",
      warnings: [
        "Management information only; not statutory accounts or GST returns.",
      ],
    };
  }

  // ── bulk price adjustment (ported from prices.ts) ─────────────────────────

  async previewBulkAdjustment(request: Row, scope: Scope): Promise<Row> {
    const ctx = this.ctx();
    const priceLists = await ctx.priceLists();
    if (!priceLists.some((list) => list.id === request.priceListId))
      throw new Error("Price list not found.");
    if (!Number.isFinite(num(request.amount)))
      throw new Error("Price adjustment amount must be finite.");
    const variants = await ctx.variants();
    const products = await ctx.products();
    const priceEntries = await ctx.priceEntries();
    const wantedVariants = Array.isArray(request.variantIds)
      ? new Set(request.variantIds as string[])
      : null;
    const rows: Row[] = [];
    const warnings: string[] = [];
    const eligible = priceEntries
      .filter((entry) => entry.priceListId === request.priceListId)
      .filter((entry) => !wantedVariants || wantedVariants.has(str(entry.variantId)));
    for (const entry of eligible) {
      if (!(await priceEntryInScope(entry, scope, ctx))) continue;
      const variant = variants.find((item) => item.id === entry.variantId);
      const product = variant
        ? products.find((item) => item.id === variant.productId)
        : undefined;
      if (!variant || !product) continue;
      const before = num(entry.price);
      const raw =
        request.adjustmentType === "percentage"
          ? before * (1 + num(request.amount) / 100)
          : before + num(request.amount);
      const after = Math.max(0, Math.round(raw));
      const marginPercent =
        after > 0 ? ((after - num(variant.costPrice)) / after) * 100 : -100;
      const marginWarning =
        after <= num(variant.costPrice)
          ? "Adjusted price is at or below cost."
          : marginPercent < 10
            ? "Adjusted margin is below 10%."
            : null;
      if (marginWarning) warnings.push(`${str(variant.sku)}: ${marginWarning}`);
      rows.push({
        variantId: entry.variantId,
        priceListId: entry.priceListId,
        productId: product.id,
        sku: variant.sku,
        before,
        after,
        costPrice: variant.costPrice,
        marginPercent: Math.round(marginPercent * 100) / 100,
        marginWarning,
      });
    }
    return {
      token: `price-preview-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      request,
      rows,
      warnings: [...new Set(warnings)],
    };
  }

  async confirmBulkAdjustment(preview: Row, scope: Scope): Promise<Row> {
    const ctx = this.ctx();
    const priceLists = await ctx.priceLists();
    const request = preview.request as Row;
    if (!priceLists.some((list) => list.id === request.priceListId))
      throw new Error("Price list not found.");
    if (!Number.isFinite(num(request.amount)))
      throw new Error("Price adjustment amount must be finite.");
    const updatedRows: Row[] = [];
    for (const row of (preview.rows as Row[]) ?? []) {
      const docKey = `${str(row.variantId)}|${str(row.priceListId)}`;
      const current = await this.docs.byKey("catalog.prices", docKey);
      if (!current)
        throw new Error(
          `Price entry ${str(row.variantId)}/${str(row.priceListId)} no longer exists.`,
        );
      if (!(await priceEntryInScope(current, scope, ctx)))
        throw new Error("Price entry is outside the current organization scope.");
      const updated: Row = {
        ...current,
        price: row.after,
        changedBy: request.changedBy ?? current.changedBy,
        reason: request.reason ?? "Bulk price adjustment",
      };
      await this.docs.put("catalog.prices", docKey, updated, this.columns(updated));
      updatedRows.push(updated);
    }
    return {
      committed: true,
      rows: updatedRows,
      warnings: (preview.warnings as string[]) ?? [],
    };
  }
}

export function convertInventoryQuantity(
  quantity: number,
  fromUnit: string,
  baseUnit: string,
  conversions: { baseUnit: string; alternateUnits: { unit: string; factorToBase: number }[] }[],
): number {
  if (fromUnit === baseUnit) return quantity;
  const group = conversions.find(
    (conversion) =>
      conversion.baseUnit === baseUnit ||
      conversion.alternateUnits.some((unit) => unit.unit === fromUnit),
  );
  const factor = group?.alternateUnits.find(
    (unit) => unit.unit === fromUnit,
  )?.factorToBase;
  if (!factor || factor <= 0)
    throw new Error(`No valid conversion from ${fromUnit} to ${baseUnit}`);
  return quantity * factor;
}

// re-export for the controller's rowInScope usage
export { rowInScope, HttpStatus };
