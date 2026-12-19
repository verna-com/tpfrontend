import { defineConfig, devices } from "@playwright/test";

/** Runs the e2e suite against the API backend. */
export function createConfig() {
  const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";
  return defineConfig({
    testDir: "./tests/e2e",
    fullyParallel: false,
    forbidOnly: Boolean(process.env.CI),
    retries: process.env.CI ? 2 : 0,
    reporter: process.env.CI
      ? [["github"], ["html", { open: "never" }]]
      : "list",
    timeout: 45_000,
    expect: { timeout: 10_000 },
    snapshotPathTemplate:
      // Font rendering differs per OS, so baselines are stored per platform.
      "{testDir}/{testFilePath}-snapshots/{arg}-{projectName}-{platform}{ext}",
    use: {
      baseURL,
      trace: "retain-on-failure",
      screenshot: "only-on-failure",
      video: "retain-on-failure",
    },
    projects: [
      {
        name: "desktop-chromium",
        use: {
          ...devices["Desktop Chrome"],
          viewport: { width: 1440, height: 960 },
        },
      },
      {
        name: "mobile-chromium",
        // Pixel 7 runs on Chromium; iPhone presets default to WebKit, which CI doesn't install.
        use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } },
      },
    ],
    webServer: {
      command: "npm run dev -- --port 3000",
      env: {
        NEXT_PUBLIC_API_BASE_URL:
          process.env.TPONE_API_BASE_URL ?? "http://localhost:8080/api",
      },
      url: `${baseURL}/login`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  });
}

export default createConfig();
