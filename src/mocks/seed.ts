import type {
  Branch,
  Company,
  Division,
  Group,
  LocaleSettings,
  User,
} from "@/types/domain";

export const group: Group = {
  id: "group-tp",
  name: "TP Group",
  companyIds: ["company-tp"],
};

export const localeSettings: LocaleSettings = {
  country: "India",
  currency: "INR",
  taxSystem: "GST",
  taxCode: "HSN",
  dateFormat: "dd/MM/yyyy",
  financialYearStartMonth: 4,
  language: "en",
};

export const companies: Company[] = [
  {
    id: "company-tp",
    name: "TP Group Building Materials",
    legalName: "TP Group Building Materials Private Limited · placeholder",
    gstin: "32AAAAA0000A1Z5",
    address: "Kalpetta, Wayanad, Kerala",
    invoicePrefix: "TP",
    currency: "INR",
    financialYearStart: "04-01",
  },
];

export const branches: Branch[] = [
  {
    id: "branch-klp",
    companyId: "company-tp",
    name: "Kalpetta",
    type: "showroom",
    address: "Kalpetta, Wayanad, Kerala",
    phones: ["+91 4936 000 101"],
  },
  {
    id: "branch-sby",
    companyId: "company-tp",
    name: "Sulthan Bathery",
    type: "showroom",
    address: "Sulthan Bathery, Wayanad, Kerala",
    phones: ["+91 4936 000 102"],
  },
  {
    id: "branch-clt",
    companyId: "company-tp",
    name: "Calicut",
    type: "warehouse",
    address: "Calicut, Kerala",
    phones: ["+91 495 000 103"],
  },
];

const allBranches = branches.map((branch) => branch.id);

/**
 * PDF 1 §5 categories, shared across every branch. `hardware` is kept as an
 * id so seeded product fallbacks stay valid.
 */
export const divisions: Division[] = [
  {
    id: "tiles",
    name: "Tiles",
    slug: "tiles",
    sharedAcrossGroup: true,
    branchIds: allBranches,
  },
  {
    id: "sanitary",
    name: "Sanitaryware",
    slug: "sanitary",
    sharedAcrossGroup: true,
    branchIds: allBranches,
  },
  {
    id: "pipes",
    name: "Pipes & Fittings",
    slug: "pipes-fittings",
    sharedAcrossGroup: true,
    branchIds: allBranches,
  },
  {
    id: "paints",
    name: "Paints",
    slug: "paints",
    sharedAcrossGroup: true,
    branchIds: allBranches,
  },
  {
    id: "plywood",
    name: "Plywood & Boards",
    slug: "plywood-boards",
    sharedAcrossGroup: true,
    branchIds: allBranches,
  },
  {
    id: "electrical",
    name: "Electricals",
    slug: "electrical",
    sharedAcrossGroup: true,
    branchIds: allBranches,
  },
  {
    id: "roofing",
    name: "Roofing",
    slug: "roofing",
    sharedAcrossGroup: true,
    branchIds: allBranches,
  },
  {
    id: "hardware",
    name: "Hardware",
    slug: "hardware",
    sharedAcrossGroup: true,
    branchIds: allBranches,
  },
];

export const demoUsers: User[] = [
  {
    id: "user-01",
    name: "Thomas Paul",
    email: "owner@tpgroup.in",
    roleId: "owner-admin",
    companyAccess: companies.map((company) => company.id),
    branchAccess: allBranches,
  },
  {
    id: "user-02",
    name: "Sreejith K",
    email: "manager@tpgroup.in",
    roleId: "company-manager",
    companyAccess: ["company-tp"],
    branchAccess: allBranches,
  },
  {
    id: "user-03",
    name: "Vineeth T",
    email: "sales@tpgroup.in",
    roleId: "sales-executive",
    companyAccess: ["company-tp"],
    branchAccess: ["branch-klp"],
  },
  {
    id: "user-04",
    name: "Anand P",
    email: "sales2@tpgroup.in",
    roleId: "sales-executive",
    companyAccess: ["company-tp"],
    branchAccess: ["branch-sby"],
  },
  {
    id: "user-05",
    name: "Shahina M",
    email: "cashier@tpgroup.in",
    roleId: "billing-clerk",
    companyAccess: ["company-tp"],
    branchAccess: ["branch-klp"],
  },
  {
    id: "user-06",
    name: "Binu George",
    email: "store@tpgroup.in",
    roleId: "warehouse-staff",
    companyAccess: ["company-tp"],
    branchAccess: allBranches,
  },
  {
    id: "user-07",
    name: "Manoj Kumar",
    email: "accounts@tpgroup.in",
    roleId: "accountant",
    companyAccess: ["company-tp"],
    branchAccess: allBranches,
  },
];

/**
 * Company and branch for the nth seeded document. The company always owns the
 * branch, so branch-scoped users see their own branch's documents.
 */
export function seedOrg(index: number) {
  const branch = branches[index % branches.length]!;
  return { companyId: branch.companyId, branchId: branch.id };
}
