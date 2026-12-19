import type { Group, LocaleSettings } from "@/types/domain";

export const group: Group = {
  id: "group-tp",
  name: "TP Group",
  companyIds: ["company-tp"],
};

export const localeSettings: LocaleSettings = {
  country: "India",
  currency: "INR",
  taxSystem: "GST",
  taxCode: "HSN",
  dateFormat: "dd/MM/yyyy",
  financialYearStartMonth: 4,
  language: "en",
};

export const appSettings = {
  group,
  locale: localeSettings,
  divisionsEditable: true,
};

export const defaultPageSize = 10;
export const supportedPageSizes = [10, 25, 50] as const;
