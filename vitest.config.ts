import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    globalSetup: "./tests/global-setup.ts",
    setupFiles: "./tests/setup.ts",
    testTimeout: 30_000,
    hookTimeout: 30_000,
    // Test files share one isolated database; run them sequentially.
    fileParallelism: false,
  },
});
