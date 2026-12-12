/**
 * In-memory Organisation Master store for the demo. It lives in the browser
 * tab, so the demo data resets on reload like the other seeds.
 */
import type {
  BranchInput,
  CompanyInput,
  DepartmentInput,
  OrganisationBranch,
  OrganisationCompany,
  OrganisationDepartment,
} from "@/types/organisation-master";

const wait = () => new Promise((resolve) => setTimeout(resolve, 60));
const clone = <T>(value: T): T => structuredClone(value);

const seedCompanies: OrganisationCompany[] = [
  {
    id: "org-company-tpg",
    code: "TPG",
    name: "TP Group Building Materials Private Limited",
    address: "Main Road, Kalpetta, Wayanad, Kerala 673121",
    companyType: "Private Limited",
    registerNumber: "U26999KL2005PTC012345",
    businessType: "Tiles manufacturing / Building materials",
    status: "active",
    createdAt: "2023-04-01T09:30:00.000Z",
  },
  {
    id: "org-company-tpi",
    code: "TPI",
    name: "TP Interiors LLP",
    address: "MG Road, Calicut, Kerala 673001",
    companyType: "Limited Liability Partnership",
    registerNumber: "AAB-2345",
    businessType: "Interior fit-out",
    status: "inactive",
    createdAt: "2024-06-12T09:30:00.000Z",
  },
];

const seedBranches: OrganisationBranch[] = [
  {
    id: "org-branch-klp",
    code: "KLP",
    companyId: "org-company-tpg",
    name: "Kalpetta Showroom",
    contactPerson: "Sreejith K",
    mobile: "+91 98470 11002",
    email: "kalpetta@tpgroup.in",
    address: "Main Road, Kalpetta",
    state: "Kerala",
    district: "Wayanad",
    pincode: "673121",
    status: "active",
    createdAt: "2023-04-02T09:30:00.000Z",
  },
  {
    id: "org-branch-sby",
    code: "SBY",
    companyId: "org-company-tpg",
    name: "Sulthan Bathery Showroom",
    contactPerson: "Rajesh K",
    mobile: "+91 98470 11009",
    email: "bathery@tpgroup.in",
    address: "Mysore Road, Sulthan Bathery",
    state: "Kerala",
    district: "Wayanad",
    pincode: "673592",
    status: "active",
    createdAt: "2023-04-02T09:35:00.000Z",
  },
  {
    id: "org-branch-clt",
    code: "CLT",
    companyId: "org-company-tpg",
    name: "Calicut Warehouse",
    contactPerson: "Manoj Kumar",
    mobile: "+91 98470 11007",
    email: "calicut@tpgroup.in",
    address: "Kallai Road, Calicut",
    state: "Kerala",
    district: "Kozhikode",
    pincode: "673003",
    status: "active",
    createdAt: "2023-05-10T09:30:00.000Z",
  },
  {
    id: "org-branch-knn",
    code: "KNN",
    companyId: "org-company-tpg",
    name: "Kannur Factory",
    contactPerson: "Vineeth T",
    mobile: "+91 98470 11003",
    email: "kannur@tpgroup.in",
    address: "Industrial Estate, Kannur",
    state: "Kerala",
    district: "Kannur",
    pincode: "670004",
    status: "inactive",
    createdAt: "2023-07-18T09:30:00.000Z",
  },
];

const seedDepartments: OrganisationDepartment[] = [
  {
    id: "org-dept-klp-sales",
    companyId: "org-company-tpg",
    branchId: "org-branch-klp",
    code: "SALES",
    name: "Sales",
    status: "active",
    createdAt: "2023-04-03T09:30:00.000Z",
  },
  {
    id: "org-dept-klp-accounts",
    companyId: "org-company-tpg",
    branchId: "org-branch-klp",
    code: "ACC",
    name: "Accounts",
    status: "active",
    createdAt: "2023-04-03T09:35:00.000Z",
  },
  {
    id: "org-dept-sby-sales",
    companyId: "org-company-tpg",
    branchId: "org-branch-sby",
    code: "SALES",
    name: "Sales",
    status: "active",
    createdAt: "2023-04-03T09:40:00.000Z",
  },
  {
    id: "org-dept-clt-dispatch",
    companyId: "org-company-tpg",
    branchId: "org-branch-clt",
    code: "DISP",
    name: "Dispatch",
    status: "active",
    createdAt: "2023-05-11T09:30:00.000Z",
  },
  {
    id: "org-dept-knn-production",
    companyId: "org-company-tpg",
    branchId: "org-branch-knn",
    code: "PROD",
    name: "Production",
    status: "inactive",
    createdAt: "2023-07-19T09:30:00.000Z",
  },
];

