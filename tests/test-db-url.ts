/**
 * Shared test-infrastructure helper: resolves the PostgreSQL password for the
 * local Dockerized development database without hardcoding it.
 *
 * Order: POSTGRES_PASSWORD environment variable, then the local `.env` file
 * (the same file docker-compose reads), then the documented local default.
 * The test database is always the isolated `sponsorhub_test` database on the
 * local Docker PostgreSQL (host port 5433) — never the normal `sponsorhub`
 * database.
 */

import { readFileSync } from "node:fs";
import path from "node:path";

export function resolvePostgresPassword(): string {
  if (process.env.POSTGRES_PASSWORD) return process.env.POSTGRES_PASSWORD;
  try {
    const envFile = readFileSync(path.resolve(process.cwd(), ".env"), "utf-8");
    const match = envFile.match(/^POSTGRES_PASSWORD="?([^"\r\n]+)"?$/m);
    if (match) return match[1];
  } catch {
    // no .env file — fall through to the default
  }
  // Documented local default (docker-compose default stack, fictional data).
  return "sponsorhub_dev_password";
}

export function testDatabaseUrl(): string {
  if (process.env.TEST_DATABASE_URL) return process.env.TEST_DATABASE_URL;
  return `postgresql://sponsorhub:${resolvePostgresPassword()}@localhost:5433/sponsorhub_test`;
}
