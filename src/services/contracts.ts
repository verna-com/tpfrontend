import type { ListParams, ListResult, MockErrorState } from "@/types/domain";

export type ServiceScope = Pick<
  ListParams,
  | "companyId"
  | "branchId"
  | "divisionId"
  | "allowedCompanyIds"
  | "allowedBranchIds"
>;

export interface EntityService<T extends { id: string }> {
  list(params: ListParams): Promise<ListResult<T>>;
  get(id: string, scope: ServiceScope): Promise<T | null>;
  create(data: Omit<T, "id">, scope: ServiceScope): Promise<T>;
  update(id: string, patch: Partial<T>, scope: ServiceScope): Promise<T>;
  delete(id: string, scope: ServiceScope): Promise<void>;
}

export interface MockServiceControls {
  setErrorState(state: MockErrorState): void;
}
