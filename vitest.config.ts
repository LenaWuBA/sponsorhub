import { defineConfig } from "vitest/config";
import path from "node:path";

/**
 * INTEGRATION=1 switches the suite to HTTP integration mode: real HTTP
 * requests against a dedicated Next.js server on :3100 connected to the
 * isolated `sponsorhub_test` database (tests/integration/global-setup.ts).
 *
 * Default mode runs the service-layer suites against the isolated test
 * database with the safety guard in tests/setup.ts.
 */
const integration = process.env.INTEGRATION === "1";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  test: {
    environment: "node",
    include: integration ? ["tests/integration/**/*.test.ts"] : ["tests/**/*.test.ts"],
    exclude: integration ? ["**/node_modules/**"] : ["**/node_modules/**", "tests/integration/**"],
    globalSetup: integration ? "./tests/integration/global-setup.ts" : "./tests/global-setup.ts",
    setupFiles: integration ? [] : "./tests/setup.ts",
    testTimeout: integration ? 60_000 : 30_000,
    hookTimeout: integration ? 60_000 : 30_000,
    // Test files share one isolated database; run them sequentially.
    fileParallelism: false,
  },
});
