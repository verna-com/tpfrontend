"use client";

import { useQuery } from "@tanstack/react-query";
import {
  useBranch,
  useCompany,
  useDivision,
  useEffectiveDemoUser,
} from "@/hooks/use-org-context";
import type { ListPort, ListQuery, Scope } from "@/services/ports";

export type ListOptions = Partial<
  Pick<ListQuery, "page" | "pageSize" | "search" | "sort" | "filters">
>;

/**
 * The selected organization scope for data requests, plus a cache key that
 * also carries the user, so one demo user's results are never shown to another.
 */
export function useQueryScope() {
  const { user } = useEffectiveDemoUser();
  const { companyId } = useCompany();
  const { branchId } = useBranch();
  const { divisionId } = useDivision();
  const scope: Scope = { companyId, branchId, divisionId };
  return {
    scope,
    key: [user?.id ?? null, companyId, branchId, divisionId] as const,
  };
}

export function listQuery(scope: Scope, options: ListOptions = {}): ListQuery {
  return { page: 1, pageSize: 50, ...scope, ...options };
}

/** A paginated list query keyed by module, resource, user and scope. */
export function useListQuery<T, Q extends ListQuery = ListQuery>(
  root: string,
  resource: string,
  port: ListPort<T, Q>,
  options: ListOptions & Partial<Q> = {},
) {
  const { scope, key } = useQueryScope();
  const list = [root, resource, ...key];
  return useQuery({
    queryKey: [...list, options],
    queryFn: () => port.list({ ...listQuery(scope), ...options } as Q),
    // Paging or searching keeps the last page on screen until the next one
    // arrives, but only for the same list, user and scope.
    placeholderData: (previous, previousQuery) =>
      list.every((part, index) => previousQuery?.queryKey[index] === part)
        ? previous
        : undefined,
  });
}
