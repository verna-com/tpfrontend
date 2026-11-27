import { describe, expect, it } from "vitest";
import {
  canViewGroup,
  getEffectiveRole,
  hasPermission,
} from "@/lib/permissions";
import type { User } from "@/types/domain";

function user(roleId: string): User {
  return {
    id: "u1",
    name: "Demo",
    email: "demo@tpgroup.in",
    roleId,
    companyAccess: [],
    branchAccess: [],
  };
}

describe("permissions", () => {
  it("grants everything to the owner wildcard role", () => {
    expect(hasPermission(user("owner-admin"), "products:viewCost")).toBe(true);
    expect(canViewGroup(user("owner-admin"))).toBe(true);
  });

  it("hides cost data from cashiers", () => {
    expect(hasPermission(user("billing-clerk"), "products:view")).toBe(true);
    expect(hasPermission(user("billing-clerk"), "products:viewCost")).toBe(
      false,
    );
  });

  it("takes the role from the user's account", () => {
    expect(getEffectiveRole(user("accountant"))?.id).toBe("accountant");
    expect(getEffectiveRole(null)).toBeNull();
  });

  it("denies everything without a user or with an unknown role", () => {
    expect(hasPermission(null, "products:view")).toBe(false);
    expect(hasPermission(user("missing-role"), "products:view")).toBe(false);
  });
});
