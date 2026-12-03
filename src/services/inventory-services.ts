import { multiplyPaise } from "@/lib/money";
import { mockDelay } from "@/services/mock-latency";
import { pageOf } from "@/services/mock-list";
import { branches, companies, divisions } from "@/mocks/seed";
import { productMasterSeed } from "@/mocks/product-master-seed";
import type { Branch } from "@/types/domain";
import type { Scope } from "@/services/ports";
import type { Variant } from "@/types/product-master";
import type {
  InventoryListParams,
  InventorySeedData,
  Location,
  StockBalance,
  StockBatch,
  StockMovement,
  StockPostingRequest,
} from "@/types/inventory";

const wait = () => mockDelay(220, 220);
const clone = <T>(value: T): T => structuredClone(value);
const today = new Date("2026-10-23T00:00:00.000Z");

/** Default stock locations every branch gets on creation (PDF 1 §3). */
export function defaultLocationsFor(branch: Branch): Location[] {
  return [
    {
      id: `${branch.id}-main`,
      companyId: branch.companyId,
      branchId: branch.id,
      name: `${branch.name} Main Store`,
      code: `${branch.id.slice(-4).toUpperCase()}-MAIN`,
      type: "warehouse" as const,
      isSellable: true,
      allowNegativeStock: false,
      status: "active" as const,
    },
    {
      id: `${branch.id}-damaged`,
      companyId: branch.companyId,
      branchId: branch.id,
      name: `${branch.name} Damaged Bay`,
      code: `${branch.id.slice(-4).toUpperCase()}-DMG`,
      type: "damaged-bay" as const,
      isSellable: false,
      allowNegativeStock: false,
      status: "active" as const,
    },
    {
      id: `${branch.id}-transit`,
      companyId: branch.companyId,
      branchId: branch.id,
      name: `${branch.name} In Transit`,
      code: `${branch.id.slice(-4).toUpperCase()}-TRANSIT`,
      type: "transit" as const,
      isSellable: false,
      allowNegativeStock: false,
      status: "active" as const,
    },
  ];
}

function locations(): Location[] {
  return branches.flatMap((branch) => defaultLocationsFor(branch));
}

