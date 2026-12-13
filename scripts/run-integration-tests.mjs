/**
 * Runs the HTTP integration suite (INTEGRATION=1) cross-platform:
 *   node scripts/run-integration-tests.mjs
 *
 * Prerequisite: a production build (`npm run build`) - the harness serves
 * the built app with `next start` on http://localhost:3100 against the
 * isolated sponsorhub_test database.
 */
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const vitestPkg = require("vitest/package.json");
const vitestCli = path.join(path.dirname(require.resolve("vitest/package.json")), vitestPkg.bin.vitest);

const child = spawn(process.execPath, [vitestCli, "run"], {
  stdio: "inherit",
  env: { ...process.env, INTEGRATION: "1" },
});
child.on("exit", (code) => process.exit(code ?? 1));
