import { expect, test, type Page } from "@playwright/test";

/**
 * The owner has the most sections, so the top bar is fullest. 1536 and 1600
 * are common 1920-wide screens at 125% and 120% browser zoom.
 */
const widths = [390, 768, 1024, 1280, 1536, 1600, 1920];
const routes = [
  "/dashboard",
  "/invoices",
  "/masters/categories",
  "/receivables",
];

async function layoutProblems(page: Page) {
  return page.evaluate(() => {
    const problems: string[] = [];
    const viewport = window.innerWidth;
    if (document.documentElement.scrollWidth > viewport + 1)
      problems.push("page scrolls sideways");
    const header = document.querySelector("header");
    const items = [...(header?.children ?? [])].filter(
      (element) => element.getBoundingClientRect().width > 0,
    );
    for (let index = 0; index + 1 < items.length; index++) {
      const current = items[index]!.getBoundingClientRect();
      const next = items[index + 1]!.getBoundingClientRect();
      if (current.right > next.left + 1) problems.push("top bar items overlap");
    }
    for (const item of items)
      if (item.getBoundingClientRect().right > viewport + 1)
        problems.push("top bar runs off screen");
    const main = document.getElementById("main-content");
    if (main && main.scrollWidth > main.clientWidth + 1)
      problems.push("content wider than its area");
    return problems;
  });
}

test.describe("responsive layout", () => {
  test.skip(
    ({ viewport }) => (viewport?.width ?? 0) < 1280,
    "Runs once, in the desktop project, and sets its own widths",
  );

  test("no overlap or sideways scrolling from phone to full HD", async ({
    page,
  }) => {
    // 28 page loads; the dev server compiles each route on first visit.
    test.setTimeout(300_000);
    await page.goto("/login");
    await page
      .getByRole("button", { name: "Sign in to demo workspace" })
      .click();
    // The first sign-in also compiles the dashboard on the dev server.
    await expect(page).toHaveURL(/\/dashboard$/, { timeout: 30_000 });
    for (const width of widths) {
      await page.setViewportSize({ width, height: width < 700 ? 844 : 900 });
      for (const route of routes) {
        await page.goto(route);
        await expect(
          page.getByRole("main", { name: "Loading your workspace…" }),
        ).toHaveCount(0);
        await expect(page.locator(".animate-pulse")).toHaveCount(0);
        expect(await layoutProblems(page), `${route} at ${width}px`).toEqual(
          [],
        );
      }
    }
  });
});
