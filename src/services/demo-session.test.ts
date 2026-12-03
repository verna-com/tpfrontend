import { describe, expect, it } from "vitest";
import { accessibleBranchesFor } from "@/services/demo-session";
import type { Branch, User } from "@/types/domain";

const user: User = {
  id: "u1",
  name: "Tester",
  email: "tester@tpgroup.in",
  roleId: "manager",
  companyAccess: ["company-tp"],
  branchAccess: ["b-active", "b-inactive", "b-other-company"],
};

function branch(overrides: Partial<Branch>): Branch {
  return {
    id: "b",
    companyId: "company-tp",
    code: "B",
    name: "Branch",
    type: "showroom",
    address: "Anywhere",
    phones: [],
    ...overrides,
  };
}

describe("accessibleBranchesFor", () => {
  it("keeps only the user's branches for the selected company", () => {
    const branches = [
      branch({ id: "b-active" }),
      branch({ id: "b-other-company", companyId: "company-other" }),
    ];
    expect(
      accessibleBranchesFor({ user }, "company-tp", branches).map(
        (item) => item.id,
      ),
    ).toEqual(["b-active"]);
  });

  it("hides deactivated branches from scope selectors", () => {
    const branches = [
      branch({ id: "b-active" }),
      branch({ id: "b-inactive", status: "inactive" }),
    ];
    expect(
      accessibleBranchesFor({ user }, "company-tp", branches).map(
        (item) => item.id,
      ),
    ).toEqual(["b-active"]);
  });
});
