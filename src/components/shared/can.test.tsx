import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { Can } from "@/components/shared/can";
import type { User } from "@/types/domain";
import { useAppStore } from "@/store/use-app-store";

function userForRole(roleId: string): User {
  return {
    id: `user-${roleId}`,
    name: roleId,
    email: `${roleId}@tpgroup.in`,
    roleId,
    companyAccess: ["company-tp"],
    branchAccess: ["branch-klp"],
  };
}

function signInAs(roleId: string) {
  useAppStore.setState({ sessionUser: userForRole(roleId) });
}

describe("Can", () => {
  beforeEach(() => useAppStore.setState({ sessionUser: null }));

  it("shows restricted content to roles that hold the permission", () => {
    signInAs("admin");
    render(
      <Can permission="products:viewCost" fallback={<span>Hidden</span>}>
        <span>Cost ₹420</span>
      </Can>,
    );
    expect(screen.getByText("Cost ₹420")).toBeInTheDocument();
  });

  it("renders the fallback for roles without the permission", () => {
    signInAs("billing-clerk");
    render(
      <Can permission="products:viewCost" fallback={<span>Hidden</span>}>
        <span>Cost ₹420</span>
      </Can>,
    );
    expect(screen.queryByText("Cost ₹420")).not.toBeInTheDocument();
    expect(screen.getByText("Hidden")).toBeInTheDocument();
  });
});
