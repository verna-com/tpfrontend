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
  /** PDF 1 §2: short branch code used on documents, e.g. KLP / SBY / CLT. */
  code: string;
  name: string;
  type: BranchType;
  address: string;
  /** District for state-level tax handling and printed documents (PDF 1 §2). */
  district?: string;
  pincode?: string;
  /** GSTIN placeholder — legal registration numbers to be confirmed with the client. */
  gstin?: string;
  /** State decides CGST+SGST vs IGST on billing (PDF 1 §14). */
  state?: string;
  phones: string[];
  email?: string;
  /** Bank details printed on quotations and invoices (PDF 1 §2). */
  bankDetails?: string;
  /** Deactivated branches stay in history but leave the scope selectors. */
  status?: "active" | "inactive";
}

export interface Division {
  id: string;
  /** PDF 1 §5 category code, e.g. TIL / SAN / PIP / PNT / PLY / ELE / ROF / HWD. */
  code: string;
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
  /** Optional seed/backend profile photo; local uploads override it. */
  avatarUrl?: string;
  /** PDF 1 §4: hard cap on discount % this user may enter in billing. */
  maxDiscountPct?: number;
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

/** Organization structure the client needs to render scope switchers. */
export interface Organization {
  group: Group;
  companies: Company[];
  branches: Branch[];
  divisions: Division[];
}

/** Everything GET /v1/me returns: the signed-in user and their organization. */
export interface OrgContext extends Organization {
  user: User;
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
  /** Sellable stock at or below the purchase threshold (PDF 2 §4 alert). */
  lowStock: number;
  /** Sellable stock with zero on hand (PDF 2 §4 alert). */
  outOfStock: number;
  chart: Array<{ month: string; income: Paise; expense: Paise }>;
  activity: DashboardActivity[];
}

export type MockErrorState = { enabled: boolean; message?: string };
