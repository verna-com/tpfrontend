import { Skeleton } from "@/components/ui/primitives";
import { messages } from "@/lib/messages";

export default function AppLoading() {
  return (
    <div
      className="space-y-4"
      role="status"
      aria-label={messages.common.loading}
    >
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-4 w-96 max-w-full" />
      <div className="grid gap-3 sm:grid-cols-3">
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
      </div>
      <Skeleton className="h-72" />
    </div>
  );
}
