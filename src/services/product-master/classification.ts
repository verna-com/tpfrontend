import type {
  AttributeDefinition,
  Brand,
  Category,
} from "@/types/product-master";
import {
  attributes,
  beginRequest,
  brands,
  categories,
  clone,
  nextId,
  setProductMasterErrorState,
} from "@/services/product-master/store";
import {
  asReadable,
  divisionEntityInScope,
  listResult,
} from "@/services/product-master/query";
import { makeGlobalService } from "@/services/product-master/global-masters";
import type {
  AttributeService,
  BrandService,
  CategoryService,
} from "@/services/product-master/types";

function categoryLookup(category: Category, key: string): unknown {
  return (
    asReadable(category)[key] ??
    (key === "division" ? category.divisionId : undefined)
  );
}

function brandLookup(brand: Brand, key: string): unknown {
  return (
    asReadable(brand)[key] ??
    (key === "divisionId" ? brand.divisionIds : undefined)
  );
}

function attributeLookup(attribute: AttributeDefinition, key: string): unknown {
  return asReadable(attribute)[key];
}

export const categoryService: CategoryService = {
  setErrorState: setProductMasterErrorState,
  async list(params) {
    await beginRequest();
    return listResult(
      categories.filter((category) => divisionEntityInScope(category, params)),
      params,
      (category) => `${category.name} ${category.slug} ${category.divisionId}`,
      categoryLookup,
    );
  },
  async get(id, scope) {
    await beginRequest();
    const category = categories.find((item) => item.id === id);
    return category && divisionEntityInScope(category, scope)
      ? clone(category)
      : null;
  },
  async create(data, scope) {
    await beginRequest();
    const category: Category = { ...clone(data), id: nextId("category") };
    if (!divisionEntityInScope(category, scope))
      throw new Error("Category is outside the current organization scope.");
    categories.unshift(category);
    return clone(category);
  },
  async update(id, patch, scope) {
    await beginRequest();
    const index = categories.findIndex((item) => item.id === id);
    const current = categories[index];
    if (!current || !divisionEntityInScope(current, scope))
      throw new Error("Category not found in the current organization scope.");
    const updated = { ...current, ...clone(patch), id };
    if (!divisionEntityInScope(updated, scope))
      throw new Error("Category is outside the current organization scope.");
    categories[index] = updated;
    return clone(updated);
  },
  async delete(id, scope) {
    await beginRequest();
    const index = categories.findIndex((item) => item.id === id);
    const current = categories[index];
    if (!current || !divisionEntityInScope(current, scope))
      throw new Error("Category not found in the current organization scope.");
    categories.splice(index, 1);
  },
};

export const brandService: BrandService = {
  setErrorState: setProductMasterErrorState,
  async list(params) {
    await beginRequest();
    return listResult(
      brands.filter((brand) => divisionEntityInScope(brand, params)),
      params,
      (brand) => `${brand.name} ${brand.divisionIds.join(" ")}`,
      brandLookup,
    );
  },
  async get(id, scope) {
    await beginRequest();
    const brand = brands.find((item) => item.id === id);
    return brand && divisionEntityInScope(brand, scope) ? clone(brand) : null;
  },
  async create(data, scope) {
    await beginRequest();
    const brand: Brand = { ...clone(data), id: nextId("brand") };
    if (!divisionEntityInScope(brand, scope))
      throw new Error("Brand is outside the current organization scope.");
    brands.unshift(brand);
    return clone(brand);
  },
  async update(id, patch, scope) {
    await beginRequest();
    const index = brands.findIndex((item) => item.id === id);
    const current = brands[index];
    if (!current || !divisionEntityInScope(current, scope))
      throw new Error("Brand not found in the current organization scope.");
    const updated = { ...current, ...clone(patch), id };
    if (!divisionEntityInScope(updated, scope))
      throw new Error("Brand is outside the current organization scope.");
    brands[index] = updated;
    return clone(updated);
  },
  async delete(id, scope) {
    await beginRequest();
    const index = brands.findIndex((item) => item.id === id);
    const current = brands[index];
    if (!current || !divisionEntityInScope(current, scope))
      throw new Error("Brand not found in the current organization scope.");
    brands.splice(index, 1);
  },
};

export const attributeService: AttributeService = {
  ...makeGlobalService(
    attributes,
    "attribute",
    (attribute) =>
      `${attribute.name} ${attribute.type} ${attribute.options?.join(" ") ?? ""}`,
  ),
  async list(params) {
    await beginRequest();
    return listResult(
      attributes.filter((attribute) =>
        divisionEntityInScope(attribute, params),
      ),
      params,
      (attribute) =>
        `${attribute.name} ${attribute.type} ${attribute.options?.join(" ") ?? ""}`,
      attributeLookup,
    );
  },
  async get(id, scope) {
    await beginRequest();
    const attribute = attributes.find((item) => item.id === id);
    return attribute && divisionEntityInScope(attribute, scope)
      ? clone(attribute)
      : null;
  },
  async create(data, scope) {
    await beginRequest();
    const attribute: AttributeDefinition = {
      ...clone(data),
      id: nextId("attribute"),
    };
    if (!divisionEntityInScope(attribute, scope))
      throw new Error("Attribute is outside the current organization scope.");
    attributes.unshift(attribute);
    return clone(attribute);
  },
  async update(id, patch, scope) {
    await beginRequest();
    const index = attributes.findIndex((item) => item.id === id);
    const current = attributes[index];
    if (!current || !divisionEntityInScope(current, scope))
      throw new Error("Attribute not found in the current organization scope.");
    const updated = { ...current, ...clone(patch), id };
    if (!divisionEntityInScope(updated, scope))
      throw new Error("Attribute is outside the current organization scope.");
    attributes[index] = updated;
    return clone(updated);
  },
  async delete(id, scope) {
    await beginRequest();
    const index = attributes.findIndex((item) => item.id === id);
    const current = attributes[index];
    if (!current || !divisionEntityInScope(current, scope))
      throw new Error("Attribute not found in the current organization scope.");
    attributes.splice(index, 1);
  },
};

export const productMasterCategoryService = categoryService;
export const productMasterBrandService = brandService;
export const productMasterAttributeService = attributeService;
