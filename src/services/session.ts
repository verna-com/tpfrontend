import type { Branch, User } from "@/types/domain";

/** The signed-in user, as restored from the backend session. */
export interface SessionIdentity {
  user: User | null;
}

export function resolveSessionIdentity(state: {
  sessionUser?: User | null;
}): SessionIdentity {
  return { user: state.sessionUser ?? null };
}

/** Branches the user may work in for the selected company. */
export function accessibleBranchesFor(
  identity: SessionIdentity,
  companyId: string | null,
  allBranches: Branch[] = [],
) {
  return allBranches.filter(
    (branch) =>
      (identity.user?.branchAccess.includes(branch.id) ?? false) &&
      branch.companyId === companyId &&
      // Deactivated branches leave every scope selector; masters keep them.
      branch.status !== "inactive",
  );
}
