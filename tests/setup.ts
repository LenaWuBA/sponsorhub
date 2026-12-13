/**
 * Per-test cleanup for the ISOLATED test database.
 *
 * DESTRUCTIVE ONLY TO `sponsorhub_test`: every test runs against an empty
 * database. A hard guard refuses to truncate anything except the test
 * database, so the normal SponsorHub database and any other database can
 * never be affected, even on misconfiguration.
 */

import { PrismaClient } from "@prisma/client";
import { afterAll, beforeEach } from "vitest";

export const prisma = new PrismaClient();

beforeEach(async () => {
  const url = process.env.DATABASE_URL ?? "";
  if (!/sponsorhub_test(\?|$)/.test(url)) {
    throw new Error(
      `Safety guard: tests refused to run against DATABASE_URL "${url}". Only the isolated sponsorhub_test database is allowed.`
    );
  }
  await prisma.$executeRawUnsafe(
    `TRUNCATE "Fulfillment", "Benefit", "Agreement", "Sponsor" CASCADE`
  );
});

afterAll(async () => {
  await prisma.$disconnect();
});
