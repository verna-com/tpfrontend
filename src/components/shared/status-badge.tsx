import { icons } from "@/lib/icons";
import { messages } from "@/lib/messages";
import { Badge } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

const statusPresentation = {
  paid: {
    label: messages.status.paid,
    icon: icons.CheckCircle2,
    tone: "success",
  },
  pending: {
    label: messages.status.pending,
    icon: icons.Clock,
    tone: "warning",
  },
  overdue: {
    label: messages.status.overdue,
    icon: icons.AlertTriangle,
    tone: "danger",
  },
  rejected: {
    label: messages.status.rejected,
    icon: icons.XCircle,
    tone: "danger",
  },
  draft: { label: messages.status.draft, icon: icons.FilePen, tone: "default" },
  cancelled: {
    label: messages.status.cancelled,
    icon: icons.Ban,
    tone: "default",
  },
  approved: {
    label: messages.status.approved,
    icon: icons.BadgeCheck,
    tone: "success",
  },
  partial: {
    label: messages.status.partial,
    icon: icons.CircleDashed,
    tone: "info",
  },
  active: {
    label: messages.status.active,
    icon: icons.CheckCircle2,
    tone: "success",
  },
  inactive: {
    label: messages.status.inactive,
    icon: icons.CircleDashed,
    tone: "default",
  },
  discontinued: {
    label: messages.status.discontinued,
    icon: icons.Ban,
    tone: "default",
  },
} as const;

export type StatusName = keyof typeof statusPresentation;

export function StatusBadge({
  status,
  className,
}: {
  status: StatusName;
  className?: string;
}) {
  const config = statusPresentation[status];
  const Icon = config.icon;
  return (
    <Badge variant={config.tone} className={cn("shrink-0", className)}>
      <Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
      <span>{config.label}</span>
    </Badge>
  );
}
