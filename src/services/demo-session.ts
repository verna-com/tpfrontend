import { branches, companies, divisions, group } from "@/mocks/seed";
import { mockAuthService } from "@/services/mock-auth-service";
import { useAppStore } from "@/store/use-app-store";
import type { Organization, User } from "@/types/domain";

/** What a server would derive from the session cookie: never sent by the client. */
export interface Grants {
  allowedCompanyIds: string[];
  allowedBranchIds: string[];
}

export interface DemoIdentity {
  user: User | null;
}

/** The signed-in user. The role comes from the account; there is no switching.
 * In http mode the user comes from the backend session; in demo modes it is
 * looked up in the seeded mock auth service. */
export function resolveDemoIdentity(state: {
  userId: string | null;
  sessionUser?: User | null;
}): DemoIdentity {
  return {
    user:
      state.sessionUser ??
      (state.userId ? mockAuthService.getUserById(state.userId) : null),
  };
}

/** Demo sign-in: picks the seeded user for a role. Not available with a real backend. */
export function demoUserForRole(roleId: string): User | null {
  return mockAuthService.findUserForRole(roleId);
}

/** Demo sign-in by email, mirroring the backend's username/password flow. */
export function demoUserForEmail(email: string): User | null {
  return mockAuthService.findByEmail(email);
}

export function accessibleCompaniesFor(user: User | null) {
  return companies.filter((item) => user?.companyAccess.includes(item.id));
}

/** The seeded organization, used until GET /v1/me answers (or in demo modes). */
export function orgFallback(): Organization {
  return { group, companies, branches, divisions };
}

/** Branches the user may work in for the selected company. */
export function accessibleBranchesFor(
  identity: DemoIdentity,
  companyId: string | null,
  allBranches: typeof branches = branches,
) {
  return allBranches.filter(
    (branch) =>
      (identity.user?.branchAccess.includes(branch.id) ?? false) &&
      branch.companyId === companyId &&
      // Deactivated branches leave every scope selector; masters keep them.
      branch.status !== "inactive",
  );
}

export function demoGrants(companyId: string | null | undefined): Grants {
  const identity = resolveDemoIdentity(useAppStore.getState());
  return {
    allowedCompanyIds: identity.user?.companyAccess ?? [],
    allowedBranchIds: accessibleBranchesFor(identity, companyId ?? null).map(
      (branch) => branch.id,
    ),
  };
}
