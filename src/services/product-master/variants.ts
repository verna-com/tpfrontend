import type { Variant } from "@/types/product-master";
import type { ServiceScope } from "@/services/contracts";
import {
  beginRequest,
  clone,
  nextId,
  priceEntries,
  products,
  setProductMasterErrorState,
  variants,
} from "@/services/product-master/store";
import {
  asReadable,
  listResult,
  productInScope,
} from "@/services/product-master/query";
import type { VariantService } from "@/services/product-master/types";

export function variantInScope(variant: Variant, scope: ServiceScope): boolean {
  const product = products.find((item) => item.id === variant.productId);
  return product ? productInScope(product, scope) : false;
}

function assertVariant(variant: Variant, scope: ServiceScope): void {
  if (!variantInScope(variant, scope)) {
    throw new Error("Variant is outside the current organization scope.");
  }
}

export const productMasterVariantService: VariantService = {
  setErrorState: setProductMasterErrorState,
  async list(params) {
    await beginRequest();
    return listResult(
      variants.filter((variant) => variantInScope(variant, params)),
      params,
      (variant) => {
        const product = products.find((item) => item.id === variant.productId);
        return [
          variant.sku,
          variant.barcode,
          product?.name ?? "",
          product?.hsnCode ?? "",
        ].join(" ");
      },
      (variant, key) => {
        if (key === "productName")
          return products.find((item) => item.id === variant.productId)?.name;
        return asReadable(variant)[key];
      },
    );
  },
  async get(id, scope) {
    await beginRequest();
    const variant = variants.find((item) => item.id === id);
    return variant && variantInScope(variant, scope) ? clone(variant) : null;
  },
  async create(data, scope) {
    await beginRequest();
    const variant: Variant = { ...clone(data), id: nextId("variant") };
    assertVariant(variant, scope);
    variants.unshift(variant);
    return clone(variant);
  },
  async update(id, patch, scope) {
    await beginRequest();
    const index = variants.findIndex((item) => item.id === id);
    const current = variants[index];
    if (!current || !variantInScope(current, scope)) {
      throw new Error("Variant not found in the current organization scope.");
    }
    const updated = { ...current, ...clone(patch), id };
    assertVariant(updated, scope);
    variants[index] = updated;
    return clone(updated);
  },
  async delete(id, scope) {
    await beginRequest();
    const index = variants.findIndex((item) => item.id === id);
    const current = variants[index];
    if (!current || !variantInScope(current, scope)) {
      throw new Error("Variant not found in the current organization scope.");
    }
    variants.splice(index, 1);
    for (let index = priceEntries.length - 1; index >= 0; index -= 1) {
      if (priceEntries[index]?.variantId === id) priceEntries.splice(index, 1);
    }
  },
};

export const variantService = productMasterVariantService;
