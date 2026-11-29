"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useIdempotentMutation } from "@/hooks/use-idempotent-mutation";
import {
  useListQuery,
  useQueryScope,
  type ListOptions,
} from "@/hooks/use-query-scope";
import { services } from "@/services/registry";
import type {
  GoodsReceipt,
  GoodsReceiptConfirmRequest,
  GoodsReceiptRequest,
  PurchaseOrder,
  PurchaseReturn,
  Supplier,
  SupplierBill,
  SupplierBillConfirmRequest,
  SupplierBillRequest,
} from "@/types/purchasing";

const { purchasing } = services;
const workflowKeys = [
  "purchasing",
  "inventory",
  "accounts",
  "dashboard",
  "reports",
];

export const useSuppliers = (options: ListOptions = {}) =>
  useListQuery("purchasing", "suppliers", purchasing.suppliers, options);
export const useSupplierItems = (options: ListOptions = {}) =>
  useListQuery(
    "purchasing",
    "supplier-items",
    purchasing.supplierItems,
    options,
  );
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

export function useCreateGoodsReceipt(
  onSuccess?: (receipt: GoodsReceipt) => void,
) {
  return useIdempotentMutation<GoodsReceipt, GoodsReceiptRequest>(
    "purchasing.goods-receipts.create",
    (request, scope, options) =>
      purchasing.goodsReceipts.create(request, scope, options),
    { invalidate: workflowKeys, onSuccess },
  );
}

export function useConfirmGoodsReceipt(
  onSuccess?: (receipt: GoodsReceipt) => void,
) {
  return useIdempotentMutation<
    GoodsReceipt,
    { id: string; request: GoodsReceiptConfirmRequest }
  >(
    "purchasing.goods-receipts.confirm",
    ({ id, request }, scope, options) =>
      purchasing.goodsReceipts.confirm(id, request, scope, options),
    { invalidate: workflowKeys, onSuccess },
  );
}

export function useCreateSupplierBill(
  onSuccess?: (bill: SupplierBill) => void,
) {
  return useIdempotentMutation<SupplierBill, SupplierBillRequest>(
    "purchasing.supplier-bills.create",
    (request, scope, options) =>
      purchasing.supplierBills.create(request, scope, options),
    { invalidate: workflowKeys, onSuccess },
  );
}

export function useConfirmSupplierBill(
  onSuccess?: (bill: SupplierBill) => void,
) {
  return useIdempotentMutation<
    SupplierBill,
    { id: string; request: SupplierBillConfirmRequest }
  >(
    "purchasing.supplier-bills.confirm",
    ({ id, request }, scope, options) =>
      purchasing.supplierBills.confirm(id, request, scope, options),
    { invalidate: workflowKeys, onSuccess },
  );
}

export function useCreateSupplier(onSuccess?: (supplier: Supplier) => void) {
  const client = useQueryClient();
  const { scope } = useQueryScope();
  return useMutation({
    mutationFn: (data: Omit<Supplier, "id">) =>
      purchasing.suppliers.create(data, scope),
    onSuccess: (data) => {
      void client.invalidateQueries({ queryKey: ["purchasing", "suppliers"] });
      onSuccess?.(data);
    },
  });
}

export function useUpdateSupplier(onSuccess?: (supplier: Supplier) => void) {
  const client = useQueryClient();
  const { scope } = useQueryScope();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Supplier> }) =>
      purchasing.suppliers.update(id, patch, scope),
    onSuccess: (data) => {
      void client.invalidateQueries({ queryKey: ["purchasing", "suppliers"] });
      onSuccess?.(data);
    },
  });
}

export function useCreatePurchaseOrder(
  onSuccess?: (po: PurchaseOrder) => void,
) {
  const client = useQueryClient();
  const { scope } = useQueryScope();
  return useMutation({
    mutationFn: ({
      data,
      scopeOverride,
    }: {
      data: Omit<PurchaseOrder, "id" | "poNo" | "revision">;
      scopeOverride?: typeof scope;
    }) => purchasing.purchaseOrders.create(data, scopeOverride ?? scope),
    onSuccess: (data) => {
      void client.invalidateQueries({ queryKey: ["purchasing"] });
      void client.invalidateQueries({ queryKey: ["dashboard"] });
      onSuccess?.(data);
    },
  });
}

export function useUpdatePurchaseOrder(
  onSuccess?: (po: PurchaseOrder) => void,
) {
  const client = useQueryClient();
  const { scope } = useQueryScope();
  return useMutation({
    mutationFn: ({
      id,
      patch,
    }: {
      id: string;
      patch: Partial<PurchaseOrder>;
    }) => purchasing.purchaseOrders.update(id, patch, scope),
    onSuccess: (data) => {
      void client.invalidateQueries({ queryKey: ["purchasing"] });
      onSuccess?.(data);
    },
  });
}

export function useCreatePurchaseReturn(
  onSuccess?: (ret: PurchaseReturn) => void,
) {
  const client = useQueryClient();
  const { scope } = useQueryScope();
  return useMutation({
    mutationFn: ({
      data,
      scopeOverride,
    }: {
      data: Omit<PurchaseReturn, "id" | "debitNoteNo">;
      scopeOverride?: typeof scope;
    }) => purchasing.returns.create(data, scopeOverride ?? scope),
    onSuccess: (data) => {
      void client.invalidateQueries({ queryKey: ["purchasing"] });
      void client.invalidateQueries({ queryKey: ["inventory"] });
      onSuccess?.(data);
    },
  });
}
