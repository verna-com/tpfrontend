import Link from "next/link";
import { useCanOpen } from "@/components/shared/can";
import { Button } from "@/components/ui/primitives";
import { formatDate, formatINR } from "@/lib/formatters";
import { icons } from "@/lib/icons";
import { messages } from "@/lib/messages";

/** Shared by the role homes. */
export const h = messages.home;
export const big = { pageSize: 500 } as const;
const DAY = 86_400_000;
export const money = (value: number) => formatINR(value, true);
export const shortDate = (value: string) => formatDate(value, "d MMM");
export const withinDays = (date: string, days: number) => {
  const time = new Date(date).getTime() - Date.now();
  return time <= days * DAY;
};

export function ActionButton({ href, label }: { href: string; label: string }) {
  const canOpen = useCanOpen();
  if (!canOpen(href)) return null;
  return (
    <Button asChild className="h-11 rounded-full px-5">
      <Link href={href}>
        <icons.Plus className="size-4" aria-hidden="true" />
        {label}
      </Link>
    </Button>
  );
}
