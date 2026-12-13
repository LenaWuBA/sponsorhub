/**
 * Vitest global setup: applies Prisma migrations to the ISOLATED test
 * database before the suite runs.
 *
 * Safety: tests must never touch the normal `sponsorhub` database. The test
 * connection string must point at the `sponsorhub_test` database (host port
 * 5433 in the Dockerized PostgreSQL). This is asserted in tests/setup.ts.
 */

import { execSync } from "node:child_process";

process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  "postgresql://sponsorhub:sponsorhub_dev_password@localhost:5433/sponsorhub_test";

export default function globalSetup() {
  execSync("npx prisma migrate deploy", {
    stdio: "inherit",
    env: { ...process.env },
  });
}
