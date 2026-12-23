import { defineConfig, globalIgnores } from "eslint/config";
import next from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

export default defineConfig([
  ...next,
  ...typescript,
  { settings: { next: { rootDir: "apps/web" }, react: { version: "19" } } },
  globalIgnores(["**/.next*/**", "**/dist/**", "**/node_modules/**", "**/next-env.d.ts", "**/test-results/**", ".local/**"]),
]);