function seedData(): InventorySeedData {
  const seededLocations = locations();
  const mainLocations = seededLocations.filter(
    (location) => location.type === "warehouse",
  );
  const movements: StockMovement[] = [];
  const batches: StockBatch[] = [];
  const costByVariant = new Map(
    productMasterSeed.variants.map((variant) => [
      variant.id,
      variant.costPrice,
    ]),
  );
  productMasterSeed.variants.forEach((variant, index) => {
    // One shade lot per batch-tracked variant (tiles, paints). Serials are cut
    // from the TP One scope (PDF 2 §4); shade/batch tracking stays for tiles.
    const batchProduct = productMasterSeed.products.find(
      (item) => item.id === variant.productId,
    );
    const batchId =
      batchProduct?.trackBatch === true ? `batch-${variant.id}-a` : undefined;
    if (batchId)
      batches.push({
        id: batchId,
        variantId: variant.id,
        batchNo: `B-${String(index + 1).padStart(5, "0")}`,
        shadeCode:
          typeof variant.attributeValues["attr-tile-shade"] === "string"
            ? (variant.attributeValues["attr-tile-shade"] as string)
            : undefined,
        lotNo: `LOT-${index % 30}`,
        receivedDate: new Date(
          today.getTime() - (index % 100) * 86400000,
        ).toISOString(),
        expiryDate:
          index % 17 === 0
            ? new Date(today.getTime() + 18 * 86400000).toISOString()
            : null,
        supplierRef: "DEMO-SUPPLIER",
        costPerBaseUnit: costByVariant.get(variant.id) ?? 0,
        status: "active",
      });
    // Every branch keeps stock of every variant, so the counter in any branch
    // (KLP/SBY/CLT) can demo a sale without an inter-branch transfer first.
    mainLocations.forEach((location, locationIndex) => {
      const quantity = 20 + ((index + locationIndex) % 180);
      movements.push({
        id: `movement-opening-${index}-${locationIndex}`,
        movementNo: `OP-${String(index * mainLocations.length + locationIndex + 1).padStart(6, "0")}`,
        movementType: "OPENING",
        variantId: variant.id,
        ...(batchId ? { batchId } : {}),
        toLocationId: location.id,
        quantityBase: quantity,
        enteredQuantity: quantity,
        enteredUnit: "pcs",
        unitCost: costByVariant.get(variant.id) ?? 0,
        value: multiplyPaise(costByVariant.get(variant.id) ?? 0, quantity),
        createdBy: "user-01",
        createdAt: new Date(
          today.getTime() - 90 * 86400000 + (index % 90) * 86400000,
        ).toISOString(),
        companyId: location.companyId,
        branchId: location.branchId,
        status: "posted",
      });
      movements.push({
        id: `movement-receipt-${index}-${locationIndex}`,
        movementNo: `RC-${String(index * mainLocations.length + locationIndex + 1).padStart(6, "0")}`,
        movementType: "RECEIPT",
        variantId: variant.id,
        ...(batchId ? { batchId } : {}),
        toLocationId: location.id,
        quantityBase: 10,
        enteredQuantity: 10,
        enteredUnit: "pcs",
        unitCost: costByVariant.get(variant.id) ?? 0,
        value: multiplyPaise(costByVariant.get(variant.id) ?? 0, 10),
        createdBy: "user-02",
        createdAt: new Date(
          today.getTime() - 30 * 86400000 + (index % 30) * 86400000,
        ).toISOString(),
        companyId: location.companyId,
        branchId: location.branchId,
        status: "posted",
      });
    });
  });
  return {
    locations: seededLocations,
    batches,
    serials: [],
    movements,
    reservations: [],
    transfers: [],
    adjustments: [],
    counts: [],
    reorderRules: productMasterSeed.variants.flatMap((variant, index) =>
      mainLocations.map((location, locationIndex) => ({
        id: `reorder-${variant.id}-${location.id}`,
        variantId: variant.id,
        locationId: location.id,
        branchId: location.branchId,
        minQty: 10,
        // Varied thresholds so the demo shows a realistic In/Low mix (PDF 2 §4).
        reorderLevel: 30 + ((index + locationIndex) % 4) * 10,
        maxQty: 120,
        leadTimeDays: 7,
        preferredSupplier: "Demo Supplier",
      })),
    ),
    settings: companies.map((company) => ({
      companyId: company.id,
      method: "weighted-average" as const,
      allowNegativeStock: false,
      adjustmentApprovalThreshold: 5000000,
      nearExpiryDays: 30,
    })),
  };
}

export const inventorySeed: InventorySeedData = seedData();

/** Purchase threshold (PDF 2 §4) per variant × location, from the reorder rules. */
const thresholdByVariantLocation = new Map(
  inventorySeed.reorderRules.map((rule) => [
    `${rule.variantId}|${rule.locationId}`,
    rule.reorderLevel,
  ]),
);

export function purchaseThresholdFor(
  variantId: string,
  locationId?: string,
): number | undefined {
  return thresholdByVariantLocation.get(`${variantId}|${locationId ?? ""}`);
}

export function updatePurchaseThreshold(
  variantId: string,
  locationId: string,
  purchaseThreshold: number,
) {
  thresholdByVariantLocation.set(
    `${variantId}|${locationId}`,
    purchaseThreshold,
  );
}

/** Low/out counts for sellable locations in scope — the dashboard stock alert. */
export function stockAlertSummary(
  companyId: string | null,
  branchId: string | null,
): { low: number; out: number } {
  const totals = ledgerTotals();
  let low = 0;
  let out = 0;
  for (const location of inventorySeed.locations) {
    if (!location.isSellable) continue;
    if (companyId && location.companyId !== companyId) continue;
    if (branchId && location.branchId !== branchId) continue;
    for (const variant of productMasterSeed.variants) {
      const onHand = totals.get(`${variant.id}|${location.id}`)?.onHand ?? 0;
      if (onHand <= 0) out += 1;
      else if (
        onHand <= (purchaseThresholdFor(variant.id, location.id) ?? Infinity)
      )
        low += 1;
    }
  }
  return { low, out };
}

