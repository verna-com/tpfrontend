"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  useListQuery,
  useQueryScope,
  type ListOptions,
} from "@/hooks/use-query-scope";
import type { InventoryQuery } from "@/services/ports";
import { services } from "@/services/registry";
import type { StockPostingRequest } from "@/types/inventory";

type InventoryOptions = ListOptions &
  Pick<Partial<InventoryQuery>, "locationId">;

const { inventory } = services;
export const useStockBalances = (options: InventoryOptions = {}) =>
  useListQuery("inventory", "balances", inventory.balances, options);
export const useStockLedger = (options: InventoryOptions = {}) =>
  useListQuery("inventory", "ledger", inventory.movements, options);
export const useLocations = (options: InventoryOptions = {}) =>
  useListQuery("inventory", "locations", inventory.locations, options);
export const useBatches = (options: InventoryOptions = {}) =>
  useListQuery("inventory", "batches", inventory.batches, options);
export const useSerials = (options: InventoryOptions = {}) =>
  useListQuery("inventory", "serials", inventory.serials, options);
export const useTransfers = (options: InventoryOptions = {}) =>
  useListQuery("inventory", "transfers", inventory.transfers, options);
export const useAdjustments = (options: InventoryOptions = {}) =>
  useListQuery("inventory", "adjustments", inventory.adjustments, options);
export const useStockCounts = (options: InventoryOptions = {}) =>
  useListQuery("inventory", "counts", inventory.counts, options);
export const useReorderRules = (options: InventoryOptions = {}) =>
  useListQuery("inventory", "reorder", inventory.reorderRules, options);
export function useCostingSettings() {
  const { scope, key } = useQueryScope();
  return useQuery({
    queryKey: ["inventory", "settings", ...key],
    queryFn: () => inventory.settings.get(scope),
    enabled: Boolean(scope.companyId),
  });
}
export function usePostStockMovement() {
  const client = useQueryClient();
  const { scope } = useQueryScope();
  return useMutation({
    mutationFn: (request: StockPostingRequest) =>
      inventory.movements.post(request, scope),
    onSuccess: () => client.invalidateQueries({ queryKey: ["inventory"] }),
  });
}
