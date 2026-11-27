const dataModes = ["mock", "msw", "http"] as const;
type DataMode = (typeof dataModes)[number];

function dataMode(value: string | undefined): DataMode {
  if (value === undefined) return "mock";
  if ((dataModes as readonly string[]).includes(value))
    return value as DataMode;
  throw new Error(
    `NEXT_PUBLIC_DATA_MODE must be one of ${dataModes.join(", ")}; got "${value}".`,
  );
}

// Checked by hand rather than with zod: this module is in every page's
// first download, and zod would add about 40 KB to it.
export const env = {
  NEXT_PUBLIC_DATA_MODE: dataMode(process.env.NEXT_PUBLIC_DATA_MODE),
  NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api",
  NEXT_PUBLIC_APP_VERSION: process.env.NEXT_PUBLIC_APP_VERSION ?? "0.1.0",
};

/**
 * Demo-only conveniences (prefilled sign-in with a picked role) are available
 * whenever the data is mocked: in memory ("mock") or behind MSW ("msw").
 */
export const isDemoMode = env.NEXT_PUBLIC_DATA_MODE !== "http";
