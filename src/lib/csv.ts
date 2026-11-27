// Spreadsheet apps execute cells that start with these characters as formulas.
const formulaTrigger = /^[=+\-@\t\r]/;
const plainNumber = /^-?\d+(\.\d+)?$/;

export type CsvValue = string | number | boolean | null | undefined;

export function escapeCsvCell(value: CsvValue): string {
  if (value === null || value === undefined) return '""';
  let text = String(value);
  if (
    typeof value === "string" &&
    formulaTrigger.test(text) &&
    !plainNumber.test(text)
  )
    text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export function toCsv(rows: CsvValue[][]): string {
  return rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");
}

/** Downloads CSV with a UTF-8 BOM so Excel shows ₹ and Malayalam correctly. */
export function downloadCsv(filename: string, rows: CsvValue[][]) {
  const blob = new Blob(["﻿", toCsv(rows)], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  // Revoking synchronously can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
