import { defineConfig, devices } from "@playwright/test";

/** "msw" runs the same suite through the HTTP adapter and the MSW mock API;
 * "http" runs it against the real NestJS backend on localhost:8080. */
export function createConfig(dataMode: "mock" | "msw" | "http") {
  const port = dataMode === "msw" ? 3001 : 3000;
  const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://localhost:${port}`;
  // Workers inherit this so the shared sign-in helper can pick the flow.
  process.env.NEXT_PUBLIC_DATA_MODE = dataMode;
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
      env: {
        NEXT_PUBLIC_DATA_MODE: dataMode,
        ...(dataMode === "http"
          ? {
              NEXT_PUBLIC_API_BASE_URL:
                process.env.TPONE_API_BASE_URL ?? "http://localhost:8080/api",
            }
          : {}),
      },
      url: `${baseURL}/login`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  });
}

export default createConfig("mock");
