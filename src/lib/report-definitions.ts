/** Report catalogue shown in the UI. Running a report is a data request. */
import type { ReportDefinition } from "@/types/reporting";

export const reportDefinitions: ReportDefinition[] = [
  {
    id: "sales-register",
    name: "Sales register",
    category: "sales",
    description: "Invoice-wise sales with tax and totals",
    dataset: "salesDocuments",
    columns: [
      { id: "invoiceNo", label: "Invoice", type: "text", defaultVisible: true },
      {
        id: "customerId",
        label: "Customer",
        type: "text",
        defaultVisible: true,
      },
      { id: "total", label: "Total", type: "money", defaultVisible: true },
      { id: "status", label: "Status", type: "text", defaultVisible: true },
    ],
    permissions: ["reports:view"],
    definitionNotes:
      "Posted invoice totals after returns are excluded from this register.",
    dataFreshness: "as-of",
  },
  {
    id: "receivables-ageing",
    name: "Customer ageing",
    category: "receivables",
    description: "Open customer balances by due date",
    dataset: "openItems",
    columns: [
      {
        id: "documentNo",
        label: "Document",
        type: "text",
        defaultVisible: true,
      },
      { id: "partyId", label: "Customer", type: "text", defaultVisible: true },
      {
        id: "outstanding",
        label: "Outstanding",
        type: "money",
        defaultVisible: true,
      },
      { id: "dueDate", label: "Due date", type: "text", defaultVisible: true },
    ],
    permissions: ["reports:view"],
    definitionNotes:
      "Outstanding equals original amount minus posted allocations.",
    dataFreshness: "live",
  },
  {
    id: "collections-register",
    name: "Collections register",
    category: "receivables",
    description: "Posted receipts by mode",
    dataset: "receipts",
    columns: [
      { id: "receiptNo", label: "Receipt", type: "text", defaultVisible: true },
      {
        id: "customerId",
        label: "Customer",
        type: "text",
        defaultVisible: true,
      },
      { id: "amount", label: "Amount", type: "money", defaultVisible: true },
      { id: "mode", label: "Mode", type: "text", defaultVisible: true },
    ],
    permissions: ["reports:view"],
    definitionNotes: "Sum of posted receipts in the selected scope and period.",
    dataFreshness: "live",
  },
];
