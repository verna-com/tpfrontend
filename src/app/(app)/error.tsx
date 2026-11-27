"use client";

import { ErrorState } from "@/components/shared/error-state";

/** Renders inside the app shell, so navigation stays usable after a screen fails. */
export default function AppError(props: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <ErrorState {...props} />;
}
