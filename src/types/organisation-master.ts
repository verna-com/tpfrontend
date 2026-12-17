/**
 * Organisation Master records: the company, the branches of each company, the
 * departments of each branch and the stock locations of each branch. Create
 * them in that order, because every branch needs a company and every
 * department and location needs a branch.
 */
import type { Location } from "@/types/inventory";

export type OrganisationStatus = "active" | "inactive";

export interface OrganisationCompany {
  id: string;
  /** Unique short code, e.g. TPG. */
  code: string;
  name: string;
  address: string;
  companyType: string;
  registerNumber: string;
  businessType: string;
  status: OrganisationStatus;
  createdAt: string;
}

export interface OrganisationBranch {
  id: string;
  /** Unique short code, e.g. KLP. */
  code: string;
  /** The company that owns this branch. */
  companyId: string;
  name: string;
  contactPerson: string;
  mobile: string;
  email: string;
  address: string;
  state: string;
  district: string;
  pincode: string;
  status: OrganisationStatus;
  createdAt: string;
}

export interface OrganisationDepartment {
  id: string;
  companyId: string;
  branchId: string;
  /** Unique inside its company and branch. */
  code: string;
  name: string;
  status: OrganisationStatus;
  createdAt: string;
}

export type CompanyInput = Omit<OrganisationCompany, "id" | "createdAt"> & {
  id?: string;
};

export type BranchInput = Omit<OrganisationBranch, "id" | "createdAt"> & {
  id?: string;
};

export type DepartmentInput = Omit<
  OrganisationDepartment,
  "id" | "createdAt"
> & {
  id?: string;
};

/** A location saved from the Organisation master; the branch decides its company. */
export type LocationInput = Omit<Location, "id" | "companyId"> & {
  id?: string;
  companyId?: string;
};
