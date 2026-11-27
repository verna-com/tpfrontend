import type { Paise } from "@/types/money";
export interface Group {
  id: string;
  name: string;
  companyIds: string[];
}

export type BranchType = "showroom" | "warehouse" | "office";
export type Density = "comfortable" | "compact";
export type Permission = "*" | `${string}:${string}`;

export interface Company {
  id: string;
  name: string;
  legalName: string;
  gstin: string;
  address: string;
  logo?: string;
  invoicePrefix: string;
  currency: string;
  financialYearStart: string;
}

export interface Branch {
  id: string;
  companyId: string;
  name: string;
  type: BranchType;
  address: string;
  phones: string[];
}

export interface Division {
  id: string;
  name: string;
  slug: string;
  sharedAcrossGroup: boolean;
  companyId?: string;
  branchIds: string[];
  status?: "active" | "inactive";
}

export interface Role {
  id: string;
  name: string;
  permissions: Permission[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  roleId: string;
  companyAccess: string[];
  branchAccess: string[];
}

export interface LocaleSettings {
  country: string;
  currency: string;
  taxSystem: string;
  taxCode: string;
  dateFormat: string;
  financialYearStartMonth: number;
  language: string;
}

export interface ListParams {
  companyId: string | null;
  branchId?: string | null;
  divisionId?: string | null;
  allowedCompanyIds?: string[];
  allowedBranchIds?: string[];
  page: number;
  pageSize: number;
  search?: string;
  sort?: { id: string; desc: boolean } | null;
  filters?: Record<string, string | number | boolean | undefined>;
}

export interface ListResult<T> {
  rows: T[];
  page: number;
  pageSize: number;
  total: number;
}

/** Synthetic row for the component showcase; not the Product Master product. */
export interface DemoProduct {
  id: string;
  name: string;
  sku: string;
  brand: string;
  companyId: string;
  branchId: string;
  divisionId: string;
  quantity: number;
  unit: string;
  costPrice: Paise;
  sellingPrice: Paise;
  status: "Active" | "Low stock" | "Inactive";
}

export type DashboardActivity = {
  icon: "FileText" | "PackageCheck" | "Contact";
  title: string;
  meta: string;
} & (
  | { kind: "money"; value: Paise; prefix?: string }
  | { kind: "quantity"; value: number; unit: string }
  | { kind: "label"; value: string }
);

export interface DashboardSnapshot {
  sales: Paise;
  receivables: Paise;
  payables: Paise;
  stockValue: Paise;
  chart: Array<{ month: string; income: Paise; expense: Paise }>;
  activity: DashboardActivity[];
}

export type MockErrorState = { enabled: boolean; message?: string };
