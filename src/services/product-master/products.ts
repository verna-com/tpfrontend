import type { Product } from "@/types/product-master";
import type { ServiceScope } from "@/services/contracts";
import {
  beginRequest,
  brands,
  categories,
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
import type { ProductService } from "@/services/product-master/types";

function productHasPrice(productId: string, priceListId?: string): boolean {
  const variantIds = variants
    .filter((variant) => variant.productId === productId)
    .map((variant) => variant.id);
  return priceEntries.some(
    (entry) =>
      variantIds.includes(entry.variantId) &&
      (!priceListId || entry.priceListId === priceListId),
  );
}

function productLookup(product: Product, key: string): unknown {
  if (key === "missingPrice") {
    return !productHasPrice(product.id);
  }
  if (key === "missingPriceOrHSN") {
    return !productHasPrice(product.id) || product.hsnCode.trim() === "";
  }
  if (key === "missingData") {
    return !productHasPrice(product.id) || product.hsnCode.trim() === "";
  }
  if (key === "priceList" || key === "priceListId") {
    const variantIds = variants
      .filter((variant) => variant.productId === product.id)
      .map((variant) => variant.id);
    return priceEntries
      .filter((entry) => variantIds.includes(entry.variantId))
      .map((entry) => entry.priceListId);
  }
  if (key === "missingHSN" || key === "missingHsn")
    return product.hsnCode.trim() === "";
  if (key === "tracking") {
    if (product.trackBatch) return "batch";
    if (product.trackSerial) return "serial";
    return "none";
  }
  if (key === "brand")
    return brands.find((brand) => brand.id === product.brandId)?.name;
  if (key === "category")
    return categories.find((category) => category.id === product.categoryId)
      ?.name;
  return asReadable(product)[key];
}

function productSearchText(product: Product): string {
  const brand = brands.find((item) => item.id === product.brandId)?.name ?? "";
  const category =
    categories.find((item) => item.id === product.categoryId)?.name ?? "";
  const variantText = variants
    .filter((variant) => variant.productId === product.id)
    .flatMap((variant) => [variant.sku, variant.barcode])
    .join(" ");
  return [
    product.name,
    product.description,
    product.hsnCode,
    product.tags.join(" "),
    brand,
    category,
    variantText,
  ].join(" ");
}

function assertProduct(product: Product, scope: ServiceScope): void {
  if (!productInScope(product, scope)) {
    throw new Error("Product is outside the current organization scope.");
  }
}

function validateProductForWrite(product: Product): void {
  if (product.status !== "active") return;
  if (!product.hsnCode.trim()) {
    throw new Error(
      "HSN code is required before an active product can be published.",
    );
  }
  if (!product.taxId.trim()) {
    throw new Error(
      "Tax rate is required before an active product can be published.",
    );
  }
}

export const productMasterProductService: ProductService = {
  setErrorState: setProductMasterErrorState,
  async list(params) {
    await beginRequest();
    return listResult(
      products.filter((product) => productInScope(product, params)),
      params,
      productSearchText,
      productLookup,
    );
  },
  async get(id, scope) {
    await beginRequest();
    const product = products.find((item) => item.id === id);
    return product && productInScope(product, scope) ? clone(product) : null;
  },
  async create(data, scope) {
    await beginRequest();
    const product: Product = { ...clone(data), id: nextId("product") };
    validateProductForWrite(product);
    assertProduct(product, scope);
    products.unshift(product);
    return clone(product);
  },
  async update(id, patch, scope) {
    await beginRequest();
    const index = products.findIndex((item) => item.id === id);
    const current = products[index];
    if (!current || !productInScope(current, scope)) {
      throw new Error("Product not found in the current organization scope.");
    }
    const updated = { ...current, ...clone(patch), id };
    validateProductForWrite(updated);
    assertProduct(updated, scope);
    products[index] = updated;
    return clone(updated);
  },
  async delete(id, scope) {
    await beginRequest();
    const index = products.findIndex((item) => item.id === id);
    const current = products[index];
    if (!current || !productInScope(current, scope)) {
      throw new Error("Product not found in the current organization scope.");
    }
    products.splice(index, 1);
  },
};
