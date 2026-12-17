/**
 * In-memory Employee management store for the demo: the three masters
 * (employee status, employee type, document) and the employee list. It lives
 * in the browser tab, so the demo data resets on reload like every other seed.
 */
import type {
  EmployeeInput,
  EmployeeRecord,
  MasterKind,
  MasterRecord,
} from "@/types/employee-master";

const wait = () => new Promise((resolve) => setTimeout(resolve, 80));
const clone = <T>(value: T): T => structuredClone(value);

const statuses: MasterRecord[] = [
  { id: "status-permanent", name: "Permanent", active: true },
  { id: "status-contract", name: "Contract", active: true },
  { id: "status-probation", name: "Probation", active: true },
  { id: "status-temporary", name: "Temporary", active: false },
];

const types: MasterRecord[] = [
  { id: "type-employee", name: "Employee", active: true },
  { id: "type-contractor", name: "Contractor", active: true },
  { id: "type-worker", name: "Worker", active: true },
  { id: "type-apprentice", name: "Apprentice", active: false },
];

const documents: MasterRecord[] = [
  { id: "doc-aadhaar", name: "Aadhaar", active: true },
  { id: "doc-pan", name: "PAN", active: true },
  { id: "doc-dl", name: "Driving licence", active: true },
  { id: "doc-voter", name: "Voter ID", active: true },
  { id: "doc-passport", name: "Passport", active: true },
  { id: "doc-pf", name: "PF number", active: true },
  { id: "doc-esi", name: "ESI number", active: true },
];

const employee = (
  id: string,
  employeeCode: string,
  fullName: string,
  designation: string,
  department: string,
  branch: {
    id: string;
    companyId: string;
    locationId: string;
    location: string;
    code: string;
    attendance: string;
  },
  rest: Partial<EmployeeRecord> = {},
): EmployeeRecord => ({
  id,
  employeeCode,
  fullName,
  designation,
  department,
  companyId: branch.companyId,
  companyName: "TP Group Building Materials Private Limited",
  locationId: branch.locationId,
  location: branch.location,
  branchId: branch.id,
  branchCode: branch.code,
  attendanceLocation: branch.attendance,
  biometricId: `BIO${employeeCode.replace("EMP", "")}`,
  email: `${fullName.toLowerCase().replace(/[^a-z]+/g, ".")}@tpgroup.in`,
  phone: "+91 90000 00000",
  bloodGroup: "O+",
  statusId: "status-permanent",
  typeId: "type-employee",
  documents: [],
  createdAt: "2026-04-01T09:30:00.000Z",
  ...rest,
});

const klp = {
  id: "branch-klp",
  companyId: "company-tp",
  locationId: "branch-klp-main",
  location: "Kalpetta Showroom Main Store",
  code: "KLP",
  attendance: "Kalpetta – Head office",
};
const sby = {
  id: "branch-sby",
  companyId: "company-tp",
  locationId: "branch-sby-main",
  location: "Sulthan Bathery Main Store",
  code: "SBY",
  attendance: "Sulthan Bathery – Branch office",
};
const clt = {
  id: "branch-clt",
  companyId: "company-tp",
  locationId: "branch-clt-main",
  location: "Calicut Main Store",
  code: "CLT",
  attendance: "Calicut – Branch office",
};

