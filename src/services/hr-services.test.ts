// @vitest-environment node
import { beforeAll, describe, expect, it } from "vitest";
import { setMockLatency } from "@/services/mock-latency";
import { mockAuthService } from "@/services/mock-auth-service";
import { hrService } from "@/services/hr-services";
import { useAppStore } from "@/store/use-app-store";

const scope = { companyId: "company-tp", branchId: null, divisionId: null };
const query = { ...scope, page: 1, pageSize: 50 };

function signInAs(roleId: string) {
  const user = mockAuthService.findUserForRole(roleId);
  if (!user) throw new Error(`No demo user for ${roleId}`);
  useAppStore.setState({ userId: user.id, sessionUser: null });
}

beforeAll(() => setMockLatency(false));

describe("People & HR service", () => {
  it("scopes the employee list to the selected branch", async () => {
    signInAs("admin");
    const result = await hrService.employees.list({
      ...query,
      branchId: "branch-clt",
    });
    expect(result.total).toBeGreaterThan(0);
    expect(result.rows.every((row) => row.branchId === "branch-clt")).toBe(
      true,
    );
  });

  it("updates an employee and keeps the code and id stable", async () => {
    signInAs("admin");
    const created = await hrService.employees.create({
      fullName: "Update Test",
      designation: "Sales Trainee",
      department: "Sales",
      dateOfJoining: "2031-01-05",
      branchId: "branch-klp",
      employmentType: "permanent",
    });
    const updated = await hrService.employees.update(created.id, {
      designation: "Senior Sales Executive",
      personalEmail: "update@example.com",
    });
    expect(updated.id).toBe(created.id);
    expect(updated.employeeCode).toBe(created.employeeCode);
    expect(updated.designation).toBe("Senior Sales Executive");
    expect(updated.personalEmail).toBe("update@example.com");
    expect(updated.lastModifiedBy).toBeTruthy();
  });

  it("deactivates an employee through an update patch", async () => {
    signInAs("admin");
    const created = await hrService.employees.create({
      fullName: "Deactivate Test",
      designation: "Sales Trainee",
      department: "Sales",
      dateOfJoining: "2031-01-05",
      branchId: "branch-klp",
      employmentType: "permanent",
    });
    const updated = await hrService.employees.update(created.id, {
      employmentStatus: "resigned",
      active: false,
      deactivationReason: "Test deactivation",
      deactivatedAt: "2031-04-01",
      deactivatedBy: "Thomas Paul",
    });
    expect(updated.employmentStatus).toBe("resigned");
    expect(updated.active).toBe(false);
    expect(updated.deactivationReason).toBe("Test deactivation");
    expect(updated.deactivatedAt).toBe("2031-04-01");
  });

  it("rejects employee edits for a role without employees:edit", async () => {
    signInAs("payroll-admin");
    const employees = await hrService.employees.list(query);
    await expect(
      hrService.employees.update(employees.rows[0]!.id, {
        designation: "Nope",
      }),
    ).rejects.toThrow(/permission/);
  });

  it("hides employees outside the granted branch scope", async () => {
    signInAs("admin");
    const employees = await hrService.employees.list({
      ...query,
      branchId: "branch-klp",
    });
    await expect(
      hrService.employees.update(
        employees.rows[0]!.id,
        { department: "Ops" },
        {
          allowedBranchIds: ["branch-clt"],
        },
      ),
    ).rejects.toThrow(/not found/i);
  });

  it("rejects payroll for a role without payroll permission", async () => {
    signInAs("it-admin");
    await expect(hrService.payroll.run("2031-01")).rejects.toThrow(
      /permission/,
    );
  });

  it("runs payroll once and calculates statutory dues", async () => {
    signInAs("admin");
    const cycle = await hrService.payroll.run("2031-02");
    expect(cycle.status).toBe("calculated");
    expect(cycle.employeeCount).toBeGreaterThan(0);
    expect(cycle.totalNetPayable).toBe(
      cycle.totalGross - cycle.totalDeductions,
    );
    await expect(hrService.payroll.run("2031-02")).rejects.toThrow(
      /already been run/,
    );

    const statutory = await hrService.payroll.statutory(cycle.id);
    expect(statutory.items).toHaveLength(4);
    expect(statutory.total).toBeGreaterThan(0);
  });

  it("includes a new employee in the next payroll run", async () => {
    signInAs("admin");
    const employee = await hrService.employees.create({
      fullName: "Payroll Test",
      designation: "Sales Trainee",
      department: "Sales",
      dateOfJoining: "2031-02-01",
      branchId: "branch-klp",
      employmentType: "permanent",
      basicSalary: 1800000,
    });
    const cycle = await hrService.payroll.run("2031-03");
    const records = await hrService.payroll.records.list({
      ...query,
      filters: { payrollCycleId: cycle.id },
    });
    expect(records.rows.some((row) => row.employeeId === employee.id)).toBe(
      true,
    );
  });

  it("completes onboarding tasks and updates progress", async () => {
    signInAs("admin");
    const onboarding = await hrService.onboarding.list(query);
    const checklist = onboarding.rows.find(
      (row) => row.completionPercent < 100,
    );
    expect(checklist).toBeDefined();
    const task = checklist!.tasks.find((item) => item.status !== "completed");
    expect(task).toBeDefined();

    const updated = await hrService.onboarding.completeTask(
      checklist!.id,
      task!.id,
    );
    expect(updated.completionPercent).toBeGreaterThan(
      checklist!.completionPercent,
    );
  });

  it("requires a settlement before completing a separation", async () => {
    signInAs("admin");
    const separations = await hrService.separations.list(query);
    const open = separations.rows.find(
      (row) => row.status !== "completed" && row.settlementCalculated === false,
    );
    expect(open).toBeDefined();

    await expect(hrService.separations.complete(open!.id)).rejects.toThrow(
      /settlement/,
    );
    const settled = await hrService.separations.calculateSettlement(open!.id);
    expect(settled.settlementAmount).toBeGreaterThan(0);
    const completed = await hrService.separations.complete(open!.id);
    expect(completed.status).toBe("completed");
  });
});
