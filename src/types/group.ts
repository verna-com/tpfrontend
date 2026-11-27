import type { Paise } from "@/types/money";
export type CompanyType = "trading" | "showroom" | "service" | "holding";
export type InterCompanyStatus =
  | "draft"
  | "pending-approval"
  | "dispatched"
  | "received"
  | "invoiced"
  | "settled"
  | "disputed"
  | "cancelled"
  | "reversed";
export interface Group {
  id: string;
  name: string;
  baseCurrency: "INR";
  defaultFinancialYearStart: string;
  settings: {
    eliminateInterCompany: boolean;
    creditExposurePolicy: "per-company" | "group" | "both";
  };
}
export interface CompanyProfile {
  id: string;
  name: string;
  legalName: string;
  companyType: CompanyType;
  parentCompanyId?: string;
  gstRegistrations: {
    gstin: string;
    stateCode: string;
    isPrimary: boolean;
    effectiveFrom: string;
  }[];
  panNumber: string;
  bankAccountIds: string[];
  defaultPriceListId: string;
  interCompanyEnabled: boolean;
  status: "active" | "inactive";
}
export interface BranchProfile {
  id: string;
  companyId: string;
  name: string;
  address: string;
  operatingCompanyIds: string[];
  isSharedPremises: boolean;
  managerUserId: string;
  openingHours: string;
}
export interface DivisionAssignment {
  id: string;
  divisionId: string;
  companyId: string;
  branchId: string;
  effectiveFrom: string;
  effectiveTo?: string;
}
export interface UserScope {
  userId: string;
  companyAccess: {
    companyId: string;
    role: string;
    branchIds: string[];
    divisionIds: string[];
    canViewGroup: boolean;
  }[];
  defaultCompanyId: string;
  defaultBranchId: string;
}
export interface SharedMasterPolicy {
  master:
    | "customers"
    | "suppliers"
    | "products"
    | "brands"
    | "price-lists"
    | "tax"
    | "units"
    | "categories";
  scope: "group-shared" | "company-owned" | "hybrid";
  editRights: "group-admin" | "owning-company";
}
export interface PartyCompanyProfile {
  id: string;
  partyId: string;
  partyType: "customer" | "supplier";
  companyId: string;
  creditLimit: Paise;
  creditDays: number;
  priceListId?: string;
  paymentTerms: string;
  status: "active" | "inactive";
  creditHold: boolean;
  balance: Paise;
}
export interface InterCompanyRelationship {
  id: string;
  fromCompanyId: string;
  toCompanyId: string;
  allowedFlows: string[];
  pricingRule: {
    basis: "at-cost" | "cost-plus-percent" | "price-list" | "manual";
    markupPercent?: number;
    priceListId?: string;
  };
  taxTreatment: {
    mode: "taxable-supply" | "non-supply" | "as-configured";
    notes: string;
  };
  settlementTerms: { days: number; mode: "cash" | "adjustment" };
  autoMirrorDocuments: boolean;
  isActive: boolean;
}
export interface InterCompanyTransaction {
  id: string;
  icNo: string;
  type: "STOCK_TRANSFER" | "SALE_PURCHASE" | "SERVICE_CHARGE" | "COST_SHARE";
  fromCompanyId: string;
  toCompanyId: string;
  originDocumentRef: string;
  mirrorDocumentRef?: string;
  amountExcludingTax: Paise;
  taxAmount: Paise;
  totalAmount: Paise;
  pricingBasis: string;
  status: InterCompanyStatus;
  settledAmount: Paise;
  disputeNote?: string;
  createdAt: string;
  dummy?: boolean;
}
export interface InterCompanySettlement {
  id: string;
  settlementNo: string;
  fromCompanyId: string;
  toCompanyId: string;
  date: string;
  mode: "bank" | "cash" | "adjustment";
  amount: Paise;
  allocations: { icTransactionId: string; amount: number }[];
  status: "draft" | "posted" | "cancelled";
}
export interface ConsolidationSettings {
  eliminateInterCompany: boolean;
  consolidationBasis: "documents" | "ledger";
  showCompanyBreakdown: boolean;
  fiscalYearAlignment: "company" | "group";
}
