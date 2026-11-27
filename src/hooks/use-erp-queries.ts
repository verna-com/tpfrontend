"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffectiveDemoUser } from "@/hooks/use-org-context";
import { services } from "@/services/registry";

export function useDashboardSnapshot(
  companyId: string | null,
  branchId: string | null,
  divisionId: string | null,
) {
  const { user } = useEffectiveDemoUser();
  return useQuery({
    queryKey: ["dashboard", user?.id ?? null, companyId, branchId, divisionId],
    queryFn: () =>
      services.dashboard.snapshot({ companyId, branchId, divisionId }),
    staleTime: 0,
  });
}

/** Group-wide synthetic rows for the /dev/components table demo. */
export function useComponentShowcaseProducts() {
  const { user } = useEffectiveDemoUser();
  return useQuery({
    queryKey: ["component-showcase-products", user?.id ?? null],
    queryFn: () =>
      services.dashboard.showcaseProducts.list({
        companyId: null,
        branchId: null,
        divisionId: null,
        page: 1,
        pageSize: 500,
        search: "",
        filters: {},
      }),
    staleTime: Infinity,
    enabled: Boolean(user),
  });
}
