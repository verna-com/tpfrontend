import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

const peoplePages = [
  ["/employees", "Employees"],
  ["/recruitment/requisitions", "Job requisitions"],
  ["/recruitment/candidates", "Candidates"],
  ["/recruitment/onboarding", "Onboarding"],
  ["/payroll", "Run payroll"],
  ["/payroll/payslips", "Payslips"],
  ["/payroll/structures", "Salary structures"],
  ["/payroll/statutory", "Statutory compliance"],
  ["/performance", "Performance"],
  ["/training/catalog", "Training catalog"],
  ["/training/calendar", "Training calendar"],
  ["/training/certifications", "Certifications"],
  ["/separation", "Separation"],
] as const;

test.describe("People & HR", () => {
  test("the HR manager can open every People & HR screen", async ({ page }) => {
    test.slow();
    await signIn(page, "HR Manager");
    for (const [route, title] of peoplePages) {
      await page.goto(route);
      await expect(
        page.getByRole("heading", { name: title, exact: true }),
      ).toBeVisible();
      await expect(page.getByText(/coming soon/i)).toHaveCount(0);
    }
  });

  test("payroll can be run, approved and marked paid", async ({ page }) => {
    await signIn(page);
    await page.goto("/payroll");
    await page.getByRole("button", { name: "Run payroll" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Payroll month").fill("2027-03");
    await dialog.getByRole("button", { name: "Calculate payroll" }).click();

    const cycle = page.getByRole("row", { name: /Mar 2027/ });
    await expect(cycle).toBeVisible();
    await cycle.getByRole("button", { name: "Approve" }).click();
    await expect(
      cycle.getByRole("button", { name: "Mark paid" }),
    ).toBeVisible();
    await cycle.getByRole("button", { name: "Mark paid" }).click();
    await expect(cycle).toContainText("Paid");
  });

  test("the employee form adds a row", async ({ page }) => {
    await signIn(page);
    await page.goto("/employees");
    await page.getByRole("button", { name: "Add employee" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Full name").fill("E2E Employee");
    await dialog.getByLabel("Designation").fill("Sales Trainee");
    await dialog.getByLabel("Branch").selectOption({ index: 1 });
    await dialog.getByRole("button", { name: "Add employee" }).click();
    await expect(
      page.getByRole("cell", { name: "E2E Employee", exact: true }),
    ).toBeVisible();
  });
});
