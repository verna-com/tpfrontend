import type {
  Branch,
  Company,
  Division,
  Group,
  LocaleSettings,
  User,
} from "@/types/domain";

export const group: Group = {
  id: "group-hhys",
  name: "HHYS Inframart",
  companyIds: ["company-retail", "company-interiors", "company-trading"],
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
    id: "company-retail",
    name: "HHYS Retail Group · placeholder",
    legalName: "HHYS Retail Private Limited · placeholder",
    gstin: "32AAAAA0000A1Z5",
    address: "Kayamkulam, Alappuzha, Kerala",
    invoicePrefix: "HRT",
    currency: "INR",
    financialYearStart: "04-01",
  },
  {
    id: "company-interiors",
    name: "Niche Interiors · placeholder",
    legalName: "Niche Interiors by HHYS · placeholder",
    gstin: "32BBBBB0000B1Z4",
    address: "Kochi, Kerala",
    invoicePrefix: "NIC",
    currency: "INR",
    financialYearStart: "04-01",
  },
  {
    id: "company-trading",
    name: "HHYS Materials Trading · placeholder",
    legalName: "HHYS Building Materials Trading Company · placeholder",
    gstin: "32CCCCC0000C1Z3",
    address: "Kerala, India",
    invoicePrefix: "HMT",
    currency: "INR",
    financialYearStart: "04-01",
  },
];

export const branches: Branch[] = [
  {
    id: "branch-kayamkulam",
    companyId: "company-retail",
    name: "Kayamkulam",
    type: "showroom",
    address: "Kayamkulam, Alappuzha, Kerala",
    phones: ["+91 479 000 0101"],
  },
  {
    id: "branch-kollam",
    companyId: "company-retail",
    name: "Kollam",
    type: "showroom",
    address: "NH 47, Pallimukku, Kollam, Kerala",
    phones: ["+91 474 000 0102"],
  },
  {
    id: "branch-kochi",
    companyId: "company-interiors",
    name: "Niche Interiors · Kochi",
    type: "showroom",
    address: "Kochi, Kerala",
    phones: ["+91 484 000 0103"],
  },
];

const allBranches = branches.map((branch) => branch.id);
export const divisions: Division[] = [
  {
    id: "kohler",
    name: "Kohler Exclusive Showroom",
    slug: "kohler-exclusive-showroom",
    sharedAcrossGroup: false,
    companyId: "company-interiors",
    branchIds: ["branch-kochi"],
  },
  {
    id: "steel",
    name: "SS Steel Division",
    slug: "ss-steel-division",
    sharedAcrossGroup: false,
    companyId: "company-retail",
    branchIds: ["branch-kayamkulam", "branch-kollam"],
  },
  {
    id: "hardware",
    name: "Hardware",
    slug: "hardware",
    sharedAcrossGroup: true,
    branchIds: ["branch-kayamkulam", "branch-kollam"],
  },
  {
    id: "steel-cement",
    name: "Steel & Cement",
    slug: "steel-cement",
    sharedAcrossGroup: true,
    branchIds: allBranches.slice(0, 2),
  },
  {
    id: "roofing",
    name: "Roofing Structural",
    slug: "roofing-structural",
    sharedAcrossGroup: false,
    companyId: "company-retail",
    branchIds: ["branch-kollam"],
  },
  {
    id: "paints",
    name: "Paints & Coatings",
    slug: "paints-coatings",
    sharedAcrossGroup: true,
    branchIds: ["branch-kayamkulam", "branch-kochi"],
  },
  {
    id: "sanitary",
    name: "Sanitary",
    slug: "sanitary",
    sharedAcrossGroup: true,
    branchIds: allBranches,
  },
  {
    id: "electrical",
    name: "Electrical & Lighting",
    slug: "electrical-lighting",
    sharedAcrossGroup: true,
    branchIds: ["branch-kayamkulam", "branch-kollam"],
  },
  {
    id: "tiles",
    name: "Tiles",
    slug: "tiles",
    sharedAcrossGroup: true,
    branchIds: allBranches,
  },
  {
    id: "door-lock",
    name: "Door Lock",
    slug: "door-lock",
    sharedAcrossGroup: false,
    companyId: "company-retail",
    branchIds: ["branch-kayamkulam"],
  },
  {
    id: "modular-kitchen",
    name: "Modular Kitchen",
    slug: "modular-kitchen",
    sharedAcrossGroup: false,
    companyId: "company-interiors",
    branchIds: ["branch-kochi"],
  },
];

export const demoUsers: User[] = [
  {
    id: "user-01",
    name: "Arun Menon",
    email: "arun@hhys.in",
    roleId: "owner-admin",
    companyAccess: companies.map((company) => company.id),
    branchAccess: allBranches,
  },
  {
    id: "user-02",
    name: "Lakshmi Nair",
    email: "lakshmi@hhys.in",
    roleId: "company-manager",
    companyAccess: ["company-retail"],
    branchAccess: ["branch-kayamkulam", "branch-kollam"],
  },
  {
    id: "user-03",
    name: "Rahul Varma",
    email: "rahul@hhys.in",
    roleId: "company-manager",
    companyAccess: ["company-interiors"],
    branchAccess: ["branch-kochi"],
  },
  {
    id: "user-04",
    name: "Suresh Pillai",
    email: "suresh@hhys.in",
    roleId: "branch-manager",
    companyAccess: ["company-retail"],
    branchAccess: ["branch-kayamkulam"],
  },
  {
    id: "user-05",
    name: "Anjali Thomas",
    email: "anjali@hhys.in",
    roleId: "branch-manager",
    companyAccess: ["company-retail"],
    branchAccess: ["branch-kollam"],
  },
  {
    id: "user-06",
    name: "Nikhil Kumar",
    email: "nikhil@hhys.in",
    roleId: "sales-executive",
    companyAccess: ["company-retail"],
    branchAccess: ["branch-kayamkulam"],
  },
  {
    id: "user-07",
    name: "Meera Joseph",
    email: "meera@hhys.in",
    roleId: "sales-executive",
    companyAccess: ["company-interiors"],
    branchAccess: ["branch-kochi"],
  },
  {
    id: "user-08",
    name: "Biju Mathew",
    email: "biju@hhys.in",
    roleId: "billing-clerk",
    companyAccess: ["company-retail"],
    branchAccess: ["branch-kollam"],
  },
  {
    id: "user-09",
    name: "Shyam Das",
    email: "shyam@hhys.in",
    roleId: "warehouse-staff",
    companyAccess: ["company-retail"],
    branchAccess: ["branch-kayamkulam", "branch-kollam"],
  },
  {
    id: "user-10",
    name: "Riya Suresh",
    email: "riya@hhys.in",
    roleId: "purchase-officer",
    companyAccess: ["company-retail"],
    branchAccess: ["branch-kayamkulam", "branch-kollam"],
  },
  {
    id: "user-11",
    name: "Joseph Kurian",
    email: "joseph@hhys.in",
    roleId: "accountant",
    companyAccess: companies.map((company) => company.id),
    branchAccess: allBranches,
  },
  {
    id: "user-12",
    name: "Devika Raj",
    email: "devika@hhys.in",
    roleId: "viewer",
    companyAccess: ["company-retail"],
    branchAccess: ["branch-kayamkulam"],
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
