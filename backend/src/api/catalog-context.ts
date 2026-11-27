import { DocsService } from "../common/docs.service";

/**
 * Cross-resource lookups for the catalog scope/search/filter functions,
 * cached per request. Mirrors the in-memory store relationships of the mock
 * (products ↔ variants ↔ price entries ↔ brands ↔ categories).
 */
export class CatalogContext {
  private readonly cache = new Map<
    string,
    Promise<Record<string, unknown>[]>
  >();

  constructor(private readonly docs: DocsService) {}

  load(resource: string): Promise<Record<string, unknown>[]> {
    let promise = this.cache.get(resource);
    if (!promise) {
      promise = this.docs.all(resource);
      this.cache.set(resource, promise);
    }
    return promise;
  }

  products() {
    return this.load("catalog.products");
  }
  variants() {
    return this.load("catalog.variants");
  }
  priceEntries() {
    return this.load("catalog.prices");
  }
  brands() {
    return this.load("catalog.brands");
  }
  categories() {
    return this.load("catalog.categories");
  }
  priceLists() {
    return this.load("catalog.price-lists");
  }
  taxRates() {
    return this.load("catalog.taxes");
  }
}

export const str = (value: unknown): string => String(value ?? "");
export const num = (value: unknown): number =>
  typeof value === "number" ? value : Number(value ?? 0);
