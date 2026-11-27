import { mockDelay } from "@/services/mock-latency";
import type { MockErrorState } from "@/types/domain";
import { productMasterSeed } from "@/mocks/product-master-seed";
import { divisions as seededDivisions } from "@/mocks/seed";
import type {
  ActivityLog,
  AttributeDefinition,
  Brand,
  Category,
  HSNCode,
  PriceEntry,
  PriceList,
  Product,
  TaxRate,
  Unit,
  Variant,
} from "@/types/product-master";
import type { MockServiceControls } from "@/services/contracts";

export const clone = <T>(value: T): T => structuredClone(value);

export const products: Product[] = productMasterSeed.products.map(clone);
export const variants: Variant[] = productMasterSeed.variants.map(clone);
export const categories: Category[] = productMasterSeed.categories.map(clone);
export const brands: Brand[] = productMasterSeed.brands.map(clone);
export const units: Unit[] = productMasterSeed.units.map(clone);
export const attributes: AttributeDefinition[] =
  productMasterSeed.attributes.map(clone);
export const taxRates: TaxRate[] = productMasterSeed.taxRates.map(clone);
export const hsnCodes: HSNCode[] = productMasterSeed.hsnCodes.map(clone);
export const priceLists: PriceList[] = productMasterSeed.priceLists.map(clone);
export const priceEntries: PriceEntry[] =
  productMasterSeed.priceEntries.map(clone);
export const activityLogs: ActivityLog[] =
  productMasterSeed.activityLogs.map(clone);
/** The org seed's own array, not a copy. */
export const divisions = seededDivisions;

let errorState: MockErrorState = { enabled: false };
let idSequence = 0;

export function setProductMasterErrorState(state: MockErrorState): void {
  errorState = { ...state };
}

export const productMasterServiceControls: MockServiceControls = {
  setErrorState: setProductMasterErrorState,
};

export async function beginRequest(): Promise<void> {
  await mockDelay();
  if (errorState.enabled) {
    throw new Error(errorState.message ?? "Mock Product Master service error");
  }
}

export function nextId(prefix: string): string {
  idSequence += 1;
  return `${prefix}-${Date.now()}-${idSequence}`;
}
