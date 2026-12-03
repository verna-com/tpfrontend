import { cn } from "@/lib/utils";

type Tone = "success" | "warning" | "danger" | "info" | "neutral";

const toneWords: Array<[Tone, RegExp]> = [
  [
    "danger",
    /overdue|reject|cancel|fail|bounce|disput|expire|inactive|out-of-stock|blocked|void|unpaid|invalid/,
  ],
  [
    "warning",
    /pending|partial|draft|sent|open|transit|dispatch|escalat|review|hold|low|waiting|requested|scheduled|expiring/,
  ],
  [
    "success",
    /paid|complete|posted|active|approv|deliver|settled|receiv|confirm|match|in-stock|ready|done|closed|converted|accepted|available|success/,
  ],
  ["info", /progress|process|running|new/],
];

const toneClass: Record<Tone, { pill: string; dot: string }> = {
  success: { pill: "bg-success-soft text-success", dot: "bg-success" },
  warning: { pill: "bg-warning-soft text-warning", dot: "bg-warning" },
  danger: { pill: "bg-danger-soft text-destructive", dot: "bg-destructive" },
  info: { pill: "bg-info/10 text-info", dot: "bg-info" },
  neutral: {
    pill: "bg-muted text-muted-foreground",
    dot: "bg-muted-foreground",
  },
};

export function statusTone(value: string): Tone {
  const normalized = value.toLowerCase();
  return (
    toneWords.find(([, pattern]) => pattern.test(normalized))?.[0] ?? "neutral"
  );
}

/** "partially-delivered" → "Partially delivered" */
export function humanize(value: string): string {
  const text = value.replace(/[-_]+/g, " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Status as a soft pill with a dot and the word, never colour alone. */
export function StatusPill({
  value,
  className,
}: {
  value: string;
  className?: string;
}) {
  const tone = toneClass[statusTone(value)];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap",
        tone.pill,
        className,
      )}
    >
      <span
        className={cn("size-1.5 rounded-full", tone.dot)}
        aria-hidden="true"
      />
      {humanize(value)}
    </span>
  );
}