export function convertInventoryQuantity(
  quantity: number,
  fromUnit: string,
  baseUnit: string,
  conversions: {
    baseUnit: string;
    alternateUnits: { unit: string; factorToBase: number }[];
  }[],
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

function scopeMatches(
  item: { companyId?: string; branchId?: string; variantId?: string },
  params: InventoryListParams,
) {
  if (
    params.companyId &&
    item.companyId &&
    item.companyId !== params.companyId &&
    !params.allowedCompanyIds?.includes(item.companyId)
  )
    return false;
  if (params.branchId && item.branchId && item.branchId !== params.branchId)
    return false;
  return true;
}

const paginate = <T extends object>(rows: T[], params: InventoryListParams) =>
  pageOf(rows, params);

/**
 * On-hand quantity and value per variant and location, from one pass over the
 * ledger. Same result as `balanceFor` for each pair, without rescanning the
 * ledger for every one of them.
 */
function ledgerTotals() {
  const totals = new Map<
    string,
    {
      onHand: number;
      inQty: number;
      outQty: number;
      value: number;
      lastMovementAt?: string;
    }
  >();
  const add = (movement: StockMovement, locationId: string, sign: 1 | -1) => {
    const key = `${movement.variantId}|${locationId}`;
    const total = totals.get(key) ?? {
      onHand: 0,
      inQty: 0,
      outQty: 0,
      value: 0,
    };
    total.onHand += sign * movement.quantityBase;
    if (sign === 1) total.inQty += movement.quantityBase;
    else total.outQty += movement.quantityBase;
    total.value += sign * movement.value;
    total.lastMovementAt = movement.createdAt;
    totals.set(key, total);
  };
  for (const movement of inventorySeed.movements) {
    // In and out of the same location: no effect, as in balanceFor.
    if (movement.toLocationId === movement.fromLocationId) continue;
    if (movement.toLocationId) add(movement, movement.toLocationId, 1);
    if (movement.fromLocationId) add(movement, movement.fromLocationId, -1);
  }
  return totals;
}

export class StockPostingService {
  async post(request: StockPostingRequest): Promise<StockMovement> {
    const movement = request.movement;
    const settings = inventorySeed.settings.find(
      (item) => item.companyId === movement.companyId,
    );
    const baseQuantity =
      request.conversion && request.conversion.length
        ? convertInventoryQuantity(
            movement.enteredQuantity,
            movement.enteredUnit,
            request.conversion[0]!.baseUnit,
            request.conversion,
          )
        : movement.quantityBase;
    const balance = stockService.balanceFor(
      movement.variantId,
      movement.fromLocationId,
      movement.batchId,
    );
    // A location may opt in to negative stock even when the company forbids it
    // for the rest of its locations (PDF 1 §3: "Allow negative stock" flag).
    const fromLocation = movement.fromLocationId
      ? inventorySeed.locations.find(
          (item) => item.id === movement.fromLocationId,
        )
      : undefined;
    const outbound =
      [
        "ISSUE",
        "SALE",
        "PURCHASE_RETURN",
        "TRANSFER_OUT",
        "ADJUSTMENT_LOSS",
        "DAMAGE",
        "BREAKAGE",
      ].includes(movement.movementType) ||
      (movement.movementType === "REVERSAL" && !!movement.fromLocationId);
    if (
      outbound &&
      balance.available < baseQuantity &&
      !settings?.allowNegativeStock &&
      !fromLocation?.allowNegativeStock
    )
      throw new Error("Negative stock is blocked for this company");
    if (request.trackBatch && !movement.batchId)
      throw new Error("A batch is required for this product");
    if (
      request.trackSerial &&
      (!movement.serialIds ||
        movement.serialIds.length !== Math.round(movement.enteredQuantity))
    )
      throw new Error("Serial numbers are required for this movement");
    const posted: StockMovement = {
      ...clone(movement),
      id: `movement-${Date.now()}-${inventorySeed.movements.length}`,
      movementNo: `MV-${String(inventorySeed.movements.length + 1).padStart(6, "0")}`,
      quantityBase: baseQuantity,
      value: multiplyPaise(movement.unitCost, baseQuantity),
      status: "posted",
      createdAt: new Date().toISOString(),
    };
    inventorySeed.movements.push(posted);
    return clone(posted);
  }

  async reverse(
    movementId: string,
    reason: string,
    createdBy: string,
  ): Promise<StockMovement> {
    const original = inventorySeed.movements.find(
      (movement) => movement.id === movementId,
    );
    if (!original || original.status === "reversed")
      throw new Error("Only a posted movement can be reversed");
    const reversible = Object.fromEntries(
      Object.entries(original).filter(
        ([key]) =>
          !["id", "movementNo", "value", "status", "createdAt"].includes(key),
      ),
    ) as Omit<
      StockMovement,
      "id" | "movementNo" | "value" | "status" | "createdAt"
    >;
    const { fromLocationId, toLocationId, ...rest } = reversible;
    // Mark the original only after the reversal posts, so a failed post leaves it untouched.
    const reversal = await this.post({
      movement: {
        ...rest,
        ...(toLocationId ? { fromLocationId: toLocationId } : {}),
        ...(fromLocationId ? { toLocationId: fromLocationId } : {}),
        movementType: "REVERSAL",
        notes: reason,
        createdBy,
      },
    });
    original.status = "reversed";
    return reversal;
  }

  postSale(movement: StockPostingRequest) {
    return this.post({
      ...movement,
      movement: { ...movement.movement, movementType: "SALE" },
    });
  }
  postSaleReturn(movement: StockPostingRequest) {
    return this.post({
      ...movement,
      movement: { ...movement.movement, movementType: "SALE_RETURN" },
    });
  }
  postGoodsReceipt(movement: StockPostingRequest) {
    return this.post({
      ...movement,
      movement: { ...movement.movement, movementType: "RECEIPT" },
    });
  }
  postPurchaseReturn(movement: StockPostingRequest) {
    return this.post({
      ...movement,
      movement: { ...movement.movement, movementType: "PURCHASE_RETURN" },
    });
  }
}

export const stockPostingService = new StockPostingService();

export const stockService = {
  balanceFor(
    variantId: string,
    locationId?: string,
    batchId?: string,
  ): StockBalance {
    // The ledger is append-only: a reversed movement still counts, and its
    // REVERSAL entry (locations swapped) cancels it out.
    const inScope = (location?: string) =>
      location !== undefined && (!locationId || location === locationId);
    const direction = (movement: StockMovement) =>
      (inScope(movement.toLocationId) ? 1 : 0) -
      (inScope(movement.fromLocationId) ? 1 : 0);
    const movements = inventorySeed.movements.filter(
      (movement) =>
        movement.variantId === variantId &&
        (!batchId || movement.batchId === batchId) &&
        direction(movement) !== 0,
    );
    const onHand = movements.reduce(
      (total, movement) => total + direction(movement) * movement.quantityBase,
      0,
    );
    const inQty = movements
      .filter((movement) => direction(movement) > 0)
      .reduce((total, movement) => total + movement.quantityBase, 0);
    const outQty = movements
      .filter((movement) => direction(movement) < 0)
      .reduce((total, movement) => total + movement.quantityBase, 0);
    const latest = movements.at(-1);
    return {
      variantId,
      ...(batchId ? { batchId } : {}),
      locationId: locationId ?? "all",
      onHand,
      inQty,
      outQty,
      purchaseThreshold: purchaseThresholdFor(variantId, locationId),
      reserved: 0,
      available: onHand,
      inTransit: 0,
      valueAtCost: movements.reduce(
        (total, movement) => total + direction(movement) * movement.value,
        0,
      ),
      ...(latest ? { lastMovementAt: latest.createdAt } : {}),
    };
  },
  async balances(params: InventoryListParams) {
    await wait();
    const rows: StockBalance[] = [];
    const locationsInScope = inventorySeed.locations.filter(
      (location) =>
        scopeMatches(location, params) &&
        (!params.locationId || location.id === params.locationId),
    );
    const productNames = new Map(
      productMasterSeed.products.map((product) => [product.id, product.name]),
    );
    const totals = ledgerTotals();
    for (const variant of productMasterSeed.variants)
      for (const location of locationsInScope) {
        const total = totals.get(`${variant.id}|${location.id}`);
        const onHand = total?.onHand ?? 0;
        if (onHand || params.filters?.includeZero)
          rows.push({
            variantId: variant.id,
            locationId: location.id,
            onHand,
            inQty: total?.inQty ?? 0,
            outQty: total?.outQty ?? 0,
            purchaseThreshold: purchaseThresholdFor(variant.id, location.id),
            reserved: 0,
            available: onHand,
            inTransit: 0,
            valueAtCost: total?.value ?? 0,
            ...(total?.lastMovementAt
              ? { lastMovementAt: total.lastMovementAt }
              : {}),
            sku: variant.sku,
            productName: productNames.get(variant.productId),
          });
      }
    return paginate(rows, params);
  },
  async ledger(params: InventoryListParams) {
    await wait();
    return paginate(
      inventorySeed.movements.filter((movement) =>
        scopeMatches(movement, params),
      ),
      params,
    );
  },
  async post(request: StockPostingRequest) {
    const result = await stockPostingService.post(request);
    return result;
  },
};

export const locationService = {
  async list(params: InventoryListParams) {
    await wait();
    return paginate(
      inventorySeed.locations.filter(
        (location) =>
          (!params.companyId ||
            location.companyId === params.companyId ||
            params.allowedCompanyIds?.includes(location.companyId)) &&
          (!params.branchId || location.branchId === params.branchId),
      ),
      params,
    );
  },
  async create(data: Omit<Location, "id">, scope: Scope): Promise<Location> {
    await wait();
    const created: Location = {
      ...data,
      id: `loc-${Date.now()}-${inventorySeed.locations.length + 1}`,
      companyId: data.companyId || scope.companyId || companies[0]!.id,
    };
    inventorySeed.locations.push(created);
    return clone(created);
  },
  async update(id: string, patch: Partial<Location>): Promise<Location> {
    await wait();
    const idx = inventorySeed.locations.findIndex((item) => item.id === id);
    if (idx === -1) throw new Error("Location not found");
    const updated: Location = {
      ...inventorySeed.locations[idx]!,
      ...patch,
      id,
    };
    inventorySeed.locations[idx] = updated;
    return clone(updated);
  },
};
export const batchService = {
  async list(params: InventoryListParams) {
    await wait();
    const variantId = params.filters?.variantId;
    return paginate(
      inventorySeed.batches.filter(
        (batch) => !variantId || batch.variantId === variantId,
      ),
      params,
    );
  },
};
export const serialService = {
  async list(params: InventoryListParams) {
    await wait();
    return paginate(inventorySeed.serials, params);
  },
};
export const transferService = {
  async list(params: InventoryListParams) {
    await wait();
    return paginate(inventorySeed.transfers, params);
  },
};
export const adjustmentService = {
  async list(params: InventoryListParams) {
    await wait();
    return paginate(inventorySeed.adjustments, params);
  },
};
export const stockCountService = {
  async list(params: InventoryListParams) {
    await wait();
    return paginate(inventorySeed.counts, params);
  },
};
export const reorderService = {
  async list(params: InventoryListParams) {
    await wait();
    return paginate(inventorySeed.reorderRules, params);
  },
};
export const costingSettingsService = {
  async get(companyId: string) {
    await wait();
    return clone(
      inventorySeed.settings.find(
        (setting) => setting.companyId === companyId,
      ) ?? inventorySeed.settings[0]!,
    );
  },
};

export function variantsForInventory() {
  return clone(productMasterSeed.variants) as Variant[];
}
export function divisionsForInventory() {
  return clone(divisions);
}
