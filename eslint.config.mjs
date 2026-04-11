import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Generated / local artifacts that should not participate in source linting.
    ".next-playwright/**",
    "coverage/**",
    "test-results/**",
    "src/generated/prisma/**",
    "public/uploads/**",
  ]),
]);

export default eslintConfig;
