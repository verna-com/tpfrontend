import type { HSNCode } from "@/types/product-master";
import type { EntityService, MockServiceControls } from "@/services/contracts";
import {
  beginRequest,
  clone,
  hsnCodes,
  nextId,
  priceLists,
  setProductMasterErrorState,
  taxRates,
  units,
} from "@/services/product-master/store";
import {
  asReadable,
  globalScopeAllowed,
  listResult,
} from "@/services/product-master/query";
import type {
  HSNService,
  PriceListService,
  TaxService,
  UnitService,
} from "@/services/product-master/types";

function globalLookup<T extends Record<string, unknown>>(
  item: T,
  key: string,
): unknown {
  return item[key];
}

export function makeGlobalService<T extends { id: string }>(
  rows: T[],
  prefix: string,
  searchable: (item: T) => string,
): EntityService<T> & MockServiceControls {
  return {
    setErrorState: setProductMasterErrorState,
    async list(params) {
      await beginRequest();
      const visible = globalScopeAllowed(params) ? rows : [];
      return listResult(visible, params, searchable, (item, key) =>
        globalLookup(asReadable(item), key),
      );
    },
    async get(id, scope) {
      await beginRequest();
      const item = rows.find((row) => row.id === id);
      return item && globalScopeAllowed(scope) ? clone(item) : null;
    },
    async create(data, scope) {
      await beginRequest();
      if (!globalScopeAllowed(scope))
        throw new Error("Record is outside the current organization scope.");
      const item = { ...clone(data), id: nextId(prefix) } as T;
      rows.unshift(item);
      return clone(item);
    },
    async update(id, patch, scope) {
      await beginRequest();
      const index = rows.findIndex((row) => row.id === id);
      if (index < 0 || !globalScopeAllowed(scope))
        throw new Error("Record not found in the current organization scope.");
      const current = rows[index];
      if (!current)
        throw new Error("Record not found in the current organization scope.");
      const updated = { ...current, ...clone(patch), id };
      rows[index] = updated;
      return clone(updated);
    },
    async delete(id, scope) {
      await beginRequest();
      const index = rows.findIndex((row) => row.id === id);
      if (index < 0 || !globalScopeAllowed(scope))
        throw new Error("Record not found in the current organization scope.");
      rows.splice(index, 1);
    },
  };
}

export const unitService: UnitService = makeGlobalService(
  units,
  "unit",
  (unit) => `${unit.name} ${unit.symbol} ${unit.type}`,
);
export const taxService: TaxService = makeGlobalService(
  taxRates,
  "tax",
  (tax) => `${tax.name} ${tax.gstPercent}% ${tax.cessPercent}%`,
);
export const priceListService: PriceListService = makeGlobalService(
  priceLists,
  "price-list",
  (list) => `${list.name} ${list.status}`,
);

export const hsnService: HSNService = {
  setErrorState: setProductMasterErrorState,
  async list(params) {
    await beginRequest();
    return listResult(
      globalScopeAllowed(params) ? hsnCodes : [],
      params,
      (hsn) => `${hsn.code} ${hsn.description} ${hsn.defaultTaxId}`,
      (hsn, key) => asReadable(hsn)[key],
    );
  },
  async get(code, scope) {
    await beginRequest();
    const hsn = hsnCodes.find((item) => item.code === code);
    return hsn && globalScopeAllowed(scope) ? clone(hsn) : null;
  },
  async create(data, scope) {
    await beginRequest();
    if (!globalScopeAllowed(scope))
      throw new Error("HSN code is outside the current organization scope.");
    const code = data.code ?? nextId("hsn");
    if (hsnCodes.some((item) => item.code === code))
      throw new Error("HSN code already exists.");
    const hsn: HSNCode = { ...clone(data), code };
    hsnCodes.unshift(hsn);
    return clone(hsn);
  },
  async update(code, patch, scope) {
    await beginRequest();
    const index = hsnCodes.findIndex((item) => item.code === code);
    if (index < 0 || !globalScopeAllowed(scope))
      throw new Error("HSN code not found in the current organization scope.");
    const current = hsnCodes[index];
    if (!current)
      throw new Error("HSN code not found in the current organization scope.");
    const updated = { ...current, ...clone(patch), code };
    hsnCodes[index] = updated;
    return clone(updated);
  },
  async delete(code, scope) {
    await beginRequest();
    const index = hsnCodes.findIndex((item) => item.code === code);
    if (index < 0 || !globalScopeAllowed(scope))
      throw new Error("HSN code not found in the current organization scope.");
    hsnCodes.splice(index, 1);
  },
};

export const productMasterUnitService = unitService;
export const productMasterTaxService = taxService;
export const productMasterHsnService = hsnService;
export const productMasterPriceListService = priceListService;
