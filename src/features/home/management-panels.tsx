"use client";

import { FeedList } from "@/features/home/home-widgets";
import { useNames } from "@/hooks/use-names";
import { useCustomers, useInvoices } from "@/hooks/use-sales";
import { useApprovalRequests } from "@/hooks/use-workflow";
import { formatDate, formatINR } from "@/lib/formatters";

export function ApprovalsList() {
  const requests = useApprovalRequests({ pageSize: 50 });
  const items = (requests.data?.rows ?? [])
    .filter((row) => row.status === "pending" || row.status === "escalated")
    .map((row) => ({
      key: row.id,
      icon: "Clock" as const,
      title: row.title,
      meta: `${row.requestNo} · ${formatDate(row.requestedAt, "d MMM")}`,
      value: formatINR(row.amount, true),
      href: "/approvals",
    }));
  return <FeedList items={items} loading={requests.isLoading} />;
}

export function LatestInvoicesList() {
  const invoices = useInvoices({ pageSize: 20 });
  const customers = useCustomers({ pageSize: 500 });
  const names = useNames(customers.data?.rows);
  const items = (invoices.data?.rows ?? []).map((row) => ({
    key: row.id,
    icon: "Receipt" as const,
    title: names.get(row.customerId) ?? row.invoiceNo,
    meta: `${row.invoiceNo} · ${formatINR(row.totals.grandTotal, true)}`,
    status: row.paymentStatus,
    href: "/invoices",
  }));
  return <FeedList items={items} loading={invoices.isLoading} />;
}
