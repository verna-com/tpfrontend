import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { Can } from "@/components/shared/can";
import { mockAuthService } from "@/services/mock-auth-service";
import { useAppStore } from "@/store/use-app-store";

function signInAs(roleId: string) {
  const user = mockAuthService.findUserForRole(roleId);
  if (!user) throw new Error(`No demo user for ${roleId}`);
  useAppStore.setState({ userId: user.id });
}

describe("Can", () => {
  beforeEach(() => useAppStore.setState({ userId: null }));

  it("shows restricted content to roles that hold the permission", () => {
    signInAs("owner-admin");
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
