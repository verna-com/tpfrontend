"use client";

import { apiConfig } from "@/lib/api/client";
import { useAppStore } from "@/store/use-app-store";
import {
  accessibleBranchesFor,
  orgFallback,
  resolveDemoIdentity,
} from "@/services/demo-session";
import type { Organization } from "@/types/domain";

const emptyOrganization: Organization = {
  group: { id: "", name: "", companyIds: [] },
  companies: [],
  branches: [],
  divisions: [],
};

/**
 * Companies, branches and divisions for the signed-in user. In http mode these
 * come from GET /v1/me, fetched before the session is marked resolved; demo
 * modes fall back to the seeded organization.
 */
export function useOrganization(): Organization {
  const organization = useAppStore((state) => state.organization);
  if (organization) return organization;
  return apiConfig.mode === "http" ? emptyOrganization : orgFallback();
}

export function useEffectiveDemoUser() {
  const userId = useAppStore((state) => state.userId);
  const sessionUser = useAppStore((state) => state.sessionUser);
  // Grants saved in Administration -> User permission re-render every menu,
  // so a role's checkboxes change what it can open straight away.
  useAppStore((state) => state.permissionsVersion);
  return resolveDemoIdentity({ userId, sessionUser });
}

export function useCompany() {
  const storedCompanyId = useAppStore((state) => state.companyId);
  const setCompanyId = useAppStore((state) => state.setCompanyId);
  const { group, companies } = useOrganization();
  const { user } = useEffectiveDemoUser();
  // The group scope was cut with the Group module; scope is always a company.
  const groupAllowed = false;
  const accessibleCompanies = companies.filter((item) =>
    (user?.companyAccess ?? []).includes(item.id),
  );
  const companyId =
    groupAllowed && storedCompanyId === null
      ? null
      : accessibleCompanies.some((item) => item.id === storedCompanyId)
        ? storedCompanyId
        : (accessibleCompanies[0]?.id ?? null);
  return {
    group,
    companyId,
    company: companies.find((item) => item.id === companyId) ?? null,
    setCompanyId,
    isGroupView: companyId === null && groupAllowed,
    groupAllowed,
    accessibleCompanies,
    accessibleCompanyIds: accessibleCompanies.map((item) => item.id),
  };
}

export function useBranch() {
  const storedBranchId = useAppStore((state) => state.branchId);
  const setBranchId = useAppStore((state) => state.setBranchId);
  const identity = useEffectiveDemoUser();
  const { companyId } = useCompany();
  const { branches } = useOrganization();
  const accessibleBranches = accessibleBranchesFor(
    identity,
    companyId,
    branches,
  );
  const accessibleBranchIds = accessibleBranches.map((item) => item.id);
  const branchId =
    storedBranchId && accessibleBranchIds.includes(storedBranchId)
      ? storedBranchId
      : null;
  return {
    branchId,
    branch: branches.find((item) => item.id === branchId) ?? null,
    setBranchId,
    isAllBranches: branchId === null,
    accessibleBranches,
    accessibleBranchIds,
  };
}

export function useDivision() {
  const storedDivisionId = useAppStore((state) => state.divisionId);
  const setDivisionId = useAppStore((state) => state.setDivisionId);
  const { companyId, isGroupView } = useCompany();
  const { branchId, accessibleBranchIds } = useBranch();
  const { divisions } = useOrganization();
  const relevantBranchIds = branchId ? [branchId] : accessibleBranchIds;
  const accessibleDivisions = divisions.filter((division) => {
    if (division.status === "inactive") return false;
    const companyMatches =
      isGroupView ||
      division.sharedAcrossGroup ||
      division.companyId === companyId ||
      division.companyId === undefined;
    const branchMatches =
      division.branchIds.length === 0
        ? !division.sharedAcrossGroup && division.companyId === companyId
        : relevantBranchIds.some((id) => division.branchIds.includes(id));
    return companyMatches && branchMatches;
  });
  const divisionId = accessibleDivisions.some(
    (item) => item.id === storedDivisionId,
  )
    ? storedDivisionId
    : null;
  return {
    divisionId,
    division: divisions.find((item) => item.id === divisionId) ?? null,
    setDivisionId,
    isAllDivisions: divisionId === null,
    accessibleDivisions,
    accessibleDivisionIds: accessibleDivisions.map((item) => item.id),
  };
}