let companies = seedCompanies;
let branches = seedBranches;
let departments = seedDepartments;
let nextId = 1;

const sameCode = (value: string, other: string) =>
  value.trim().toLowerCase() === other.trim().toLowerCase();

function fail(message: string): never {
  throw new Error(message);
}

export const organisationMasterService = {
  listCompanies: async (): Promise<OrganisationCompany[]> => {
    await wait();
    return clone(companies);
  },

  saveCompany: async (input: CompanyInput): Promise<OrganisationCompany> => {
    await wait();
    const code = input.code.trim().toUpperCase();
    if (!code) fail("Company code is required");
    if (
      companies.some((row) => row.id !== input.id && sameCode(row.code, code))
    )
      fail(`Company code ${code} already exists`);

    if (input.id) {
      const index = companies.findIndex((row) => row.id === input.id);
      if (index === -1) fail("Company not found");
      const { id, ...rest } = input;
      const { code: _code, ...fields } = rest;
      void _code;
      companies = companies.map((row) =>
        row.id === id ? { ...row, ...fields, code } : row,
      );
      return clone(companies.find((row) => row.id === id)!);
    }

    const created: OrganisationCompany = {
      ...input,
      code,
      id: `org-company-${Date.now()}-${nextId++}`,
      createdAt: new Date().toISOString(),
    };
    companies = [...companies, created];
    return clone(created);
  },

  removeCompany: async (id: string): Promise<void> => {
    await wait();
    if (branches.some((row) => row.companyId === id))
      fail("Remove the branches of this company first");
    companies = companies.filter((row) => row.id !== id);
  },

  listBranches: async (): Promise<OrganisationBranch[]> => {
    await wait();
    return clone(branches);
  },

  saveBranch: async (input: BranchInput): Promise<OrganisationBranch> => {
    await wait();
    const code = input.code.trim().toUpperCase();
    if (!code) fail("Branch code is required");
    const company = companies.find((row) => row.id === input.companyId);
    if (!company) fail("Select the company of this branch");
    if (branches.some((row) => row.id !== input.id && sameCode(row.code, code)))
      fail(`Branch code ${code} already exists`);
    if (!input.id && company.status !== "active")
      fail("Select an active company");

    if (input.id) {
      const index = branches.findIndex((row) => row.id === input.id);
      if (index === -1) fail("Branch not found");
      const { id, ...rest } = input;
      const { code: _code, ...fields } = rest;
      void _code;
      branches = branches.map((row) =>
        row.id === id ? { ...row, ...fields, code } : row,
      );
      return clone(branches.find((row) => row.id === id)!);
    }

    const created: OrganisationBranch = {
      ...input,
      code,
      id: `org-branch-${Date.now()}-${nextId++}`,
      createdAt: new Date().toISOString(),
    };
    branches = [...branches, created];
    return clone(created);
  },

  removeBranch: async (id: string): Promise<void> => {
    await wait();
    if (departments.some((row) => row.branchId === id))
      fail("Remove the departments of this branch first");
    branches = branches.filter((row) => row.id !== id);
  },

  listDepartments: async (): Promise<OrganisationDepartment[]> => {
    await wait();
    return clone(departments);
  },

  saveDepartment: async (
    input: DepartmentInput,
  ): Promise<OrganisationDepartment> => {
    await wait();
    const code = input.code.trim().toUpperCase();
    if (!code) fail("Department code is required");
    const company = companies.find((row) => row.id === input.companyId);
    if (!company) fail("Select the company of this department");
    const branch = branches.find((row) => row.id === input.branchId);
    if (!branch) fail("Select the branch of this department");
    if (branch.companyId !== company.id)
      fail("That branch belongs to another company");
    if (
      departments.some(
        (row) =>
          row.id !== input.id &&
          row.companyId === input.companyId &&
          row.branchId === input.branchId &&
          sameCode(row.code, code),
      )
    )
      fail(`Department code ${code} already exists in this branch`);
    if (!input.id && branch.status !== "active")
      fail("Select an active branch");

    if (input.id) {
      const index = departments.findIndex((row) => row.id === input.id);
      if (index === -1) fail("Department not found");
      const { id, ...rest } = input;
      const { code: _code, ...fields } = rest;
      void _code;
      departments = departments.map((row) =>
        row.id === id ? { ...row, ...fields, code } : row,
      );
      return clone(departments.find((row) => row.id === id)!);
    }

    const created: OrganisationDepartment = {
      ...input,
      code,
      id: `org-dept-${Date.now()}-${nextId++}`,
      createdAt: new Date().toISOString(),
    };
    departments = [...departments, created];
    return clone(created);
  },

  removeDepartment: async (id: string): Promise<void> => {
    await wait();
    departments = departments.filter((row) => row.id !== id);
  },
};
