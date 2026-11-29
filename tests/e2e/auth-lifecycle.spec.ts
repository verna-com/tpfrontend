import { expect, test } from "@playwright/test";
import { dataMode, signIn } from "./helpers";

test("the backend identity is used without falling back to a mock user", async ({
  page,
}) => {
  test.skip(
    dataMode() !== "http",
    "Real backend identity only exists in http mode",
  );
  await page.route("**/api/auth/login", async (route) => {
    const response = await route.fetch();
    const body = (await response.json()) as {
      user: Record<string, unknown>;
    };
    body.user = {
      ...body.user,
      id: "backend-only-owner",
      name: "Backend Session Owner",
      username: "backend-only@tpgroup.in",
    };
    await route.fulfill({ response, json: body });
  });

  await signIn(page);
  await page.getByRole("button", { name: /Profile options/ }).click();
  await expect(
    page.getByRole("menu").getByText("Backend Session Owner", { exact: true }),
  ).toBeVisible();
});

test("a signed-in session survives refresh and logout clears it", async ({
  page,
  context,
}) => {
  await signIn(page);
  if (dataMode() === "http") {
    expect(
      (await context.cookies()).some(
        (cookie) => cookie.name === "access_token",
      ),
    ).toBe(true);
  }

  await page.reload();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(
    page.getByRole("heading", { name: /^Good (morning|afternoon|evening)/ }),
  ).toBeVisible();

  await page.getByRole("button", { name: /Profile options/ }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  if (dataMode() === "http") {
    expect(
      (await context.cookies()).some(
        (cookie) => cookie.name === "access_token",
      ),
    ).toBe(false);
  }

  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login$/);
});

test("403 problem details are visible with their correlation reference", async ({
  page,
}) => {
  test.skip(
    dataMode() !== "http",
    "Real problem responses only exist in http mode",
  );
  await signIn(page);
  await page.route("**/api/v1/catalog/products?**", (route) =>
    route.fulfill({
      status: 403,
      contentType: "application/problem+json",
      body: JSON.stringify({
        type: "about:blank",
        title: "Forbidden",
        status: 403,
        code: "FORBIDDEN",
        detail: "Product access is forbidden for this session.",
        correlationId: "corr-e2e-forbidden",
      }),
    }),
  );

  await page.goto("/products");
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "Product data could not be loaded." }),
  ).toBeVisible();
  const problemToast = page
    .locator("[data-sonner-toast]")
    .filter({ hasText: "Product access is forbidden for this session." })
    .first();
  await expect(problemToast).toBeVisible();
  await expect(problemToast).toContainText("Reference: corr-e2e-forbidden");
});

test("a missing product surfaces the API 404 as a not-found state", async ({
  page,
}) => {
  test.skip(
    dataMode() !== "http",
    "Real problem responses only exist in http mode",
  );
  await signIn(page);
  await page.goto("/products/backend-missing-product");
  await expect(page.getByRole("status")).toContainText("Product not found");
});
