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
          d="M9 12h17M17.5 12v16"
          stroke="var(--accent)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M25 12v16M25 13h4.5a5.5 5.5 0 0 1 0 11H25Z"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
