"use client";
import { useQuery } from "@tanstack/react-query";
import {
  useListQuery,
  useQueryScope,
  type ListOptions,
} from "@/hooks/use-query-scope";
import { services } from "@/services/registry";

const { accounts } = services;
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
