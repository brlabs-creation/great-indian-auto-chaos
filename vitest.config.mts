import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["packages/*/test/**/*.test.ts", "apps/*/src/**/*.test.ts", "apps/*/test/**/*.test.ts"],
    env: { LOG_LEVEL: "silent", RECONNECT_SECONDS: "3", CREATES_PER_MINUTE: "1000", JOINS_PER_MINUTE: "5000" },
    testTimeout: 20000,
  },
});
