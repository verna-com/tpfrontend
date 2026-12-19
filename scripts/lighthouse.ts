/**
 * Lighthouse audits of signed-in pages against performance-budgets.json.
 * Needs a production server: `npm run build && npm start`, then
 *
 *   npm run lighthouse                    audits http://127.0.0.1:3000
 *   LIGHTHOUSE_BASE_URL=… npm run lighthouse
 *
 * The script signs in through a Playwright browser with a remote debugging
 * port and lets the Lighthouse CLI attach to it without clearing storage.
 * The CLI is fetched with npx at a pinned version, so it never enters the
 * dependency tree.
 */
import { execFile } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { chromium } from "@playwright/test";

type Budgets = {
  lighthouse: {
    version: string;
    routes: string[];
    minScores: Record<string, number>;
    maxMetrics: Record<string, number>;
  };
};
type Report = {
  categories: Record<string, { score: number | null }>;
  audits: Record<string, { numericValue?: number; displayValue?: string }>;
};

const { lighthouse } = JSON.parse(
  readFileSync("performance-budgets.json", "utf8"),
) as Budgets;
const baseUrl = process.env.LIGHTHOUSE_BASE_URL ?? "http://127.0.0.1:3000";
const port = 9333;
const outDir = "lighthouse-report";
// Async on purpose: a blocking child process stops Playwright reading the
// browser's control pipe, the browser stalls, and Lighthouse waits forever.
const run = promisify(execFile);
mkdirSync(outDir, { recursive: true });

const profile = mkdtempSync(join(tmpdir(), "tpgroup-lighthouse-"));
// Full Chromium in new headless mode: Lighthouse stalls on the old-headless
// shell that Playwright uses by default.
const context = await chromium.launchPersistentContext(profile, {
  channel: "chromium",
  args: [`--remote-debugging-port=${port}`],
});
const failures: string[] = [];
try {
  const page = context.pages()[0] ?? (await context.newPage());
  await page.goto(`${baseUrl}/login`);
  await page.getByLabel("Work email").fill("admin@tpgroup.in");
  await page
    .getByLabel("Password")
    .fill(process.env.TP_DEMO_PASSWORD ?? "tpgroup123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL(/\/dashboard$/);

  for (const route of lighthouse.routes) {
    const name = route.replace(/\W+/g, "-").replace(/^-|-$/g, "") || "root";
    await run(
      "npx",
      [
        "--yes",
        `lighthouse@${lighthouse.version}`,
        `${baseUrl}${route}`,
        `--port=${port}`,
        "--preset=desktop",
        "--disable-storage-reset",
        `--only-categories=${Object.keys(lighthouse.minScores).join(",")}`,
        "--output=json",
        "--output=html",
        `--output-path=${join(outDir, name)}`,
        "--quiet",
      ],
      { shell: process.platform === "win32", timeout: 180_000 },
    );
    const report = JSON.parse(
      readFileSync(join(outDir, `${name}.report.json`), "utf8"),
    ) as Report;
    const scores = Object.entries(lighthouse.minScores).map(([id, min]) => {
      const score = report.categories[id]?.score ?? 0;
      if (score < min)
        failures.push(
          `${route}: ${id} ${Math.round(score * 100)} < ${min * 100}`,
        );
      return `${id} ${Math.round(score * 100)}`;
    });
    const metrics = Object.entries(lighthouse.maxMetrics).map(([id, max]) => {
      const value = report.audits[id]?.numericValue ?? Infinity;
      if (value > max)
        failures.push(`${route}: ${id} ${Math.round(value)} > ${max}`);
      return `${id} ${report.audits[id]?.displayValue ?? "?"}`;
    });
    console.log(`${route}: ${[...scores, ...metrics].join(" · ")}`);
  }
} finally {
  await context.close();
  rmSync(profile, { recursive: true, force: true });
}

if (failures.length) {
  console.error(`Lighthouse budgets missed:\n  ${failures.join("\n  ")}`);
  console.error(`Reports: ${outDir}/`);
  process.exit(1);
}
console.log(`Lighthouse budgets met. Reports: ${outDir}/`);
