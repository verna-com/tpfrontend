import { describe, expect, it } from "vitest";
import { loginMethods, methodForRole } from "@/lib/login-methods";
import { roles } from "@/lib/permissions";

describe("loginMethods", () => {
  it("offers exactly the three advertised methods", () => {
    expect(loginMethods.map((method) => method.id)).toEqual([
      "admin",
      "manager",
      "employee",
    ]);
  });

  it("places every configured role in exactly one method", () => {
    for (const role of roles) {
      const matches = loginMethods.filter((method) =>
        method.roleIds.includes(role.id),
      );
      expect(
        matches.length,
        `role ${role.id} must belong to exactly one method`,
      ).toBe(1);
    }
  });

  it("maps the primary roles to their methods", () => {
    expect(methodForRole("admin")).toBe("admin");
    expect(methodForRole("company-manager")).toBe("manager");
    expect(methodForRole("sales-executive")).toBe("employee");
    expect(methodForRole("billing-clerk")).toBe("employee");
    expect(methodForRole("warehouse-staff")).toBe("employee");
    expect(methodForRole("accountant")).toBe("employee");
  });

  it("falls back to employee for unknown roles", () => {
    expect(methodForRole("never-heard-of-it")).toBe("employee");
  });
});
