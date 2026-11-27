"use client";
import { useQuery } from "@tanstack/react-query";
import {
  useListQuery,
  useQueryScope,
  type ListOptions,
} from "@/hooks/use-query-scope";
import { services } from "@/services/registry";

const { purchasing } = services;
export const useSuppliers = (options: ListOptions = {}) =>
  useListQuery("purchasing", "suppliers", purchasing.suppliers, options);
export const useSupplierItems = (options: ListOptions = {}) =>
  useListQuery(
    "purchasing",
    "supplier-items",
    purchasing.supplierItems,
    options,
  );
export const useRequisitions = (options: ListOptions = {}) =>
  useListQuery("purchasing", "requisitions", purchasing.requisitions, options);
export const usePurchaseOrders = (options: ListOptions = {}) =>
  useListQuery(
    "purchasing",
    "purchase-orders",
    purchasing.purchaseOrders,
    options,
  );
export const useGoodsReceipts = (options: ListOptions = {}) =>
  useListQuery(
    "purchasing",
    "goods-receipts",
    purchasing.goodsReceipts,
    options,
  );
export const useSupplierBills = (options: ListOptions = {}) =>
  useListQuery(
    "purchasing",
    "supplier-bills",
    purchasing.supplierBills,
    options,
  );
export const usePurchaseReturns = (options: ListOptions = {}) =>
  useListQuery("purchasing", "returns", purchasing.returns, options);
export const useSupplierPayments = (options: ListOptions = {}) =>
  useListQuery("purchasing", "payments", purchasing.payments, options);
export function usePurchaseSettings() {
  const { scope, key } = useQueryScope();
  return useQuery({
    queryKey: ["purchasing", "settings", ...key],
    queryFn: () => purchasing.settings.get(scope),
    enabled: Boolean(scope.companyId),
  });
}
