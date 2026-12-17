"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { services } from "@/services/registry";
import type { Location } from "@/types/inventory";
import type {
  BranchInput,
  CompanyInput,
  DepartmentInput,
  LocationInput,
  OrganisationBranch,
  OrganisationCompany,
} from "@/types/organisation-master";

const { organisationMaster } = services;
const root = ["organisation-master"] as const;

export function useOrganisationCompanies() {
  return useQuery({
    queryKey: [...root, "companies"],
    queryFn: () => organisationMaster.companies.list(),
  });
}

export function useSaveOrganisationCompany() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: CompanyInput) =>
      organisationMaster.companies.save(input),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: [...root, "companies"] });
    },
  });
}

export function useOrganisationBranches() {
  return useQuery({
    queryKey: [...root, "branches"],
    queryFn: () => organisationMaster.branches.list(),
  });
}

export function useSaveOrganisationBranch() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: BranchInput) => organisationMaster.branches.save(input),
    onSuccess: () => {
      void client.invalidateQueries({
        queryKey: [...root, "branches"],
      });
      void client.invalidateQueries({ queryKey: [...root, "departments"] });
    },
  });
}

export function useOrganisationDepartments() {
  return useQuery({
    queryKey: [...root, "departments"],
    queryFn: () => organisationMaster.departments.list(),
  });
}

export function useSaveOrganisationDepartment() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: DepartmentInput) =>
      organisationMaster.departments.save(input),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: [...root, "departments"] });
    },
  });
}

export function useOrganisationLocations() {
  return useQuery({
    queryKey: [...root, "locations"],
    queryFn: () => organisationMaster.locations.list(),
  });
}

export function useSaveOrganisationLocation(onSaved?: (row: Location) => void) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: LocationInput) =>
      organisationMaster.locations.save(input),
    onSuccess: (row) => {
      void client.invalidateQueries({ queryKey: [...root, "locations"] });
      // The stock, sales and purchase screens read the same location records.
      void client.invalidateQueries({ queryKey: ["inventory"] });
      onSaved?.(row);
    },
  });
}

/** Company id to record, for the branch and department list columns. */
export function useOrganisationMaps() {
  const companiesQuery = useOrganisationCompanies();
  const branchesQuery = useOrganisationBranches();
  const companies = companiesQuery.data ?? [];
  const branches = branchesQuery.data ?? [];
  return {
    companies,
    branches,
    companyMap: new Map<string, OrganisationCompany>(
      companies.map((row) => [row.id, row]),
    ),
    branchMap: new Map<string, OrganisationBranch>(
      branches.map((row) => [row.id, row]),
    ),
  };
}
