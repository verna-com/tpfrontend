"use client";
import { useQuery } from "@tanstack/react-query";
import {
  useListQuery,
  useQueryScope,
  type ListOptions,
} from "@/hooks/use-query-scope";
import { services } from "@/services/registry";

const { group } = services;
export const useGroup = () =>
  useQuery({ queryKey: ["group", "group"], queryFn: () => group.group.get() });
export const useCompanies = (o: ListOptions = {}) =>
  useListQuery("group", "companies", group.companies, o);
export const useBranches = (o: ListOptions = {}) =>
  useListQuery("group", "branches", group.branches, o);
export const useAssignments = (o: ListOptions = {}) =>
  useListQuery("group", "assignments", group.assignments, o);
export const useSharedMasterPolicies = (o: ListOptions = {}) =>
  useListQuery("group", "policies", group.sharedMasterPolicies, o);
export const usePartyProfiles = (o: ListOptions = {}) =>
  useListQuery("group", "party-profiles", group.partyProfiles, o);
export const useRelationships = (o: ListOptions = {}) =>
  useListQuery("group", "relationships", group.relationships, o);
export const useInterCompanyTransactions = (o: ListOptions = {}) =>
  useListQuery("group", "transactions", group.transactions, o);
export const useSettlements = (o: ListOptions = {}) =>
  useListQuery("group", "settlements", group.settlements, o);
export function useConsolidationSettings() {
  const { scope, key } = useQueryScope();
  return useQuery({
    queryKey: ["group", "settings", ...key],
    queryFn: () => group.settings.get(scope),
  });
}
