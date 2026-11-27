"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { services } from "@/services/registry";
import type { AuditEntryInput } from "@/types/audit";

export function useAudit(search = "") {
  return useQuery({
    queryKey: ["audit", search],
    queryFn: () => services.audit.list({ search }),
  });
}
export function useAuditVerification() {
  return useQuery({
    queryKey: ["audit", "verify"],
    queryFn: () => services.audit.verify(),
  });
}
export function useRecordAudit() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: AuditEntryInput) => services.audit.record(input),
    onSuccess: () => client.invalidateQueries({ queryKey: ["audit"] }),
  });
}
