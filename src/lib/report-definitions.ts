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
  {
    id: "stock-report",
    name: "Stock report",
    category: "inventory",
    description: "Current stock, in/out quantity and low-stock items",
    dataset: "stockBalances",
    columns: [
      { id: "sku", label: "SKU", type: "text", defaultVisible: true },
      {
        id: "productName",
        label: "Product",
        type: "text",
        defaultVisible: true,
      },
      {
        id: "locationId",
        label: "Location",
        type: "text",
        defaultVisible: true,
      },
      { id: "inQty", label: "In qty", type: "number", defaultVisible: true },
      { id: "outQty", label: "Out qty", type: "number", defaultVisible: true },
      {
        id: "onHand",
        label: "Current stock",
        type: "number",
        defaultVisible: true,
      },
    ],
    permissions: ["reports:view"],
    definitionNotes:
      "Derived from posted stock movements across sellable locations.",
    dataFreshness: "live",
  },
  {
    id: "purchase-report",
    name: "Purchase report",
    category: "purchase",
    description: "Purchases by supplier and bill status",
    dataset: "purchaseBills",
    columns: [
      { id: "billNo", label: "Bill", type: "text", defaultVisible: true },
      {
        id: "supplierId",
        label: "Supplier",
        type: "text",
        defaultVisible: true,
      },
      { id: "status", label: "Status", type: "text", defaultVisible: true },
      {
        id: "paymentStatus",
        label: "Payment",
        type: "text",
        defaultVisible: true,
      },
      { id: "total", label: "Total", type: "money", defaultVisible: true },
    ],
    permissions: ["reports:view"],
    definitionNotes: "Supplier bills and payable status in selected scope.",
    dataFreshness: "live",
  },
];
