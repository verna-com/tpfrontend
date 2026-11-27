export type ReportCategory =
  | "sales"
  | "inventory"
  | "purchase"
  | "receivables"
  | "crm"
  | "group"
  | "quality";
export interface ReportDefinition {
  id: string;
  name: string;
  category: ReportCategory;
  description: string;
  dataset: string;
  columns: {
    id: string;
    label: string;
    type: "text" | "number" | "money" | "percent";
    defaultVisible: boolean;
    requiresPermission?: string;
  }[];
  defaultGrouping?: string;
  permissions: string[];
  definitionNotes: string;
  dataFreshness: "live" | "as-of";
}
export interface ReportParams {
  companyId?: string;
  branchId?: string;
  period?: "today" | "this-month" | "this-fy" | "custom";
  eliminateInterCompany?: boolean;
  groupBy?: string;
  search?: string;
}
export interface ReportResult {
  rows: Record<string, unknown>[];
  totals: Record<string, number>;
  chartSeries: Record<string, unknown>[];
  appliedFilters: ReportParams;
  scopeSummary: string;
  generatedAt: string;
  warnings: string[];
}
