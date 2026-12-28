import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    ".agents/**",
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Chép nguyên từ gói pdfjs-dist:
    "public/pdfjs/**",
    // File do "npm run theme:build" sinh ra:
    "src/themes/**/*.d.ts",
    "src/themes/vnudocs/vnudocs.js",
  ]),
]);

export default eslintConfig;
