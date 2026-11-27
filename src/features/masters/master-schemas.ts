import type { StatusName } from "@/components/shared/status-badge";
import type {
  AttributeType,
  CatalogStatus,
  UnitType,
} from "@/types/product-master";

export type MasterKind =
  | "categories"
  | "brands"
  | "units"
  | "attributes"
  | "taxes"
  | "price-lists"
  | "divisions";

export type EditableKind = Exclude<MasterKind, "divisions">;
export type FormValue = string | number | boolean | string[];
export type FormValues = Record<string, FormValue>;
export type Draft = FormValues & { id?: string; code?: string };

export const catalogStatus = ["active", "inactive"] as const;
export const unitTypes: UnitType[] = [
  "count",
  "weight",
  "length",
  "area",
  "volume",
  "pack",
];
export const attributeTypes: AttributeType[] = [
  "text",
  "number",
  "select",
  "multiselect",
  "colour",
];

export function statusFor(value: CatalogStatus | boolean): StatusName {
  return typeof value === "boolean" ? (value ? "active" : "inactive") : value;
}

/** "a, b,,c" → ["a", "b", "c"]; anything but text → []. */
export function splitList(value: FormValue | undefined): string[] {
  return typeof value === "string"
    ? value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
    : [];
}

/** Form defaults for a kind: the edited row's values, else blanks. */
export function defaultValuesFor(
  kind: EditableKind,
  initial: Draft | undefined,
  divisions: string[],
): FormValues {
  const value = (key: string, fallback: FormValue) =>
    initial?.[key] ?? fallback;
  const joined = (key: string) => {
    const list = value(key, []);
    return Array.isArray(list) ? list.join(",") : "";
  };
  if (kind === "categories")
    return {
      name: value("name", ""),
      slug: value("slug", ""),
      parentId: value("parentId", ""),
      divisionId: value("divisionId", divisions[0] ?? ""),
      sortOrder: value("sortOrder", 0),
      status: value("status", "active"),
    };
  if (kind === "brands")
    return {
      name: value("name", ""),
      divisionIds: joined("divisionIds"),
      isAuthorizedDealer: value("isAuthorizedDealer", false),
      defaultWarrantyMonths: value("defaultWarrantyMonths", 0),
      status: value("status", "active"),
    };
  if (kind === "units")
    return {
      name: value("name", ""),
      symbol: value("symbol", ""),
      type: value("type", "count"),
    };
  if (kind === "attributes")
    return {
      name: value("name", ""),
      type: value("type", "text"),
      options: joined("options"),
      unit: value("unit", ""),
      divisionIds: joined("divisionIds"),
      isVariantAxis: value("isVariantAxis", false),
    };
  if (kind === "taxes")
    return {
      name: value("name", ""),
      gstPercent: value("gstPercent", 0),
      cessPercent: value("cessPercent", 0),
      isActive: value("isActive", true),
    };
  return {
    name: value("name", ""),
    isDefault: value("isDefault", false),
    status: value("status", "active"),
    taxInclusive: value("taxInclusive", false),
  };
}
