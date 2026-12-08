"use client";
import { services } from "@/services/registry";
import { useListQuery, type ListOptions } from "@/hooks/use-query-scope";

const { administration } = services;

/** Read-only audit trail of user actions across modules. */
export const useAuditLogs = (options: ListOptions = {}) =>
  useListQuery(
    "administration",
    "auditLogs",
    administration.auditLogs,
    options,
  );
