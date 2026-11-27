import type { Division } from "@/types/domain";
import {
  beginRequest,
  clone,
  divisions,
  nextId,
  setProductMasterErrorState,
} from "@/services/product-master/store";
import {
  asReadable,
  divisionInScope,
  listResult,
} from "@/services/product-master/query";
import type { DivisionService } from "@/services/product-master/types";

export const divisionService: DivisionService = {
  setErrorState: setProductMasterErrorState,
  async list(params) {
    await beginRequest();
    return listResult(
      divisions.filter((division) => divisionInScope(division, params)),
      params,
      (division) =>
        `${division.name} ${division.slug} ${division.companyId ?? ""}`,
      (division, key) =>
        key === "status"
          ? (division.status ?? "active")
          : asReadable(division)[key],
    );
  },
  async get(id, scope) {
    await beginRequest();
    const division = divisions.find((item) => item.id === id);
    return division && divisionInScope(division, scope)
      ? { ...clone(division), status: division.status ?? "active" }
      : null;
  },
  async create(data, scope) {
    await beginRequest();
    const division: Division = {
      ...clone(data),
      id: nextId("division"),
      status: data.status ?? "active",
    };
    if (!divisionInScope(division, scope))
      throw new Error("Division is outside the current organization scope.");
    divisions.unshift(division);
    return clone(division);
  },
  async update(id, patch, scope) {
    await beginRequest();
    const index = divisions.findIndex((item) => item.id === id);
    const current = divisions[index];
    if (!current || !divisionInScope(current, scope))
      throw new Error("Division not found in the current organization scope.");
    const updated: Division = { ...current, ...clone(patch), id };
    if (!divisionInScope(updated, scope))
      throw new Error("Division is outside the current organization scope.");
    divisions[index] = updated;
    return { ...clone(updated), status: updated.status ?? "active" };
  },
  async delete(id, scope) {
    await beginRequest();
    const division = divisions.find((item) => item.id === id);
    if (!division || !divisionInScope(division, scope))
      throw new Error("Division not found in the current organization scope.");
    throw new Error(
      "Set the division status to inactive instead of deleting it.",
    );
  },
};
