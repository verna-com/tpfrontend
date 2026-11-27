"use client";

import { ErrorState } from "@/components/shared/error-state";

export default function RootError(props: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto grid min-h-screen max-w-xl place-items-center p-6">
      <ErrorState {...props} />
    </main>
  );
}
