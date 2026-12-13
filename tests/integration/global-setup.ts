/**
 * HTTP integration global setup.
 *
 * 1. Applies committed migrations to the ISOLATED `sponsorhub_test` database
 *    (host port 5433) and runs the non-destructive seed so the suite starts
 *    from the documented synthetic dataset.
 * 2. Starts a dedicated Next.js production server (`next start`) on
 *    http://localhost:3100 against the test database, using the existing
 *    `npm run build` output. It never touches the normal `sponsorhub`
 *    database (port 5432 inside Docker, exposed on host 5433 only via the
 *    normal environment).
 * 3. Waits for /api/health, tears the server down after the suite.
 */

import { spawn, type ChildProcess } from "node:child_process";
import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { testDatabaseUrl } from "../test-db-url";

const PORT = 3100;
const BASE = `http://localhost:${PORT}`;
const TEST_DB = testDatabaseUrl();

let server: ChildProcess | null = null;

export async function setup() {
  // Isolated database: migrate + seed (idempotent, non-destructive).
  process.env.DATABASE_URL = TEST_DB;
  execSync("npx prisma migrate deploy", { stdio: "inherit", env: { ...process.env } });
  execSync("npx prisma db seed", { stdio: "inherit", env: { ...process.env } });

  // Serve the existing production build against the test database.
  // Spawn `next` via node directly (Node >= 18.20 refuses to spawn .cmd
  // shims without a shell; a direct binary path is also more portable).
  const buildDir = path.resolve(process.cwd(), ".next");
  if (!existsSync(buildDir)) {
    throw new Error(
      "No production build found. Run `npm run build` before the HTTP integration tests (npm run test:http)."
    );
  }
  const nextBin = path.resolve(process.cwd(), "node_modules", "next", "dist", "bin", "next");

  server = spawn(process.execPath, [nextBin, "start", "-p", String(PORT)], {
    env: { ...process.env, DATABASE_URL: TEST_DB, PORT: String(PORT) },
    stdio: ["ignore", "pipe", "pipe"],
    cwd: process.cwd(),
  });
  server.stdout?.on("data", (d) => process.stdout.write(`[int-app] ${d}`));
  server.stderr?.on("data", (d) => process.stderr.write(`[int-app] ${d}`));

  // Wait for /api/health (up to 60 s).
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${BASE}/api/health`);
      if (res.ok) {
        const body = (await res.json()) as { status?: string };
        if (body.status === "ok") return;
      }
    } catch {
      // not ready yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Integration app did not become healthy at ${BASE}/api/health within 60s`);
}

export async function teardown() {
  if (server) {
    server.kill();
    // Give the process a moment to exit on Windows.
    await new Promise((r) => setTimeout(r, 500));
  }
}
