"use client";

import { useAppStore } from "@/store/use-app-store";
import type { User } from "@/types/domain";

/** The uploaded photo wins; otherwise use the seeded/backend avatar. */
export function useProfileImage(user: User | null | undefined) {
  return useAppStore((state) =>
    user ? (state.profileImages[user.id] ?? user.avatarUrl) : undefined,
  );
}
