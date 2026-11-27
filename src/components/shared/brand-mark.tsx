import { cn } from "@/lib/utils";
import { messages } from "@/lib/messages";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "bg-primary text-primary-foreground grid size-10 shrink-0 place-items-center rounded-2xl",
        className,
      )}
    >
      <svg
        viewBox="0 0 40 40"
        className="size-7"
        fill="none"
        role="img"
        aria-label={messages.common.brandMarkAlt}
      >
        <path
          d="M8 30V13.5L20 5l12 8.5V30"
          stroke="var(--accent)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M13 29V18h14v11M13 23.5h14M20 18v11"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
