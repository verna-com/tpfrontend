import type { ReactNode } from "react";
import { StatusPill } from "@/components/shared/status-pill";
import { formatDate } from "@/lib/formatters";
import { messages } from "@/lib/messages";

const isoDateTime = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;
const isoDate = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Default rendering for table cells without a custom renderer: statuses become
 * pills, ISO timestamps readable dates, empty values a dash.
 */
export function renderCellValue(columnId: string, value: unknown): ReactNode {
  if (value === null || value === undefined || value === "")
    return messages.common.unavailable;
  if (typeof value === "string") {
    if (/status$/i.test(columnId)) return <StatusPill value={value} />;
    if (isoDateTime.test(value)) return formatDate(value, "d MMM yyyy, h:mm a");
    if (isoDate.test(value)) return formatDate(value, "d MMM yyyy");
    return value;
  }
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") return value.toLocaleString("en-IN");
  return String(value);
}
