"use client";
import { useQuery } from "@tanstack/react-query";
import {
  useListQuery,
  useQueryScope,
  type ListOptions,
} from "@/hooks/use-query-scope";
import { services } from "@/services/registry";

const { sales } = services;
export const useCustomers = (options: ListOptions = {}) =>
  useListQuery("sales", "customers", sales.customers, options);
export const useInvoices = (options: ListOptions = {}) =>
  useListQuery("sales", "invoices", sales.invoices, options);
export function useSalesSettings() {
  const { scope, key } = useQueryScope();
  return useQuery({
    queryKey: ["sales", "settings", ...key],
    queryFn: () => sales.settings.get(scope),
    enabled: Boolean(scope.companyId),
  });
}
