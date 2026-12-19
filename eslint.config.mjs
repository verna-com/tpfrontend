import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // UI and hooks reach data only through the registry's ports.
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
              group: [
                "@/services/*",
                "!@/services/registry",
                "!@/services/ports",
                "!@/services/session",
                // Login/session against the real backend.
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
  globalIgnores([
    ".next/**",
    "node_modules/**",
    "coverage/**",
    "next-env.d.ts",
    // Separate NestJS project with its own tsconfig/tooling.
    "backend/**",
  ]),
]);
