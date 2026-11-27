"use client";

import { useEffect } from "react";
import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/primitives";
import { messages } from "@/lib/messages";

export function ErrorState({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert">
      <EmptyState
        icon="AlertTriangle"
        title={messages.errors.title}
        description={messages.errors.description}
        action={
          <div className="flex flex-col items-center gap-3">
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={reset}>{messages.errors.retry}</Button>
              <Button variant="outline" asChild>
                <Link href="/dashboard">{messages.errors.backToDashboard}</Link>
              </Button>
            </div>
            {error.digest ? (
              <p className="text-muted-foreground text-xs">
                {messages.errors.reference}: {error.digest}
              </p>
            ) : null}
          </div>
        }
      />
    </div>
  );
}
