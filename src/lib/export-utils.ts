import { formatINR } from "@/lib/formatters";
import type { SalesInvoice } from "@/types/sales";

function triggerDownload(bytes: Uint8Array, filename: string, mime: string) {
  const blob = new Blob([bytes as unknown as BlobPart], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/** Generate and download a printable A4 GST Tax Invoice PDF for a posted invoice. */
export async function downloadGstInvoicePdf(
  invoice: SalesInvoice,
  meta: {
    companyName: string;
    companyGstin: string;
    branchName: string;
    branchAddress: string;
    customerName: string;
    customerGstin?: string;
  },
) {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const page = doc.addPage([595, 842]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  let y = 800;
  const draw = (
    text: string,
    x: number,
    size = 10,
    isBold = false,
    color = rgb(0.1, 0.1, 0.1),
  ) => {
    page.drawText(text, {
      x,
      y,
      size,
      font: isBold ? bold : font,
      color,
    });
  };

  draw(
    invoice.invoiceType === "cash-memo" ? "CASH MEMO" : "TAX INVOICE",
    40,
    16,
    true,
  );
  draw(invoice.invoiceNo, 410, 13, true);
  y -= 20;
  draw(meta.companyName, 40, 11, true);
  draw(`Date: ${(invoice.postedAt ?? invoice.dueDate).slice(0, 10)}`, 410, 9);
  y -= 14;
  draw(`${meta.branchName} · ${meta.branchAddress}`, 40, 9);
  y -= 12;
  draw(`GSTIN: ${meta.companyGstin}`, 40, 9);
  draw(
    `Supply: ${invoice.supplyType === "intra-state" ? "Intra-State (CGST+SGST)" : "Inter-State (IGST)"}`,
    360,
    9,
  );

  y -= 22;
  page.drawLine({
    start: { x: 40, y },
    end: { x: 555, y },
    thickness: 1,
    color: rgb(0.8, 0.8, 0.8),
  });
  y -= 16;
  draw(`Bill To: ${meta.customerName}`, 40, 10, true);
  if (meta.customerGstin) {
    y -= 13;
    draw(`Customer GSTIN: ${meta.customerGstin}`, 40, 9);
  }

  y -= 22;
  page.drawRectangle({
    x: 40,
    y: y - 4,
    width: 515,
    height: 18,
    color: rgb(0.94, 0.95, 0.97),
  });
  draw("Item / HSN", 45, 9, true);
  draw("Qty", 270, 9, true);
  draw("Rate", 325, 9, true);
  draw("Tax", 405, 9, true);
  draw("Total", 485, 9, true);
  y -= 22;

  for (const line of invoice.lines) {
    if (y < 120) break;
    draw(`${line.description.slice(0, 36)} (${line.hsnCode})`, 45, 9);
    draw(`${line.quantity} ${line.unit}`, 270, 9);
    draw(formatINR(line.rate), 325, 9);
    draw(formatINR(line.cgst + line.sgst + line.igst), 405, 9);
    draw(formatINR(line.lineTotal), 485, 9);
    y -= 16;
  }

  y -= 10;
  page.drawLine({
    start: { x: 40, y },
    end: { x: 555, y },
    thickness: 1,
    color: rgb(0.8, 0.8, 0.8),
  });
  y -= 18;
  draw("Taxable Value:", 360, 9);
  draw(formatINR(invoice.totals.taxableValue), 485, 9);
  y -= 14;
  if (invoice.totals.cgst > 0 || invoice.totals.sgst > 0) {
    draw("CGST + SGST:", 360, 9);
    draw(formatINR(invoice.totals.cgst + invoice.totals.sgst), 485, 9);
    y -= 14;
  }
  if (invoice.totals.igst > 0) {
    draw("IGST:", 360, 9);
    draw(formatINR(invoice.totals.igst), 485, 9);
    y -= 14;
  }
  draw("Grand Total:", 360, 11, true);
  draw(formatINR(invoice.totals.grandTotal), 485, 11, true);
  y -= 16;
  draw(`Amount in words: ${invoice.totals.amountInWords}`, 40, 8);
  y -= 14;
  draw(
    `Payment status: ${invoice.paymentStatus.toUpperCase()} · Paid: ${formatINR(invoice.paidAmount)} · Balance: ${formatINR(invoice.balanceAmount)}`,
    40,
    9,
  );

  const bytes = await doc.save();
  triggerDownload(
    bytes,
    `${invoice.invoiceNo.replaceAll("/", "-")}.pdf`,
    "application/pdf",
  );
}

/** Export a tabular report to PDF using pdf-lib. */
export async function exportReportToPdf(
  title: string,
  columns: { key: string; label: string }[],
  rows: Record<string, unknown>[],
) {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  let page = doc.addPage([595, 842]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  let y = 800;
  page.drawText(title, { x: 40, y, size: 14, font: bold });
  y -= 16;
  page.drawText(
    `Generated: ${new Date().toISOString().slice(0, 10)} · ${rows.length} rows`,
    {
      x: 40,
      y,
      size: 9,
      font,
      color: rgb(0.4, 0.4, 0.4),
    },
  );
  y -= 20;

  const colWidth = Math.floor(515 / Math.max(1, columns.length));
  const drawRow = (vals: string[], isHeader = false) => {
    vals.forEach((val, idx) => {
      page.drawText(val.slice(0, 22), {
        x: 40 + idx * colWidth,
        y,
        size: 8,
        font: isHeader ? bold : font,
      });
    });
  };

  drawRow(
    columns.map((c) => c.label),
    true,
  );
  y -= 14;

  for (const row of rows.slice(0, 200)) {
    if (y < 50) {
      page = doc.addPage([595, 842]);
      y = 800;
    }
    drawRow(
      columns.map((c) => {
        const val = row[c.key];
        if (
          typeof val === "number" &&
          (c.key.toLowerCase().includes("amount") ||
            c.key === "total" ||
            c.key === "outstanding")
        ) {
          return formatINR(val);
        }
        return String(val ?? "—");
      }),
    );
    y -= 13;
  }

  const bytes = await doc.save();
  triggerDownload(
    bytes,
    `${title.toLowerCase().replace(/\s+/g, "-")}.pdf`,
    "application/pdf",
  );
}

/** Export a tabular report to Excel (.xlsx) using write-excel-file. */
export async function exportReportToExcel(
  filename: string,
  columns: { key: string; label: string }[],
  rows: Record<string, unknown>[],
) {
  const headerRow = columns.map((c) => ({
    value: c.label,
    fontWeight: "bold" as const,
  }));
  const dataRows = rows.map((row) =>
    columns.map((c) => {
      const val = row[c.key];
      if (
        typeof val === "number" &&
        (c.key.toLowerCase().includes("amount") ||
          c.key === "total" ||
          c.key === "outstanding")
      ) {
        return { type: Number, value: Number((val / 100).toFixed(2)) };
      }
      if (typeof val === "number") return { type: Number, value: val };
      return { type: String, value: String(val ?? "") };
    }),
  );

  const { default: writeXlsxFile } = await import("write-excel-file/browser");
  await writeXlsxFile([headerRow, ...dataRows]).toFile(`${filename}.xlsx`);
}
