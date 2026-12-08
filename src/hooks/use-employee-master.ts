"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { services } from "@/services/registry";
import type {
  EmployeeInput,
  MasterKind,
  MasterRecord,
} from "@/types/employee-master";

const { employeeMaster } = services;
const root = ["employee-master"] as const;

export function useEmployeeRows() {
  return useQuery({
    queryKey: [...root, "employees"],
    queryFn: () => employeeMaster.employees.list(),
  });
}

export function useSaveEmployee() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: EmployeeInput) => employeeMaster.employees.save(input),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: [...root, "employees"] });
    },
  });
}

export function useDeleteEmployee() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => employeeMaster.employees.remove(id),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: [...root, "employees"] });
    },
  });
}

export function useMasterRows(kind: MasterKind) {
  return useQuery({
    queryKey: [...root, kind],
    queryFn: () => employeeMaster.masters.list(kind),
  });
}

export function useSaveMasterRow(kind: MasterKind) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { id?: string; name: string; active: boolean }) =>
      employeeMaster.masters.save(kind, input),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: [...root, kind] });
    },
  });
}

export function useDeleteMasterRow(kind: MasterKind) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => employeeMaster.masters.remove(kind, id),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: [...root, kind] });
    },
  });
}

/** Name lookup for a master list (status, type or document). */
export function useMasterMap(kind: MasterKind) {
  const query = useMasterRows(kind);
  const map = new Map<string, MasterRecord>(
    (query.data ?? []).map((row) => [row.id, row]),
  );
  return { map, rows: query.data ?? [] };
}
