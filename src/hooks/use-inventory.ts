"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  useListQuery,
  useQueryScope,
  type ListOptions,
} from "@/hooks/use-query-scope";
import type { InventoryQuery } from "@/services/ports";
import { services } from "@/services/registry";
import type { Location, StockPostingRequest } from "@/types/inventory";

type InventoryOptions = ListOptions &
  Pick<Partial<InventoryQuery>, "locationId">;

const { inventory } = services;
export const useStockBalances = (options: InventoryOptions = {}) =>
  useListQuery("inventory", "balances", inventory.balances, options);
export const useBatches = (options: InventoryOptions = {}) =>
  useListQuery("inventory", "batches", inventory.batches, options);
export const useStockLedger = (options: InventoryOptions = {}) =>
  useListQuery("inventory", "ledger", inventory.movements, options);
export const useLocations = (options: InventoryOptions = {}) =>
  useListQuery("inventory", "locations", inventory.locations, options);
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
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["inventory"] });
      void client.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useCreateLocation(onSuccess?: (loc: Location) => void) {
  const client = useQueryClient();
  const { scope } = useQueryScope();
  return useMutation({
    mutationFn: (data: Omit<Location, "id">) =>
      inventory.locations.create(data, scope),
    onSuccess: (data) => {
      void client.invalidateQueries({ queryKey: ["inventory", "locations"] });
      onSuccess?.(data);
    },
  });
}

export function useUpdateLocation(onSuccess?: (loc: Location) => void) {
  const client = useQueryClient();
  const { scope } = useQueryScope();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Location> }) =>
      inventory.locations.update(id, patch, scope),
    onSuccess: (data) => {
      void client.invalidateQueries({ queryKey: ["inventory", "locations"] });
      onSuccess?.(data);
    },
  });
}

export function useUpdatePurchaseThreshold(onSuccess?: () => void) {
  const client = useQueryClient();
  const { scope } = useQueryScope();
  return useMutation({
    mutationFn: ({
      variantId,
      locationId,
      purchaseThreshold,
    }: {
      variantId: string;
      locationId: string;
      purchaseThreshold: number;
    }) =>
      inventory.balances.updateThreshold(
        variantId,
        locationId,
        purchaseThreshold,
        scope,
      ),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["inventory"] });
      void client.invalidateQueries({ queryKey: ["dashboard"] });
      onSuccess?.();
    },
  });
}
