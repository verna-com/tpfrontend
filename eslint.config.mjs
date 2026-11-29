import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // UI and hooks reach data only through the registry's ports, so a data
    // mode switch never touches screens. See src/services/registry.ts.
    files: [
      "src/app/**/*.{ts,tsx}",
      "src/components/**/*.{ts,tsx}",
      "src/features/**/*.{ts,tsx}",
      "src/hooks/**/*.{ts,tsx}",
    ],
    ignores: ["**/*.test.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/mocks", "@/mocks/*"],
              message:
                "Use a hook backed by services from @/services/registry.",
            },
            {
              group: [
                "@/services/*",
                "!@/services/registry",
                "!@/services/ports",
                "!@/services/demo-session",
                // Login/session against the real backend, like demo-session.
                "!@/services/auth-client",
                // Pure calculation engines, used for client-side previews.
                "!@/services/*-engine",
                "!@/services/sales-tax",
              ],
              allowTypeImports: true,
              message:
                "Use a hook backed by services from @/services/registry.",
            },
          ],
        },
      ],
    },
  },
  {
    // Organization structure is still seed data in every mode (docs/TODO.md).
    files: ["src/hooks/use-org-context.ts"],
    rules: { "@typescript-eslint/no-restricted-imports": "off" },
  },
  globalIgnores([
    ".next/**",
    "node_modules/**",
    "coverage/**",
    "next-env.d.ts",
    "public/mockServiceWorker.js",
    // Separate NestJS project with its own tsconfig/tooling.
    "backend/**",
  ]),
]);
