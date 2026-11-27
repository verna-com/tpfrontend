import { defineConfig, devices } from "@playwright/test";

/** "msw" runs the same suite through the HTTP adapter and the MSW mock API. */
export function createConfig(dataMode: "mock" | "msw") {
  const port = dataMode === "msw" ? 3001 : 3000;
  const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://127.0.0.1:${port}`;
  return defineConfig({
    testDir: "./tests/e2e",
    metadata: { dataMode },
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
      command: `npm run dev -- --port ${port}`,
      env: { NEXT_PUBLIC_DATA_MODE: dataMode },
      url: `${baseURL}/login`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  });
}

export default createConfig("mock");
