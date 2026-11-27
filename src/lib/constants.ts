import { group, localeSettings } from "@/mocks/seed";

export const appSettings = {
  group,
  locale: localeSettings,
  divisionsEditable: true,
  demoMode: true,
};

export const defaultPageSize = 10;
export const supportedPageSizes = [10, 25, 50] as const;
