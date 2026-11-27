"use client";

import { useEffect } from "react";
import { messages } from "@/lib/messages";
import "./globals.css";

/** Last-resort boundary that replaces the root layout, so it cannot rely on app providers. */
export default function GlobalError({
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
    <html lang="en">
      <body className="bg-background text-foreground grid min-h-screen place-items-center p-6 antialiased">
        <main role="alert" className="max-w-md space-y-4 text-center">
          <h1 className="text-xl font-semibold">{messages.errors.title}</h1>
          <p className="text-muted-foreground text-sm">
            {messages.errors.description}
          </p>
          <button
            type="button"
            onClick={reset}
            className="bg-primary text-primary-foreground rounded-full px-5 py-2 text-sm font-semibold"
          >
            {messages.errors.retry}
          </button>
          {error.digest ? (
            <p className="text-muted-foreground text-xs">
              {messages.errors.reference}: {error.digest}
            </p>
          ) : null}
        </main>
      </body>
    </html>
  );
}
