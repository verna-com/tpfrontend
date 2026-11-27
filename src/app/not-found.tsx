import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/primitives";
import { messages } from "@/lib/messages";

export default function NotFound() {
  return (
    <main className="mx-auto grid min-h-screen max-w-xl place-items-center p-6">
      <EmptyState
        icon="Search"
        title={messages.errors.notFoundTitle}
        description={messages.errors.notFoundDescription}
        action={
          <Button asChild>
            <Link href="/dashboard">{messages.errors.backToDashboard}</Link>
          </Button>
        }
      />
    </main>
  );
}
