// Runs the http-mode contract suite against the live TP One backend.
// Usage: npm run test:contract:http   (TPONE_API_BASE_URL overrides the base)
import { spawnSync } from "node:child_process";

const baseUrl = process.env.TPONE_API_BASE_URL ?? "http://localhost:8080/api";
const result = spawnSync(
  process.execPath,
  [
    "node_modules/vitest/vitest.mjs",
    "run",
    "src/services/adapters/contract-http.test.ts",
  ],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      NEXT_PUBLIC_DATA_MODE: "http",
      NEXT_PUBLIC_API_BASE_URL: baseUrl,
    },
  },
);
process.exit(result.status ?? 1);
