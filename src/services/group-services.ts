import { scopedPage, type MockListParams } from "@/services/mock-list";
import type {
  BranchProfile,
  CompanyProfile,
  ConsolidationSettings,
  DivisionAssignment,
  Group,
  InterCompanyRelationship,
  InterCompanySettlement,
  InterCompanyTransaction,
  PartyCompanyProfile,
  SharedMasterPolicy,
  UserScope,
} from "@/types/group";
const companies: CompanyProfile[] = [
  {
    id: "company-tiles",
    name: "TP Tiles",
    legalName: "TP Tiles Private Limited",
    companyType: "trading",
    gstRegistrations: [
      {
        gstin: "32AABCT1001A1Z5",
        stateCode: "32",
        isPrimary: true,
        effectiveFrom: "2020-01-01",
      },
    ],
    panNumber: "AABCT1001A",
    bankAccountIds: ["bank-1"],
    defaultPriceListId: "price-retail",
    interCompanyEnabled: true,
    status: "active",
  },
  {
    id: "company-fittings",
    name: "TP Fittings",
    legalName: "TP Fittings Private Limited",
    companyType: "trading",
    gstRegistrations: [
      {
        gstin: "32AABCF1002A1Z4",
        stateCode: "32",
        isPrimary: true,
        effectiveFrom: "2020-01-01",
      },
    ],
    panNumber: "AABCF1002A",
    bankAccountIds: ["bank-2"],
    defaultPriceListId: "price-retail",
    interCompanyEnabled: true,
    status: "active",
  },
  {
    id: "company-materials",
    name: "TP Materials",
    legalName: "TP Materials Private Limited",
    companyType: "trading",
    gstRegistrations: [
      {
        gstin: "29AABCM1003A1Z3",
        stateCode: "29",
        isPrimary: true,
        effectiveFrom: "2020-01-01",
      },
    ],
    panNumber: "AABCM1003A",
    bankAccountIds: ["bank-3"],
    defaultPriceListId: "price-retail",
    interCompanyEnabled: true,
    status: "active",
  },
];
const branches: BranchProfile[] = [
  {
    id: "branch-kayamkulam",
    companyId: companies[0]!.id,
    name: "Kalpetta",
    address: "Kalpetta, Kerala",
    operatingCompanyIds: companies.slice(0, 2).map((x) => x.id),
    isSharedPremises: true,
    managerUserId: "user-2",
    openingHours: "09:00–19:00",
  },
  {
    id: "branch-kollam",
    companyId: companies[0]!.id,
    name: "Sulthan Bathery",
    address: "Sulthan Bathery, Kerala",
    operatingCompanyIds: [companies[0]!.id, companies[2]!.id],
    isSharedPremises: true,
    managerUserId: "user-3",
    openingHours: "09:00–19:00",
  },
  {
    id: "branch-kochi",
    companyId: companies[2]!.id,
    name: "Calicut",
    address: "Calicut, Kerala",
    operatingCompanyIds: companies.map((x) => x.id),
    isSharedPremises: true,
    managerUserId: "user-4",
    openingHours: "09:00–20:00",
  },
];
const group: Group = {
  id: "group-tp",
  name: "TP Group",
  baseCurrency: "INR",
  defaultFinancialYearStart: "04-01",
  settings: { eliminateInterCompany: true, creditExposurePolicy: "both" },
};
const assignments: DivisionAssignment[] = Array.from(
  { length: 33 },
  (_, i) => ({
    id: `assignment-${i + 1}`,
    divisionId: `division-${(i % 11) + 1}`,
    companyId: branches[i % branches.length]!.companyId,
    branchId: branches[i % branches.length]!.id,
    effectiveFrom: "2026-04-01",
  }),
);
const relationships: InterCompanyRelationship[] = companies.flatMap((from, i) =>
  companies
    .filter((_, j) => i !== j)
    .map((to, j) => ({
      id: `relationship-${i}-${j}`,
      fromCompanyId: from.id,
      toCompanyId: to.id,
      allowedFlows: ["stock-transfer", "sale-purchase", "service-charge"],
      pricingRule: {
        basis: j % 2 ? "cost-plus-percent" : "at-cost",
        markupPercent: j % 2 ? 5 : undefined,
      },
      taxTreatment: {
        mode: "taxable-supply",
        notes: "Confirm with accountant",
      },
      settlementTerms: { days: 30, mode: "adjustment" },
      autoMirrorDocuments: true,
      isActive: true,
    })),
);
const transactions: InterCompanyTransaction[] = Array.from(
  { length: 150 },
  (_, i) => {
    const from = companies[i % 3]!.id;
    const to = companies[(i + 1) % 3]!.id;
    return {
      id: `ic-${i + 1}`,
      icNo: `IC-${String(i + 1).padStart(5, "0")}`,
      type: (
        [
          "STOCK_TRANSFER",
          "SALE_PURCHASE",
          "SERVICE_CHARGE",
          "COST_SHARE",
        ] as const
      )[i % 4]!,
      fromCompanyId: from,
      toCompanyId: to,
      originDocumentRef: `origin-${i + 1}`,
      mirrorDocumentRef: `mirror-${i + 1}`,
      amountExcludingTax: (100000 + i * 1000) * 100,
      taxAmount: (18000 + i * 180) * 100,
      totalAmount: (118000 + i * 1180) * 100,
      pricingBasis: i % 2 ? "cost-plus-5%" : "at-cost",
      status: (
        ["settled", "dispatched", "received", "disputed", "invoiced"] as const
      )[i % 5]!,
      settledAmount:
        i % 5 === 0 ? (118000 + i * 1180) * 100 : i % 3 === 0 ? 5000000 : 0,
      disputeNote:
        i % 17 === 0 ? "Seeded mismatch for reconciliation" : undefined,
      createdAt: "2026-10-23",
      dummy: true,
    };
  },
);
const settlements: InterCompanySettlement[] = Array.from(
  { length: 30 },
  (_, i) => ({
    id: `settlement-${i + 1}`,
    settlementNo: `ICS-${String(i + 1).padStart(4, "0")}`,
    fromCompanyId: companies[i % 3]!.id,
    toCompanyId: companies[(i + 1) % 3]!.id,
    date: "2026-10-23",
    mode: i % 2 ? "adjustment" : "bank",
    amount: (50000 + i * 1000) * 100,
    allocations: [
      {
        icTransactionId: transactions[i]!.id,
        amount: (50000 + i * 1000) * 100,
      },
    ],
    status: i % 7 === 0 ? "draft" : "posted",
  }),
);
const scopes: UserScope[] = Array.from({ length: 15 }, (_, i) => ({
  userId: `user-${i + 1}`,
  companyAccess: [
    {
      companyId: companies[i % 3]!.id,
      role: i === 0 ? "owner" : "manager",
      branchIds: [branches[i % 3]!.id],
      divisionIds: [`division-${(i % 11) + 1}`],
      canViewGroup: i === 0 || i === 5,
    },
  ],
  defaultCompanyId: companies[i % 3]!.id,
  defaultBranchId: branches[i % 3]!.id,
}));
const partyProfiles: PartyCompanyProfile[] = Array.from(
  { length: 180 },
  (_, i) => ({
    id: `party-profile-${i + 1}`,
    partyId: `customer-${(i % 60) + 1}`,
    partyType: "customer",
    companyId: companies[i % 3]!.id,
    creditLimit: (500000 + (i % 5) * 100000) * 100,
    creditDays: 30 + (i % 3) * 15,
    priceListId: "price-retail",
    paymentTerms: "Net 30",
    status: "active",
    creditHold: i % 19 === 0,
    balance: i % 4 ? 0 : (100000 + i * 1000) * 100,
  }),
);
const policies: SharedMasterPolicy[] = [
  "customers",
  "suppliers",
  "products",
  "brands",
  "price-lists",
  "tax",
  "units",
  "categories",
].map((master) => ({
  master: master as SharedMasterPolicy["master"],
  scope: master === "price-lists" ? "company-owned" : "group-shared",
  editRights: master === "customers" ? "group-admin" : "owning-company",
}));
const settings: ConsolidationSettings = {
  eliminateInterCompany: true,
  consolidationBasis: "documents",
  showCompanyBreakdown: true,
  fiscalYearAlignment: "group",
};
type Params = MockListParams;
// Simple read-only lists share the mock server's scope rules.
function list<T extends object>(rows: T[], params: Params) {
  return Promise.resolve(scopedPage(rows, params));
}
export const groupService = { get: async () => group };
export const companyService = {
  list: (p: Params) => list(companies, p),
  get: async (id: string) => companies.find((x) => x.id === id),
};
export const branchService = { list: (p: Params) => list(branches, p) };
export const divisionAssignmentService = {
  list: (p: Params) => list(assignments, p),
};
export const userScopeService = { list: (p: Params) => list(scopes, p) };
export const sharedMasterPolicyService = {
  list: (p: Params) => list(policies, p),
};
export const partyCompanyProfileService = {
  list: (p: Params) => list(partyProfiles, p),
};
export const relationshipService = {
  list: (p: Params) => list(relationships, p),
};
export const interCompanyTransactionService = {
  list: (p: Params) => list(transactions, p),
};
export const settlementService = { list: (p: Params) => list(settlements, p) };
export const consolidationSettingsService = { get: async () => settings };
export { companies, branches, transactions, partyProfiles };
