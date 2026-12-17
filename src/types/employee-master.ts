/**
 * Employee management: the simple HR masters and the flat employee list the
 * client asked for (status, type, document masters and the employee list).
 */

/** A name-only master row, e.g. "Permanent" or "Aadhaar". */
export interface MasterRecord {
  id: string;
  name: string;
  active: boolean;
}

/** One document held for an employee; the type comes from the document master. */
export interface EmployeeDocument {
  id: string;
  documentId: string;
  number: string;
}

/** One row of the employee list. */
export interface EmployeeRecord {
  id: string;
  employeeCode: string;
  fullName: string;
  designation: string;
  department: string;
  companyId: string;
  companyName: string;
  locationId: string;
  location: string;
  branchId: string;
  branchCode: string;
  biometricId: string;
  /** Office or site where the employee punches attendance. */
  attendanceLocation: string;
  email: string;
  phone: string;
  bloodGroup: string;
  statusId: string;
  typeId: string;
  documents: EmployeeDocument[];
  createdAt: string;
}

export type MasterKind = "statuses" | "types" | "documents";

/** What the employee form submits; the service fills ids and timestamps. */
export type EmployeeInput = Omit<EmployeeRecord, "id" | "createdAt"> & {
  id?: string;
};
