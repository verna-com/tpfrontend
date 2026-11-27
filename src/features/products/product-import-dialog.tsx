"use client";

import { useMemo, useState } from "react";
import type { ChangeEvent } from "react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/primitives";
import { downloadCsv } from "@/lib/csv";
import { messages } from "@/lib/messages";
import type { Product } from "@/types/product-master";

export type ImportProductDraft = Omit<Product, "id">;

const maxImportBytes = 5 * 1024 * 1024;

type ImportField =
  | "name"
  | "description"
  | "divisionId"
  | "categoryId"
  | "brandId"
  | "hsnCode"
  | "saleUnit"
  | "purchaseUnit"
  | "stockUnit";

type ParsedRow = Record<string, string>;
type ImportRow = {
  row: number;
  values: ImportProductDraft | null;
  errors: string[];
};

const importFields: Array<{ key: ImportField; label: string }> = [
  { key: "name", label: messages.productMaster.productName },
  { key: "description", label: messages.productMaster.descriptionField },
  { key: "divisionId", label: messages.common.division },
  { key: "categoryId", label: messages.productMaster.category },
  { key: "brandId", label: messages.productMaster.brand },
  { key: "hsnCode", label: messages.productMaster.taxCode },
  { key: "saleUnit", label: messages.productMaster.saleUnit },
  { key: "purchaseUnit", label: messages.productMaster.purchaseUnit },
  { key: "stockUnit", label: messages.productMaster.stockUnit },
];

function emptyDraft(): ImportProductDraft {
  return {
    name: "",
    description: "",
    divisionId: "",
    categoryId: "",
    brandId: "",
    productType: "standard",
    catalogScope: "company",
    ownerCompanyId: null,
    availableBranchIds: [],
    status: "draft",
    images: [],
    documents: [],
    tags: [],
    hsnCode: "",
    taxId: "",
    trackBatch: false,
    trackSerial: false,
    warrantyMonths: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    unitConversions: [],
    saleUnit: "",
    purchaseUnit: "",
    stockUnit: "",
  };
}

