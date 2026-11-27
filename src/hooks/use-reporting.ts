"use client";
import { useQuery } from "@tanstack/react-query";
import { useEffectiveDemoUser } from "@/hooks/use-org-context";
import { useQueryScope } from "@/hooks/use-query-scope";
import { canOpenRoute } from "@/lib/navigation";
import { hasPermission } from "@/lib/permissions";
import { reportDefinitions } from "@/lib/report-definitions";
import { services } from "@/services/registry";
import type { Permission, User } from "@/types/domain";
import type { ReportDefinition, ReportParams } from "@/types/reporting";

/**
 * A role may run a report when it holds every permission the definition lists
 * and may open the report's page (some reports have a dedicated route).
 */
export function canRunReport(user: User | null, definition: ReportDefinition) {
  return (
    definition.permissions.every((permission) =>
      hasPermission(user, permission as Permission),
    ) && canOpenRoute(user, `/reports/${definition.id}`)
  );
}

/** Report definitions are frontend configuration: the ones this role may run. */
export function useReportDefinitions() {
  const { user } = useEffectiveDemoUser();
  return reportDefinitions.filter((definition) =>
    canRunReport(user, definition),
  );
}

/** Running a report is a request; `enabled: false` skips it (e.g. no access). */
export function useReport(
  id: string,
  params: ReportParams = {},
  enabled = true,
) {
  const { key } = useQueryScope();
  return useQuery({
    queryKey: ["report", id, ...key, params],
    queryFn: () => services.reporting.run(id, params),
    enabled,
  });
}
