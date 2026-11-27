import { branches, companies, divisions } from "@/mocks/seed";
import type { DemoProduct } from "@/types/domain";

export interface DemoCustomer {
  id: string;
  name: string;
  email: string;
  phone: string;
  companyId: string;
  branchId: string;
  creditLimit: number;
  status: "Active" | "On hold";
}

export interface DemoTransaction {
  id: string;
  number: string;
  type: "Invoice" | "Quotation" | "Sales order" | "Purchase order";
  companyId: string;
  branchId: string;
  divisionId: string;
  amount: number;
  date: string;
  status: "Paid" | "Pending" | "Overdue" | "Draft";
}

const firstNames = [
  "Ananya",
  "Arun",
  "Devika",
  "Faisal",
  "Lakshmi",
  "Meera",
  "Nikhil",
  "Rahul",
  "Suresh",
  "Thomas",
];
const lastNames = [
  "Menon",
  "Nair",
  "Pillai",
  "Joseph",
  "Kurian",
  "Varma",
  "Mathew",
  "Kumar",
  "Das",
  "Raj",
];
const productNames = [
  "Cera Wall Mixer",
  "Kohler Basin",
  "Finolex Cable",
  "Tata Tiscon Bar",
  "Asian Paints Royale",
  "Kajaria Vitrified Tile",
  "Godrej Lock",
  "Hettich Drawer Channel",
];
const brands = [
  "Cera",
  "Kohler",
  "Finolex",
  "Tata",
  "Asian Paints",
  "Kajaria",
  "Godrej",
  "Hettich",
];

export function makeDemoProducts(count: number): DemoProduct[] {
  return Array.from({ length: count }, (_, index) => {
    const branch = branches[index % branches.length] ?? branches[0];
    const branchId = branch?.id ?? "branch-kayamkulam";
    const companyId = branch?.companyId ?? "company-retail";
    const validDivisions = divisions.filter(
      (division) =>
        division.branchIds.includes(branchId) &&
        (division.companyId === undefined || division.companyId === companyId),
    );
    const division =
      validDivisions[index % validDivisions.length] ?? divisions[0];
    const costRupees = 450 + ((index * 89) % 12000);
    return {
      id: `sku-${String(index + 1).padStart(5, "0")}`,
      name: `${productNames[index % productNames.length] ?? "Building material"} ${String((index % 36) + 1).padStart(2, "0")}`,
      sku: `HH-${String(index + 1).padStart(5, "0")}`,
      brand: brands[index % brands.length] ?? "HHYS",
      companyId,
      branchId,
      divisionId: division?.id ?? "hardware",
      quantity: (index * 7) % 240,
      unit: index % 3 === 0 ? "pcs" : index % 3 === 1 ? "box" : "m",
      // Amounts are paise; the selling price is a whole-rupee markup.
      costPrice: costRupees * 100,
      sellingPrice: Math.round(costRupees * 1.22) * 100,
      status:
        index % 11 === 0
          ? "Low stock"
          : index % 31 === 0
            ? "Inactive"
            : "Active",
    } satisfies DemoProduct;
  });
}

export function makeDemoCustomers(count: number): DemoCustomer[] {
  return Array.from({ length: count }, (_, index) => {
    const branch = branches[index % branches.length];
    const first = firstNames[index % firstNames.length] ?? "Ananya";
    const last = lastNames[(index * 3) % lastNames.length] ?? "Menon";
    return {
      id: `customer-${String(index + 1).padStart(5, "0")}`,
      name: `${first} ${last}${index > 9 ? ` ${Math.floor(index / 10)}` : ""}`,
      email: `customer${String(index + 1).padStart(4, "0")}@example.test`,
      phone: `+91 9${String(100000000 + index).slice(-9)}`,
      companyId:
        companies.find((company) => company.id === branch?.companyId)?.id ??
        "company-retail",
      branchId: branch?.id ?? "branch-kayamkulam",
      creditLimit: 25000 + ((index * 14500) % 350000),
      status: index % 19 === 0 ? "On hold" : "Active",
    };
  });
}

export function makeDemoTransactions(count: number): DemoTransaction[] {
  const types: DemoTransaction["type"][] = [
    "Invoice",
    "Quotation",
    "Sales order",
    "Purchase order",
  ];
  const statuses: DemoTransaction["status"][] = [
    "Paid",
    "Pending",
    "Overdue",
    "Draft",
  ];
  return Array.from({ length: count }, (_, index) => {
    const branch = branches[index % branches.length];
    const division = divisions[index % divisions.length];
    return {
      id: `transaction-${String(index + 1).padStart(5, "0")}`,
      number: `HHYS-${String(2026 + Math.floor(index / 500))}-${String(index + 1).padStart(5, "0")}`,
      type: types[index % types.length] ?? "Invoice",
      companyId: branch?.companyId ?? "company-retail",
      branchId: branch?.id ?? "branch-kayamkulam",
      divisionId: division?.id ?? "hardware",
      amount: 3500 + ((index * 7250) % 900000),
      date: new Date(
        Date.UTC(2026, index % 12, (index % 27) + 1),
      ).toISOString(),
      status: statuses[index % statuses.length] ?? "Pending",
    };
  });
}

export function makeDemoProductReferences(
  count: number,
): Array<
  Pick<DemoProduct, "id" | "sku" | "brand" | "divisionId" | "quantity" | "unit">
> {
  return Array.from({ length: count }, (_, index) => ({
    id: `sku-${String(index + 1).padStart(5, "0")}`,
    sku: `HH-${String(index + 1).padStart(5, "0")}`,
    brand: ["Kohler", "Cera", "Tata", "Finolex"][index % 4] ?? "HHYS",
    divisionId: divisions[index % divisions.length]?.id ?? "hardware",
    quantity: (index * 7) % 240,
    unit: index % 2 === 0 ? "pcs" : "box",
  }));
}
