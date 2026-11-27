"use client";
import { useQuery } from "@tanstack/react-query";
import {
  useListQuery,
  useQueryScope,
  type ListOptions,
} from "@/hooks/use-query-scope";
import { services } from "@/services/registry";

const { workflow } = services;
export const useApprovalRequests = (o: ListOptions = {}) =>
  useListQuery("workflow", "requests", workflow.requests, o);
export const useApprovalPolicies = (o: ListOptions = {}) =>
  useListQuery("workflow", "policies", workflow.policies, o);
export const useApprovalActions = (o: ListOptions = {}) =>
  useListQuery("workflow", "actions", workflow.actions, o);
export const useDelegations = (o: ListOptions = {}) =>
  useListQuery("workflow", "delegations", workflow.delegations, o);
export const useAutomationRules = (o: ListOptions = {}) =>
  useListQuery("workflow", "rules", workflow.rules, o);
export const useRuleRuns = (o: ListOptions = {}) =>
  useListQuery("workflow", "runs", workflow.runs, o);
export const useNotifications = (o: ListOptions = {}) =>
  useListQuery("workflow", "notifications", workflow.notifications, o);
export function useWorkflowSettings() {
  const { scope, key } = useQueryScope();
  return useQuery({
    queryKey: ["workflow", "settings", ...key],
    queryFn: () => workflow.settings.get(scope),
  });
}