const employees: EmployeeRecord[] = [
  employee(
    "emp-01",
    "EMP0001",
    "Thomas Paul",
    "Managing Director",
    "Management",
    klp,
    {
      phone: "+91 98470 11001",
      bloodGroup: "B+",
      createdAt: "2023-04-01T09:30:00.000Z",
      documents: [
        {
          id: "doc-emp-01-1",
          documentId: "doc-aadhaar",
          number: "XXXX XXXX 4412",
        },
        { id: "doc-emp-01-2", documentId: "doc-pan", number: "ABCPT1234K" },
      ],
    },
  ),
  employee(
    "emp-02",
    "EMP0002",
    "Sreejith K",
    "Branch Manager",
    "Operations",
    klp,
    {
      phone: "+91 98470 11002",
      bloodGroup: "O+",
      documents: [
        {
          id: "doc-emp-02-1",
          documentId: "doc-aadhaar",
          number: "XXXX XXXX 7781",
        },
        { id: "doc-emp-02-2", documentId: "doc-pan", number: "AKJPS7788L" },
      ],
    },
  ),
  employee("emp-03", "EMP0003", "Vineeth T", "Sales Executive", "Sales", klp, {
    phone: "+91 98470 11003",
    bloodGroup: "A+",
    typeId: "type-worker",
    documents: [
      {
        id: "doc-emp-03-1",
        documentId: "doc-aadhaar",
        number: "XXXX XXXX 2210",
      },
    ],
  }),
  employee("emp-04", "EMP0004", "Anand P", "Store Keeper", "Warehouse", sby, {
    phone: "+91 98470 11004",
    bloodGroup: "O-",
    typeId: "type-worker",
    statusId: "status-contract",
    documents: [
      {
        id: "doc-emp-04-1",
        documentId: "doc-aadhaar",
        number: "XXXX XXXX 9034",
      },
      { id: "doc-emp-04-2", documentId: "doc-dl", number: "KL12 20190012345" },
    ],
  }),
  employee("emp-05", "EMP0005", "Shahina M", "Cashier", "Accounts", klp, {
    phone: "+91 98470 11005",
    bloodGroup: "AB+",
    documents: [
      { id: "doc-emp-05-1", documentId: "doc-pan", number: "BQTPS4411N" },
    ],
  }),
  employee("emp-06", "EMP0006", "Binu George", "Driver", "Logistics", sby, {
    phone: "+91 98470 11006",
    bloodGroup: "B-",
    typeId: "type-contractor",
    statusId: "status-contract",
    documents: [
      { id: "doc-emp-06-1", documentId: "doc-dl", number: "KL03 20170098765" },
      {
        id: "doc-emp-06-2",
        documentId: "doc-aadhaar",
        number: "XXXX XXXX 6612",
      },
    ],
  }),
  employee("emp-07", "EMP0007", "Manoj Kumar", "Accountant", "Accounts", clt, {
    phone: "+91 98470 11007",
    bloodGroup: "O+",
    documents: [
      { id: "doc-emp-07-1", documentId: "doc-pan", number: "CMNPM9911P" },
    ],
  }),
  employee(
    "emp-08",
    "EMP0008",
    "Divya Menon",
    "HR Executive",
    "Human Resources",
    klp,
    {
      phone: "+91 98470 11008",
      bloodGroup: "A-",
      documents: [
        {
          id: "doc-emp-08-1",
          documentId: "doc-aadhaar",
          number: "XXXX XXXX 5521",
        },
        {
          id: "doc-emp-08-2",
          documentId: "doc-voter",
          number: "KL/09/123/445566",
        },
      ],
    },
  ),
  employee(
    "emp-09",
    "EMP0009",
    "Rajesh K",
    "Site Supervisor",
    "Projects",
    sby,
    {
      phone: "+91 98470 11009",
      bloodGroup: "B+",
      typeId: "type-contractor",
      documents: [
        {
          id: "doc-emp-09-1",
          documentId: "doc-aadhaar",
          number: "XXXX XXXX 8812",
        },
        { id: "doc-emp-09-2", documentId: "doc-pan", number: "DEFPR2233Q" },
        {
          id: "doc-emp-09-3",
          documentId: "doc-dl",
          number: "KL10 20160055443",
        },
      ],
    },
  ),
  employee(
    "emp-10",
    "EMP0010",
    "Fathima Rasheed",
    "Sales Executive",
    "Sales",
    clt,
    {
      phone: "+91 98470 11010",
      bloodGroup: "O+",
      statusId: "status-probation",
      documents: [
        {
          id: "doc-emp-10-1",
          documentId: "doc-aadhaar",
          number: "XXXX XXXX 3341",
        },
      ],
    },
  ),
];

const masters: Record<MasterKind, MasterRecord[]> = {
  statuses,
  types,
  documents,
};

let employeeRows = employees;
let nextMasterId = 1;
let nextEmployee = 11;

export const employeeMasterService = {
  listEmployees: async (): Promise<EmployeeRecord[]> => {
    await wait();
    return clone(employeeRows);
  },

  saveEmployee: async (input: EmployeeInput): Promise<EmployeeRecord> => {
    await wait();
    if (input.id) {
      const index = employeeRows.findIndex((row) => row.id === input.id);
      if (index === -1) throw new Error("Employee not found");
      const { id: _id, ...rest } = input;
      void _id;
      employeeRows = employeeRows.map((row, position) =>
        position === index
          ? { ...row, ...rest, id: row.id, documents: clone(rest.documents) }
          : row,
      );
      return clone(employeeRows[index]!);
    }
    const created: EmployeeRecord = {
      ...clone(input),
      id: `emp-${nextEmployee++}`,
      createdAt: new Date().toISOString(),
    };
    employeeRows = [created, ...employeeRows];
    return clone(created);
  },

  removeEmployee: async (id: string): Promise<void> => {
    await wait();
    employeeRows = employeeRows.filter((row) => row.id !== id);
  },

  listMasters: async (kind: MasterKind): Promise<MasterRecord[]> => {
    await wait();
    return clone(masters[kind]);
  },

  saveMaster: async (
    kind: MasterKind,
    input: { id?: string; name: string; active: boolean },
  ): Promise<MasterRecord> => {
    await wait();
    if (input.id) {
      masters[kind] = masters[kind].map((row) =>
        row.id === input.id
          ? { ...row, name: input.name, active: input.active }
          : row,
      );
      return clone(masters[kind].find((row) => row.id === input.id)!);
    }
    const created: MasterRecord = {
      id: `${kind}-${Date.now()}-${nextMasterId++}`,
      name: input.name,
      active: input.active,
    };
    masters[kind] = [...masters[kind], created];
    return clone(created);
  },

  removeMaster: async (kind: MasterKind, id: string): Promise<void> => {
    await wait();
    masters[kind] = masters[kind].filter((row) => row.id !== id);
  },
};
