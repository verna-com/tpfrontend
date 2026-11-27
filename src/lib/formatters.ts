import { format } from "date-fns";
import type { LocaleSettings } from "@/types/domain";
import type { Paise } from "@/types/money";
import { appSettings } from "@/lib/constants";
import { messages } from "@/lib/messages";
import { useAppStore } from "@/store/use-app-store";

export const defaultLocale: LocaleSettings = appSettings.locale;

export function getCurrentLocaleSettings(): LocaleSettings {
  return useAppStore.getState().localeSettings ?? defaultLocale;
}

const regionByCountry: Record<string, string> = {
  India: "IN",
  "United States": "US",
  "United Kingdom": "GB",
  "United Arab Emirates": "AE",
};

export function getIntlLocale(
  settings: LocaleSettings = getCurrentLocaleSettings(),
): string {
  const [languageCode, explicitRegion] = settings.language.split("-");
  const language = languageCode || "en";
  const region =
    explicitRegion?.toUpperCase() || regionByCountry[settings.country] || "IN";
  return `${language}-${region}`;
}

export function getCurrencySymbol(
  settings: LocaleSettings = getCurrentLocaleSettings(),
): string {
  return (
    new Intl.NumberFormat(getIntlLocale(settings), {
      style: "currency",
      currency: settings.currency,
      maximumFractionDigits: 0,
    })
      .formatToParts(0)
      .find((part) => part.type === "currency")?.value ?? settings.currency
  );
}

/** Formats an amount held in paise. */
export function formatINR(
  value: Paise,
  compact = false,
  settings: LocaleSettings = getCurrentLocaleSettings(),
): string {
  return new Intl.NumberFormat(getIntlLocale(settings), {
    style: "currency",
    currency: settings.currency,
    notation: compact ? "compact" : "standard",
    maximumFractionDigits: compact ? 1 : 0,
  }).format(value / 100);
}

/** A whole count with Indian digit grouping: 1,25,000. */
export function formatCount(
  value: number,
  settings: LocaleSettings = getCurrentLocaleSettings(),
): string {
  return new Intl.NumberFormat(getIntlLocale(settings)).format(value);
}

export function formatQty(
  value: number,
  unit: string,
  settings: LocaleSettings = getCurrentLocaleSettings(),
): string {
  return `${new Intl.NumberFormat(getIntlLocale(settings), { maximumFractionDigits: 2 }).format(value)} ${unit}`;
}

export function formatDate(
  value: Date | string | number,
  dateFormat?: string,
  settings: LocaleSettings = getCurrentLocaleSettings(),
): string {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime())
    ? messages.common.unavailable
    : format(date, dateFormat ?? settings.dateFormat);
}

export function formatRelative(
  value: Date | string | number,
  settings: LocaleSettings = getCurrentLocaleSettings(),
): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return messages.common.unavailable;
  const seconds = (date.getTime() - Date.now()) / 1000;
  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ["year", 31_536_000],
    ["month", 2_592_000],
    ["week", 604_800],
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
    ["second", 1],
  ];
  const [unit, unitSeconds] = units.find(
    ([, duration]) => Math.abs(seconds) >= duration,
  ) ?? ["second", 1];
  return new Intl.RelativeTimeFormat(getIntlLocale(settings), {
    numeric: "auto",
  }).format(Math.round(seconds / unitSeconds), unit);
}
