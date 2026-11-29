"use client";

import { apiConfig, apiFetch } from "@/lib/api/client";
import { useAppStore } from "@/store/use-app-store";
import type { User } from "@/types/domain";

/**
 * Thin client over the backend's /auth endpoints (backend/src/auth). The JWT
 * itself is an httpOnly cookie managed by the browser; this module only moves
 * the session user in and out of the app store.
 */

/** The session user as the backend returns it (POST /auth/login, GET /auth/session). */
interface BackendSessionUser {
  id: string;
  name: string;
  roleId: string;
  username?: string;
  maxDiscountPct?: number;
  companyAccess: string[];
  branchAccess: string[];
}

function toUser(user: BackendSessionUser): User {
  return {
    id: user.id,
    name: user.name,
    email: user.username ?? "",
    roleId: user.roleId,
    companyAccess: user.companyAccess,
    branchAccess: user.branchAccess,
    ...(user.maxDiscountPct !== undefined
      ? { maxDiscountPct: user.maxDiscountPct }
      : {}),
  };
}

/** Username/password login; the JWT arrives as an httpOnly cookie. */
export async function loginWithPassword(
  username: string,
  password: string,
): Promise<User> {
  const { user } = await apiFetch<{ user: BackendSessionUser }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
  return toUser(user);
}

/** The user behind the session cookie, or null when signed out or expired. */
export async function fetchSession(): Promise<User | null> {
  const { user } = await apiFetch<{ user: BackendSessionUser | null }>(
    "/auth/session",
  );
  return user ? toUser(user) : null;
}

/** Clears the httpOnly session cookie before removing the local session. */
export async function signOutApp(): Promise<void> {
  if (apiConfig.mode === "http") {
    await apiFetch<{ ok: boolean }>("/auth/logout", { method: "POST" }).catch(
      () => undefined, // The cookie also expires on its own.
    );
  }
  useAppStore.getState().signOut();
}
