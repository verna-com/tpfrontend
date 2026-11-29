"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  useListQuery,
  useQueryScope,
  type ListOptions,
} from "@/hooks/use-query-scope";
import { services } from "@/services/registry";
import { useIdempotentMutation } from "@/hooks/use-idempotent-mutation";
import type {
  BankAccount,
  Customer,
  Payment,
  PaymentAllocationRequest,
  PaymentModeMaster,
  PaymentTerm,
  Receipt,
  ReceiptRequest,
  SupplierPaymentRequest,
} from "@/types/accounts";

const { accounts } = services;
const workflowKeys = [
  "accounts",
  "sales",
  "purchasing",
  "inventory",
  "dashboard",
  "reports",
];
export const useCustomers = (o: ListOptions = {}) =>
  useListQuery("accounts", "customers", accounts.customers, o);
export const useOpenItems = (o: ListOptions = {}) =>
  useListQuery("accounts", "open-items", accounts.openItems, o);
export const useLedger = (o: ListOptions = {}) =>
  useListQuery("accounts", "ledger", accounts.ledger, o);
export const useReceipts = (o: ListOptions = {}) =>
  useListQuery("accounts", "receipts", accounts.receipts, o);
export const usePayments = (o: ListOptions = {}) =>
  useListQuery("accounts", "payments", accounts.payments, o);
export const useBankAccounts = (o: ListOptions = {}) =>
  useListQuery("accounts", "bank-accounts", accounts.bankAccounts, o);
export const usePaymentModes = (o: ListOptions = {}) =>
  useListQuery("accounts", "payment-modes", accounts.paymentModes, o);
export const usePaymentTerms = (o: ListOptions = {}) =>
  useListQuery("accounts", "payment-terms", accounts.paymentTerms, o);
export function useAccountsSettings() {
  const { scope, key } = useQueryScope();
  return useQuery({
    queryKey: ["accounts", "settings", ...key],
    queryFn: () => accounts.settings.get(scope),
    enabled: Boolean(scope.companyId),
  });
}

export function useRecordReceipt(onSuccess?: (receipt: Receipt) => void) {
  return useIdempotentMutation<Receipt, ReceiptRequest>(
    "accounts.receipt-record",
    (request, scope, options) =>
      accounts.receipts.record(request, scope, options),
    { invalidate: workflowKeys, onSuccess },
  );
}

export function useRecordSupplierPayment(
  onSuccess?: (payment: Payment) => void,
) {
  return useIdempotentMutation<Payment, SupplierPaymentRequest>(
    "accounts.supplier-payment-record",
    (request, scope, options) =>
      accounts.payments.record(request, scope, options),
    { invalidate: workflowKeys, onSuccess },
  );
}

export function useAllocateSupplierPayment(
  onSuccess?: (payment: Payment) => void,
) {
  return useIdempotentMutation<
    Payment,
    { id: string; request: PaymentAllocationRequest }
  >(
    "accounts.supplier-payment-allocate",
    ({ id, request }, scope, options) =>
      accounts.payments.allocate(id, request, scope, options),
    { invalidate: workflowKeys, onSuccess },
  );
}

export function useReconcileAccounts() {
  const client = useQueryClient();
  const { scope } = useQueryScope();
  return useMutation({
    mutationFn: () => accounts.reconcile(scope),
    onSuccess: () => client.invalidateQueries({ queryKey: ["accounts"] }),
  });
}

export function useCreateCustomer(onSuccess?: (customer: Customer) => void) {
  const client = useQueryClient();
  const { scope } = useQueryScope();
  return useMutation({
    mutationFn: (data: Omit<Customer, "id">) =>
      accounts.customers.create(data, scope),
    onSuccess: (data) => {
      void client.invalidateQueries({ queryKey: ["accounts"] });
      void client.invalidateQueries({ queryKey: ["sales"] });
      onSuccess?.(data);
    },
  });
}

export function useUpdateCustomer(onSuccess?: (customer: Customer) => void) {
  const client = useQueryClient();
  const { scope } = useQueryScope();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Customer> }) =>
      accounts.customers.update(id, patch, scope),
    onSuccess: (data) => {
      void client.invalidateQueries({ queryKey: ["accounts"] });
      void client.invalidateQueries({ queryKey: ["sales"] });
      onSuccess?.(data);
    },
  });
}

export function useCreateBankAccount(onSuccess?: (item: BankAccount) => void) {
  const client = useQueryClient();
  const { scope } = useQueryScope();
  return useMutation({
    mutationFn: (data: Omit<BankAccount, "id">) =>
      accounts.bankAccounts.create(data, scope),
    onSuccess: (data) => {
      void client.invalidateQueries({
        queryKey: ["accounts", "bank-accounts"],
      });
      onSuccess?.(data);
    },
  });
}

export function useUpdateBankAccount(onSuccess?: (item: BankAccount) => void) {
  const client = useQueryClient();
  const { scope } = useQueryScope();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<BankAccount> }) =>
      accounts.bankAccounts.update(id, patch, scope),
    onSuccess: (data) => {
      void client.invalidateQueries({
        queryKey: ["accounts", "bank-accounts"],
      });
      onSuccess?.(data);
    },
  });
}

export function useCreatePaymentMode(
  onSuccess?: (item: PaymentModeMaster) => void,
) {
  const client = useQueryClient();
  const { scope } = useQueryScope();
  return useMutation({
    mutationFn: (data: Omit<PaymentModeMaster, "id">) =>
      accounts.paymentModes.create(data, scope),
    onSuccess: (data) => {
      void client.invalidateQueries({
        queryKey: ["accounts", "payment-modes"],
      });
      onSuccess?.(data);
    },
  });
}

export function useUpdatePaymentMode(
  onSuccess?: (item: PaymentModeMaster) => void,
) {
  const client = useQueryClient();
  const { scope } = useQueryScope();
  return useMutation({
    mutationFn: ({
      id,
      patch,
    }: {
      id: string;
      patch: Partial<PaymentModeMaster>;
    }) => accounts.paymentModes.update(id, patch, scope),
    onSuccess: (data) => {
      void client.invalidateQueries({
        queryKey: ["accounts", "payment-modes"],
      });
      onSuccess?.(data);
    },
  });
}

export function useCreatePaymentTerm(onSuccess?: (item: PaymentTerm) => void) {
  const client = useQueryClient();
  const { scope } = useQueryScope();
  return useMutation({
    mutationFn: (data: Omit<PaymentTerm, "id">) =>
      accounts.paymentTerms.create(data, scope),
    onSuccess: (data) => {
      void client.invalidateQueries({
        queryKey: ["accounts", "payment-terms"],
      });
      onSuccess?.(data);
    },
  });
}

export function useUpdatePaymentTerm(onSuccess?: (item: PaymentTerm) => void) {
  const client = useQueryClient();
  const { scope } = useQueryScope();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<PaymentTerm> }) =>
      accounts.paymentTerms.update(id, patch, scope),
    onSuccess: (data) => {
      void client.invalidateQueries({
        queryKey: ["accounts", "payment-terms"],
      });
      onSuccess?.(data);
    },
  });
}