export function ProductImportDialog({
  open,
  onOpenChange,
  onValidRows,
  divisions,
  categories,
  brands,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onValidRows: (rows: ImportProductDraft[]) => void;
  divisions: Array<{ id: string; name: string }>;
  categories: Array<{ id: string; name: string }>;
  brands: Array<{ id: string; name: string }>;
}) {
  const [headers, setHeaders] = useState<string[]>([]);
  const [parsedRows, setParsedRows] = useState<ParsedRow[]>([]);
  const [mapping, setMapping] = useState<Record<ImportField, string>>({
    name: "",
    description: "",
    divisionId: "",
    categoryId: "",
    brandId: "",
    hsnCode: "",
    saleUnit: "",
    purchaseUnit: "",
    stockUnit: "",
  });
  const [step, setStep] = useState(0);
  const [fileError, setFileError] = useState("");

  const rows = useMemo<ImportRow[]>(() => {
    return parsedRows.map((row, index) => {
      const draft = emptyDraft();
      const value = (field: ImportField) =>
        mapping[field] ? (row[mapping[field]]?.trim() ?? "") : "";
      draft.name = value("name");
      draft.description = value("description");
      draft.divisionId = value("divisionId");
      draft.categoryId = value("categoryId");
      draft.brandId = value("brandId");
      draft.hsnCode = value("hsnCode");
      draft.saleUnit = value("saleUnit");
      draft.purchaseUnit = value("purchaseUnit");
      draft.stockUnit = value("stockUnit");
      const errors: string[] = [];
      if (!draft.name) errors.push(messages.validation.required);
      if (
        !draft.divisionId ||
        !divisions.some((item) => item.id === draft.divisionId)
      )
        errors.push(messages.common.division);
      if (
        !draft.categoryId ||
        !categories.some((item) => item.id === draft.categoryId)
      )
        errors.push(messages.productMaster.category);
      if (!draft.brandId || !brands.some((item) => item.id === draft.brandId))
        errors.push(messages.productMaster.brand);
      if (!draft.saleUnit || !draft.purchaseUnit || !draft.stockUnit)
        errors.push(messages.productMaster.units);
      return { row: index + 2, values: errors.length ? null : draft, errors };
    });
  }, [brands, categories, divisions, mapping, parsedRows]);

  const validRows = rows.flatMap((item) => (item.values ? [item.values] : []));

  const reset = () => {
    setHeaders([]);
    setParsedRows([]);
    setStep(0);
    setFileError("");
    setMapping({
      name: "",
      description: "",
      divisionId: "",
      categoryId: "",
      brandId: "",
      hsnCode: "",
      saleUnit: "",
      purchaseUnit: "",
      stockUnit: "",
    });
  };

  const onFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > maxImportBytes) {
      setFileError(messages.productMaster.importTooLarge);
      return;
    }
    setFileError("");
    try {
      const papaparse = await import("papaparse");
      const result = await new Promise<ParsedRow[]>((resolve, reject) => {
        papaparse.default.parse<ParsedRow>(file, {
          header: true,
          skipEmptyLines: true,
          complete: (parsed) => resolve(parsed.data),
          error: reject,
        });
      });
      setParsedRows(result);
      setHeaders(result.length ? Object.keys(result[0] ?? {}) : []);
      setStep(1);
    } catch {
      setFileError(messages.productMaster.importError);
    }
  };

  const downloadTemplate = () => {
    downloadCsv("tpgroup-product-template.csv", [
      importFields.map((item) => item.key),
      importFields.map((item) =>
        item.key === "name" ? "Example product" : "",
      ),
    ]);
  };

  const close = (nextOpen: boolean) => {
    if (!nextOpen) reset();
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[88vh] max-w-3xl overflow-y-auto">
        <DialogTitle>{messages.productMaster.importTitle}</DialogTitle>
        <DialogDescription>
          {messages.productMaster.invalidRows}
        </DialogDescription>
        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          {[
            messages.productMaster.uploadCsv,
            messages.productMaster.mapColumns,
            messages.productMaster.validateRows,
            messages.productMaster.previewImport,
          ].map((label, index) => (
            <span
              key={label}
              className={`rounded-full px-3 py-1.5 ${step >= index ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
            >
              {index + 1}. {label}
            </span>
          ))}
        </div>
        {step === 0 ? (
          <div className="space-y-4 py-4">
            <label className="bg-muted/60 flex cursor-pointer flex-col items-center gap-2 rounded-2xl border border-dashed p-8 text-center">
              <span className="text-sm font-semibold">
                {messages.productMaster.uploadCsv}
              </span>
              <span className="text-muted-foreground text-xs">CSV</span>
              <Input
                className="max-w-sm"
                type="file"
                accept=".csv,text/csv"
                onChange={onFileChange}
              />
            </label>
            {fileError ? (
              <p className="text-destructive text-sm" role="alert">
                {fileError}
              </p>
            ) : null}
            <Button variant="outline" onClick={downloadTemplate}>
              {messages.productMaster.downloadTemplate}
            </Button>
          </div>
        ) : (
          <div className="space-y-4 py-4">
            {step === 1 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {importFields.map((field) => (
                  <label key={field.key} className="space-y-1.5 text-sm">
                    <span className="font-medium">{field.label}</span>
                    <Select
                      value={mapping[field.key] || "__none"}
                      onValueChange={(value) =>
                        setMapping((current) => ({
                          ...current,
                          [field.key]: value === "__none" ? "" : value,
                        }))
                      }
                    >
                      <SelectTrigger aria-label={field.label}>
                        <SelectValue
                          placeholder={messages.common.unavailable}
                        />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none">
                          {messages.common.unavailable}
                        </SelectItem>
                        {headers.map((header) => (
                          <SelectItem key={header} value={header}>
                            {header}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </label>
                ))}
              </div>
            ) : null}
            {step >= 2 ? (
              <div className="bg-muted/40 overflow-x-auto rounded-2xl p-3">
                <table className="w-full min-w-[620px] text-left text-xs">
                  <thead>
                    <tr>
                      <th className="px-2 py-2">
                        {messages.productMaster.rowNumber}
                      </th>
                      <th className="px-2 py-2">
                        {messages.productMaster.productName}
                      </th>
                      <th className="px-2 py-2">
                        {messages.productMaster.category}
                      </th>
                      <th className="px-2 py-2">
                        {messages.productMaster.rowError}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.slice(0, 25).map((item) => (
                      <tr key={item.row} className="border-border/60 border-t">
                        <td className="px-2 py-2">{item.row}</td>
                        <td className="px-2 py-2">
                          {item.values?.name ??
                            parsedRows[item.row - 2]?.[mapping.name] ??
                            messages.common.unavailable}
                        </td>
                        <td className="px-2 py-2">
                          {item.values?.categoryId ??
                            messages.common.unavailable}
                        </td>
                        <td className="text-destructive px-2 py-2">
                          {item.errors.join(" · ") ||
                            messages.common.unavailable}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
            <div className="flex flex-wrap justify-between gap-2">
              <Button
                variant="outline"
                onClick={() => setStep((current) => Math.max(1, current - 1))}
              >
                {messages.common.previousPage}
              </Button>
              {step < 3 ? (
                <Button onClick={() => setStep((current) => current + 1)}>
                  {step === 1
                    ? messages.productMaster.validateRows
                    : messages.productMaster.previewImport}
                </Button>
              ) : (
                <Button
                  disabled={!validRows.length}
                  onClick={() => {
                    onValidRows(validRows);
                    close(false);
                  }}
                >
                  {messages.productMaster.importRows} ({validRows.length})
                </Button>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
