"use client";
import { useQuery } from "@tanstack/react-query";
import { useIdempotentMutation } from "@/hooks/use-idempotent-mutation";
import {
  useListQuery,
  useQueryScope,
  type ListOptions,
} from "@/hooks/use-query-scope";
import { services } from "@/services/registry";
import type {
  CounterSaleRequest,
  SalesInvoice,
  SalesInvoiceConfirmRequest,
  SalesInvoiceRequest,
  SalesInvoiceUpdateRequest,
} from "@/types/sales";

const { sales } = services;
const workflowKeys = ["sales", "inventory", "accounts", "dashboard", "reports"];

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

export function useCreateCounterSale(
  onSuccess?: (invoice: SalesInvoice) => void,
) {
  return useIdempotentMutation<SalesInvoice, CounterSaleRequest>(
    "sales.invoices.counterSale",
    (request, scope, options) => sales.invoices.create(request, scope, options),
    { invalidate: workflowKeys, onSuccess },
  );
}

export function useCreateInvoiceDraft(
  onSuccess?: (invoice: SalesInvoice) => void,
) {
  return useIdempotentMutation<SalesInvoice, SalesInvoiceRequest>(
    "sales.invoices.createDraft",
    (request, scope, options) =>
      sales.invoices.createDraft(request, scope, options),
    { invalidate: workflowKeys, onSuccess },
  );
}

export function useUpdateBill(onSuccess?: (invoice: SalesInvoice) => void) {
  return useIdempotentMutation<
    SalesInvoice,
    { id: string; request: SalesInvoiceUpdateRequest }
  >(
    "sales.invoices.update",
    ({ id, request }, scope, options) =>
      sales.invoices.update(id, request, scope, options),
    { invalidate: workflowKeys, onSuccess },
  );
}

export function useDeleteBill(onSuccess?: (invoice: SalesInvoice) => void) {
  return useIdempotentMutation<SalesInvoice, { id: string }>(
    "sales.invoices.remove",
    ({ id }, scope, options) => sales.invoices.remove(id, scope, options),
    { invalidate: workflowKeys, onSuccess },
  );
}

export function useConfirmInvoice(onSuccess?: (invoice: SalesInvoice) => void) {
  return useIdempotentMutation<
    SalesInvoice,
    { id: string; request: SalesInvoiceConfirmRequest }
  >(
    "sales.invoices.confirm",
    ({ id, request }, scope, options) =>
      sales.invoices.confirm(id, request, scope, options),
    { invalidate: workflowKeys, onSuccess },
  );
}
