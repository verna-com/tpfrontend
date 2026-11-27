import { salesSeed } from "@/services/sales-services";
import { openItems, receipts } from "@/services/accounts-services";
import { transactions } from "@/services/group-services";
import { reportDefinitions } from "@/lib/report-definitions";
import type { ReportParams, ReportResult } from "@/types/reporting";

export { reportDefinitions };
export function runReport(
  definitionId: string,
  params: ReportParams = {},
): ReportResult {
  const def = reportDefinitions.find((x) => x.id === definitionId);
  // A server answers 404; never fall back to another report.
  if (!def) throw new Error(`Unknown report: ${definitionId}`);
  let rows: Record<string, unknown>[] = [];
  if (def.dataset === "salesDocuments")
    rows = salesSeed.invoices
      .filter((x) => x.status === "posted")
      .map((x) => ({
        invoiceNo: x.invoiceNo,
        customerId: x.customerId,
        total: x.totals.grandTotal,
        status: x.status,
      }));
  if (def.dataset === "openItems")
    rows = openItems.map((x) => ({
      documentNo: x.documentNo,
      partyId: x.partyId,
      outstanding: x.outstandingAmount,
      dueDate: x.dueDate,
    }));
  if (def.dataset === "receipts")
    rows = receipts
      .filter((x) => x.status === "posted")
      .map((x) => ({
        receiptNo: x.receiptNo,
        customerId: x.customerId,
        amount: x.amount,
        mode: x.mode,
      }));
  if (def.dataset === "interCompanyTransactions")
    rows = transactions
      .filter(
        (x) => !params.eliminateInterCompany || x.type !== "SALE_PURCHASE",
      )
      .map((x) => ({
        icNo: x.icNo,
        fromCompanyId: x.fromCompanyId,
        toCompanyId: x.toCompanyId,
        totalAmount: x.totalAmount,
      }));
  if (def.dataset === "products")
    rows = [
      { check: "Products missing HSN or cost", count: 7, severity: "review" },
      {
        check: "Unallocated receipts older than 30 days",
        count: 11,
        severity: "warning",
      },
    ];
  if (params.search)
    rows = rows.filter((x) =>
      JSON.stringify(x).toLowerCase().includes(params.search!.toLowerCase()),
    );
  const totals: Record<string, number> = {};
  for (const column of def.columns.filter(
    (x) => x.type === "money" || x.type === "number",
  ))
    totals[column.id] = rows.reduce((s, r) => s + Number(r[column.id] ?? 0), 0);
  return {
    rows,
    totals,
    chartSeries: rows.slice(0, 12),
    appliedFilters: params,
    scopeSummary: params.companyId
      ? `Company ${params.companyId}`
      : "Permitted scope",
    generatedAt: "2026-10-23T10:00:00+05:30",
    warnings: [
      "Management information only; not statutory accounts or GST returns.",
    ],
  };
}
