import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "server-only": fileURLToPath(new URL("tools/server-only-stub.ts", import.meta.url)), "@": fileURLToPath(new URL("apps/web/src", import.meta.url)) } },
  test: {
    include: ["packages/*/test/**/*.test.ts", "apps/*/src/**/*.test.ts", "apps/*/test/**/*.test.ts"],
    env: { LOG_LEVEL: "silent", RECONNECT_SECONDS: "3", CREATES_PER_MINUTE: "1000", JOINS_PER_MINUTE: "5000", LOCAL_DATABASE_DIR: "memory://", MIGRATIONS_DIR: "supabase/migrations", DATA_DIR: join(tmpdir(), "auto-chaos-tests") },
    testTimeout: 20000,
  },
});
