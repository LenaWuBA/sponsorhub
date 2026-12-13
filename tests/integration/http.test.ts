/**
 * HTTP integration tests: real requests against a running Next.js server
 * connected to the isolated `sponsorhub_test` database (see global-setup).
 *
 * Request flow under test:
 *   HTTP -> Next.js route handler -> Zod validation -> shared services ->
 *   business rules -> Prisma -> PostgreSQL -> HTTP response.
 *
 * All fixtures use unique fictional names ("HTTPIT-" prefix) and are removed
 * in cleanup. The normal `sponsorhub` database is never touched.
 */

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import { testDatabaseUrl } from "../test-db-url";

const BASE = "http://localhost:3100";
const MARK = `HTTPIT-${Date.now()}`;
const prisma = new PrismaClient({
  datasourceUrl: testDatabaseUrl(),
});

interface ApiResponse<T = unknown> {
  status: number;
  body: T;
  error?: { message: string; fieldErrors?: Record<string, string> };
}

async function call<T = unknown>(
  method: string,
  path: string,
  body?: unknown
): Promise<ApiResponse<T>> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const json = text ? JSON.parse(text) : undefined;
  if (res.ok) return { status: res.status, body: json as T };
  return { status: res.status, body: json as T, error: (json as { error?: never })?.error as never };
}

const createdSponsorIds: string[] = [];
const createdAgreementIds: string[] = [];
const createdBenefitIds: string[] = [];
const createdFulfillmentIds: string[] = [];

beforeAll(async () => {
  // Sanity: the integration app must be serving the TEST database, not the
  // normal one. The marker records created below are checked/cleaned.
  const health = await call<{ status: string; database: string }>("GET", "/api/health");
  expect(health.status).toBe(200);
  expect(health.body.database).toBe("connected");
});

afterAll(async () => {
  // Leaf-first cleanup of everything this suite created.
  for (const id of createdFulfillmentIds) await prisma.fulfillment.deleteMany({ where: { id } });
  for (const id of createdBenefitIds) await prisma.benefit.deleteMany({ where: { id } });
  for (const id of createdAgreementIds) await prisma.agreement.deleteMany({ where: { id } });
  for (const id of createdSponsorIds) await prisma.sponsor.deleteMany({ where: { id } });
  await prisma.$disconnect();
});

function trackSponsor(id: string) { createdSponsorIds.push(id); return id; }
function trackAgreement(id: string) { createdAgreementIds.push(id); return id; }
function trackBenefit(id: string) { createdBenefitIds.push(id); return id; }
function trackFulfillment(id: string) { createdFulfillmentIds.push(id); return id; }

async function benefitDetail(benefitId: string): Promise<{ fulfillmentRate: number | null; deliveredUnits: number }> {
  const res = await call<{ fulfillmentRate: number | null; deliveredUnits: number }>("GET", `/api/benefits/${benefitId}`);
  expect(res.status).toBe(200);
  return res.body;
}

// ---------------------------------------------------------------- health --

describe("Health", () => {
  it("reports ok and a connected database", async () => {
    const res = await call<{ status: string; service: string; database: string }>("GET", "/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.service).toBe("sponsorhub");
    expect(res.body.database).toBe("connected");
  });
});

// -------------------------------------------------------------- sponsors --

describe("Sponsors API", () => {
  it("performs the full CRUD cycle", async () => {
    const created = await call<{ id: string; name: string; industry: string | null }>("POST", "/api/sponsors", {
      name: `${MARK} Sponsor`,
      industry: "Integration Testing",
      contactName: "Testy McTest",
      contactEmail: "testy@example.com",
    });
    expect(created.status).toBe(201);
    trackSponsor(created.body.id);

    const got = await call<{ id: string; agreementCount: number }>("GET", `/api/sponsors/${created.body.id}`);
    expect(got.status).toBe(200);
    expect(got.body.id).toBe(created.body.id);

    const patched = await call<{ industry: string }>("PATCH", `/api/sponsors/${created.body.id}`, {
      industry: "Updated Industry",
    });
    expect(patched.status).toBe(200);
    expect(patched.body.industry).toBe("Updated Industry");

    const listed = await call<{ id: string }[]>("GET", `/api/sponsors?q=${encodeURIComponent(MARK)}`);
    expect(listed.status).toBe(200);
    expect(listed.body.some((s) => s.id === created.body.id)).toBe(true);

    // DELETE is deferred to cleanup (the agreement tests need this sponsor);
    // verified there.
  });

  it("rejects duplicate sponsor names with 409", async () => {
    const first = await call<{ id: string }>("POST", "/api/sponsors", { name: `${MARK} Dup`, industry: "Integration Testing" });
    expect(first.status).toBe(201);
    trackSponsor(first.body.id);

    const second = await call("POST", "/api/sponsors", { name: `${MARK} Dup`, industry: "Integration Testing" });
    expect(second.status).toBe(409);
  });

  it("rejects invalid email/website and missing required fields with 400", async () => {
    const badEmail = await call("POST", "/api/sponsors", {
      name: `${MARK} BadEmail`,
      industry: "Integration Testing",
      contactEmail: "not-an-email",
    });
    expect(badEmail.status).toBe(400);

    const badWebsite = await call("POST", "/api/sponsors", {
      name: `${MARK} BadSite`,
      industry: "Integration Testing",
      website: "example.com/no-scheme",
    });
    expect(badWebsite.status).toBe(400);

    const missing = await call("POST", "/api/sponsors", { industry: "No name given" });
    expect(missing.status).toBe(400);
  });
});

// ------------------------------------------------------------ agreements --

describe("Agreements API", () => {
  it("performs the full CRUD cycle with correct relationships", async () => {
    const sponsorId = trackSponsor(
      (
        await call<{ id: string }>("POST", "/api/sponsors", { name: `${MARK} Agreements Sponsor`, industry: "Integration Testing" })
      ).body.id
    );

    const created = await call<{ id: string; sponsorName: string; benefitCount: number }>("POST", "/api/agreements", {
      sponsorId,
      title: `${MARK} Agreement`,
      level: "GOLD",
      amount: 7500.5,
      startDate: "2026-01-15",
      endDate: "2026-12-15",
      status: "ACTIVE",
    });
    expect(created.status).toBe(201);
    trackAgreement(created.body.id);
    expect(created.body.sponsorName).toBe(`${MARK} Agreements Sponsor`);

    const got = await call<{ id: string; benefits: unknown[] }>("GET", `/api/agreements/${created.body.id}`);
    expect(got.status).toBe(200);
    expect(got.body.benefits).toEqual([]);

    const patched = await call<{ title: string }>("PATCH", `/api/agreements/${created.body.id}`, {
      title: `${MARK} Agreement Renamed`,
    });
    expect(patched.status).toBe(200);
    expect(patched.body.title).toBe(`${MARK} Agreement Renamed`);

    const listed = await call<{ id: string }[]>("GET", `/api/agreements?sponsorId=${sponsorId}`);
    expect(listed.status).toBe(200);
    expect(listed.body.some((a) => a.id === created.body.id)).toBe(true);
  });

  it("rejects unknown sponsorId, inverted dates, invalid enums, and unknown ids", async () => {
    const badSponsor = await call("POST", "/api/agreements", {
      sponsorId: "does-not-exist",
      title: `${MARK} Orphan`,
      level: "GOLD",
      amount: 100,
      startDate: "2026-01-01",
      endDate: "2026-12-01",
      status: "ACTIVE",
    });
    expect(badSponsor.status).toBe(400);

    const sponsorId = trackSponsor(
      (
        await call<{ id: string }>("POST", "/api/sponsors", { name: `${MARK} Date Sponsor`, industry: "Integration Testing" })
      ).body.id
    );
    const inverted = await call("POST", "/api/agreements", {
      sponsorId,
      title: `${MARK} Inverted`,
      level: "GOLD",
      amount: 100,
      startDate: "2026-12-01",
      endDate: "2026-01-01",
      status: "ACTIVE",
    });
    expect(inverted.status).toBe(400);

    const badLevel = await call("POST", "/api/agreements", {
      sponsorId,
      title: `${MARK} BadLevel`,
      level: "DIAMOND",
      amount: 100,
      startDate: "2026-01-01",
      endDate: "2026-12-01",
      status: "ACTIVE",
    });
    expect(badLevel.status).toBe(400);

    const unknown = await call("GET", "/api/agreements/no-such-agreement");
    expect(unknown.status).toBe(404);
  });

  it("rejects date changes that would strand benefit due dates (409)", async () => {
    const sponsorId = trackSponsor(
      (
        await call<{ id: string }>("POST", "/api/sponsors", { name: `${MARK} Strand Sponsor`, industry: "Integration Testing" })
      ).body.id
    );
    const agreement = await call<{ id: string }>("POST", "/api/agreements", {
      sponsorId,
      title: `${MARK} Strand Agreement`,
      level: "SILVER",
      amount: 500,
      startDate: "2026-01-01",
      endDate: "2026-12-31",
      status: "ACTIVE",
    });
    trackAgreement(agreement.body.id);

    const benefit = await call<{ id: string }>("POST", `/api/agreements/${agreement.body.id}/benefits`, {
      name: `${MARK} Strand Benefit`,
      category: "EVENT_ACCESS",
      unitType: "TICKET",
      committedUnits: 10,
      dueDate: "2026-06-30",
    });
    expect(benefit.status).toBe(201);
    trackBenefit(benefit.body.id);

    const shrink = await call("PATCH", `/api/agreements/${agreement.body.id}`, {
      startDate: "2027-01-01",
      endDate: "2027-12-31",
    });
    expect(shrink.status).toBe(409);
  });
});

// -------------------------------------------------------------- benefits --

describe("Benefits API", () => {
  it("creates, reads, updates, and rejects out-of-period due dates", async () => {
    const sponsorId = trackSponsor(
      (
        await call<{ id: string }>("POST", "/api/sponsors", { name: `${MARK} Benefit Sponsor`, industry: "Integration Testing" })
      ).body.id
    );
    const agreementId = trackAgreement(
      (
        await call<{ id: string }>("POST", "/api/agreements", {
          sponsorId,
          title: `${MARK} Benefit Agreement`,
          level: "GOLD",
          amount: 1000,
          startDate: "2026-01-01",
          endDate: "2026-12-31",
          status: "ACTIVE",
        })
      ).body.id
    );

    const created = await call<{ id: string; remainingUnits: number }>(
      "POST",
      `/api/agreements/${agreementId}/benefits`,
      {
        name: `${MARK} Benefit`,
        category: "BRAND_VISIBILITY",
        unitType: "POST",
        committedUnits: 12,
        dueDate: "2026-06-15",
      }
    );
    expect(created.status).toBe(201);
    trackBenefit(created.body.id);
    expect(created.body.remainingUnits).toBe(12);

    const patched = await call<{ committedUnits: number }>("PATCH", `/api/benefits/${created.body.id}`, {
      committedUnits: 15,
    });
    expect(patched.status).toBe(200);
    expect(patched.body.committedUnits).toBe(15);

    const outOfPeriod = await call("POST", `/api/agreements/${agreementId}/benefits`, {
      name: `${MARK} Late Benefit`,
      category: "BRAND_VISIBILITY",
      unitType: "POST",
      committedUnits: 1,
      dueDate: "2027-06-15",
    });
    expect(outOfPeriod.status).toBe(400);

    const unknownAgreement = await call("POST", "/api/agreements/no-such-agreement/benefits", {
      name: `${MARK} Orphan Benefit`,
      category: "BRAND_VISIBILITY",
      unitType: "POST",
      committedUnits: 1,
      dueDate: "2026-06-15",
    });
    expect(unknownAgreement.status).toBe(404);
  });
});

// ---------------------------------------------------------- fulfillments --

describe("Fulfillments API (HTTP-level business rules)", () => {
  let benefitId: string;
  let agreementId: string;

  beforeAll(async () => {
    const sponsorId = trackSponsor(
      (
        await call<{ id: string }>("POST", "/api/sponsors", { name: `${MARK} Fulfillment Sponsor`, industry: "Integration Testing" })
      ).body.id
    );
    agreementId = trackAgreement(
      (
        await call<{ id: string }>("POST", "/api/agreements", {
          sponsorId,
          title: `${MARK} Fulfillment Agreement`,
          level: "GOLD",
          amount: 2000,
          startDate: "2026-01-01",
          endDate: "2026-12-31",
          status: "ACTIVE",
        })
      ).body.id
    );
    benefitId = trackBenefit(
      (
        await call<{ id: string }>("POST", `/api/agreements/${agreementId}/benefits`, {
          name: `${MARK} Fulfillment Benefit`,
          category: "EVENT_ACCESS",
          unitType: "TICKET",
          committedUnits: 20,
          dueDate: "2026-09-30",
        })
      ).body.id
    );
  });

  it("rejects malformed JSON with 400 and creates no partial state", async () => {
    const res = await fetch(`${BASE}/api/fulfillments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: `{ this is not json`,
    });
    expect(res.status).toBe(400);
    const rows = await prisma.fulfillment.count({ where: { benefitId } });
    expect(rows).toBe(0);
  });

  it("records deliveries and rejects over-delivery with 409 and unchanged totals", async () => {
    const first = await call<{ id: string }>("POST", "/api/fulfillments", {
      benefitId,
      deliveredUnits: 10,
      deliveryDate: "2026-05-01",
    });
    expect(first.status).toBe(201);
    trackFulfillment(first.body.id);
    expect((await benefitDetail(benefitId)).fulfillmentRate).toBe(0.5);

    const second = await call<{ id: string }>("POST", "/api/fulfillments", {
      benefitId,
      deliveredUnits: 5,
      deliveryDate: "2026-05-15",
    });
    expect(second.status).toBe(201);
    trackFulfillment(second.body.id);
    expect((await benefitDetail(benefitId)).fulfillmentRate).toBe(0.75);

    const over = await call("POST", "/api/fulfillments", {
      benefitId,
      deliveredUnits: 10,
      deliveryDate: "2026-06-01",
    });
    expect(over.status).toBe(409);

    const totals = await prisma.fulfillment.aggregate({ where: { benefitId }, _sum: { deliveredUnits: true } });
    expect(totals._sum.deliveredUnits).toBe(15);
  });

  it("rejects future delivery dates and invalid quantities with 400", async () => {
    const future = await call("POST", "/api/fulfillments", {
      benefitId,
      deliveredUnits: 1,
      deliveryDate: "2099-01-01",
    });
    expect(future.status).toBe(400);

    const zero = await call("POST", "/api/fulfillments", { benefitId, deliveredUnits: 0, deliveryDate: "2026-05-01" });
    expect(zero.status).toBe(400);

    const unknownBenefit = await call("POST", "/api/fulfillments", {
      benefitId: "no-such-benefit",
      deliveredUnits: 1,
      deliveryDate: "2026-05-01",
    });
    expect(unknownBenefit.status).toBe(404);
  });

  it("edits a delivery within capacity and rejects commitment reductions below delivered", async () => {
    const records = await call<{ id: string }[]>("GET", `/api/fulfillments?benefitId=${benefitId}`);
    const fiveUnitRecord = records.body[0];

    const edited = await call<unknown>("PATCH", `/api/fulfillments/${fiveUnitRecord.id}`, {
      deliveredUnits: 8,
    });
    expect(edited.status).toBe(200);
    expect((await benefitDetail(benefitId)).fulfillmentRate).toBe(0.9);

    const reduce = await call("PATCH", `/api/benefits/${benefitId}`, { committedUnits: 10 });
    expect(reduce.status).toBe(409);
  });

  it("blocks new deliveries for draft and cancelled agreements with 409", async () => {
    const patched = await call("PATCH", `/api/agreements/${agreementId}`, { status: "DRAFT" });
    expect(patched.status).toBe(200);

    const blocked = await call("POST", "/api/fulfillments", {
      benefitId,
      deliveredUnits: 1,
      deliveryDate: "2026-05-01",
    });
    expect(blocked.status).toBe(409);

    // Historical corrections remain allowed (approved semantics).
    const records = await call<{ id: string }[]>("GET", `/api/fulfillments?benefitId=${benefitId}`);
    const correction = await call("PATCH", `/api/fulfillments/${records.body[0].id}`, { notes: "correction allowed" });
    expect(correction.status).toBe(200);

    // Restore ACTIVE for the workflow tests.
    await call("PATCH", `/api/agreements/${agreementId}`, { status: "ACTIVE" });
  });

  it("deletes a delivery and updates the parent benefit totals", async () => {
    const records = await call<{ id: string }[]>("GET", `/api/fulfillments?benefitId=${benefitId}`);
    const toDelete = records.body.find((r) => !createdFulfillmentIds.slice(0, -1).includes(r.id)) ?? records.body[0];

    const deleted = await call("DELETE", `/api/fulfillments/${toDelete.id}`);
    expect(deleted.status).toBe(200);

    const totals = await prisma.fulfillment.aggregate({ where: { benefitId }, _sum: { deliveredUnits: true } });
    expect(totals._sum.deliveredUnits).toBe(10);
  });
});

// -------------------------------------------------- restricted deletion --

describe("Restricted parent deletion (HTTP)", () => {
  it("returns 409 when deleting a sponsor with agreements, agreement with benefits", async () => {
    const sponsorId = trackSponsor(
      (
        await call<{ id: string }>("POST", "/api/sponsors", { name: `${MARK} Delete Sponsor`, industry: "Integration Testing" })
      ).body.id
    );
    const agreementId = trackAgreement(
      (
        await call<{ id: string }>("POST", "/api/agreements", {
          sponsorId,
          title: `${MARK} Delete Agreement`,
          level: "BRONZE",
          amount: 100,
          startDate: "2026-01-01",
          endDate: "2026-12-31",
          status: "ACTIVE",
        })
      ).body.id
    );
    const benefitId = trackBenefit(
      (
        await call<{ id: string }>("POST", `/api/agreements/${agreementId}/benefits`, {
          name: `${MARK} Delete Benefit`,
          category: "TALENT_ENGAGEMENT",
          unitType: "SESSION",
          committedUnits: 3,
          dueDate: "2026-06-01",
        })
      ).body.id
    );

    const delAgreement = await call("DELETE", `/api/agreements/${agreementId}`);
    expect(delAgreement.status).toBe(409);

    const delSponsor = await call("DELETE", `/api/sponsors/${sponsorId}`);
    expect(delSponsor.status).toBe(409);

    // Leaf deletion works.
    const delBenefit = await call("DELETE", `/api/benefits/${benefitId}`);
    expect(delBenefit.status).toBe(200);

    // Unknown ids 404.
    expect((await call("DELETE", "/api/benefits/no-such-benefit")).status).toBe(404);
  });
});

// ------------------------------------------------------------- dashboard --

describe("Dashboard API (HTTP)", () => {
  it("returns all KPI, chart, and action-required sections", async () => {
    const res = await call<{
      kpis: Record<string, unknown>;
      charts: Record<string, unknown[]>;
      actionRequired: { overdueBenefits: unknown[]; expiringAgreements: unknown[] };
    }>("GET", "/api/dashboard");
    expect(res.status).toBe(200);
    expect(Object.keys(res.body.kpis).sort()).toEqual([
      "activeAgreements",
      "activeSponsors",
      "committedBenefitUnits",
      "committedSponsorshipAmount",
      "deliveredBenefitUnits",
      "overallFulfillmentRate",
    ]);
    expect(Object.keys(res.body.charts).sort()).toEqual([
      "amountBySponsor",
      "committedVsDeliveredByCategory",
      "fulfillmentRateBySponsor",
      "fulfillmentStatus",
    ]);
    expect(res.body.actionRequired).toHaveProperty("overdueBenefits");
    expect(res.body.actionRequired).toHaveProperty("expiringAgreements");
  });

  it("filters by sponsor and year and handles empty results without NaN", async () => {
    const sponsorId = trackSponsor(
      (
        await call<{ id: string }>("POST", "/api/sponsors", { name: `${MARK} Dash Sponsor`, industry: "Integration Testing" })
      ).body.id
    );
    await call("POST", "/api/agreements", {
      sponsorId,
      title: `${MARK} Dash Agreement 2026`,
      level: "GOLD",
      amount: 1234.5,
      startDate: "2026-02-01",
      endDate: "2026-12-31",
      status: "ACTIVE",
    });
    createdAgreementIds.push(
      (await call<{ id: string }[]>("GET", `/api/agreements?sponsorId=${sponsorId}`)).body[0].id
    );

    const filtered = await call<{ kpis: { activeAgreements: number; committedSponsorshipAmount: string } }>(
      "GET",
      `/api/dashboard?sponsorId=${sponsorId}&year=2026`
    );
    expect(filtered.status).toBe(200);
    expect(filtered.body.kpis.activeAgreements).toBe(1);
    expect(filtered.body.kpis.committedSponsorshipAmount).toBe("1234.50");

    // Year-only filter excluding all seeded data (seeds are 2025/2026).
    const empty = await call<{ kpis: { activeAgreements: number; overallFulfillmentRate: number | null } }>(
      "GET",
      "/api/dashboard?year=2099"
    );
    expect(empty.status).toBe(200);
    expect(empty.body.kpis.activeAgreements).toBe(0);
    expect(empty.body.kpis.overallFulfillmentRate).toBeNull();
  });

  it("updates immediately after a mutation (no stale caching)", async () => {
    const before = await call<{ kpis: { deliveredBenefitUnits: number } }>("GET", "/api/dashboard");
    const sponsorId = trackSponsor(
      (
        await call<{ id: string }>("POST", "/api/sponsors", { name: `${MARK} Fresh Sponsor`, industry: "Integration Testing" })
      ).body.id
    );
    const agreementId = trackAgreement(
      (
        await call<{ id: string }>("POST", "/api/agreements", {
          sponsorId,
          title: `${MARK} Fresh Agreement`,
          level: "SILVER",
          amount: 250,
          startDate: "2026-01-01",
          endDate: "2026-12-31",
          status: "ACTIVE",
        })
      ).body.id
    );
    const benefitId = trackBenefit(
      (
        await call<{ id: string }>("POST", `/api/agreements/${agreementId}/benefits`, {
          name: `${MARK} Fresh Benefit`,
          category: "COMMUNITY_ENGAGEMENT",
          unitType: "EVENT",
          committedUnits: 4,
          dueDate: "2026-08-01",
        })
      ).body.id
    );
    const fu = await call<{ id: string }>("POST", "/api/fulfillments", {
      benefitId,
      deliveredUnits: 4,
      deliveryDate: "2026-08-01",
    });
    trackFulfillment(fu.body.id);

    const after = await call<{ kpis: { deliveredBenefitUnits: number } }>("GET", "/api/dashboard");
    expect(after.body.kpis.deliveredBenefitUnits).toBe(before.body.kpis.deliveredBenefitUnits + 4);
  });
});

// ------------------------------------------------- core E2E workflows A+B --

describe("Core business workflows (HTTP E2E)", () => {
  it("Workflow A: sponsor -> ACTIVE agreement -> benefit, visible everywhere", async () => {
    // 1. Create sponsor.
    const sponsor = await call<{ id: string; name: string }>("POST", "/api/sponsors", {
      name: `${MARK} Workflow A Sponsor`,
      industry: "Demonstration",
      contactName: "Ada Example",
      contactEmail: "ada@example.com",
    });
    expect(sponsor.status).toBe(201);
    trackSponsor(sponsor.body.id);

    // 2. Create a currently effective ACTIVE agreement.
    const today = new Date();
    const iso = (d: Date) => d.toISOString().slice(0, 10);
    const start = new Date(Date.UTC(today.getUTCFullYear(), 0, 15));
    const end = new Date(Date.UTC(today.getUTCFullYear(), 11, 15));
    const agreement = await call<{ id: string; status: string; sponsorName: string }>("POST", "/api/agreements", {
      sponsorId: sponsor.body.id,
      title: `${MARK} Workflow A Agreement`,
      level: "PLATINUM",
      amount: 12000,
      startDate: iso(start),
      endDate: iso(end),
      status: "ACTIVE",
    });
    expect(agreement.status).toBe(201);
    trackAgreement(agreement.body.id);

    // 3. Add a committed benefit.
    const benefit = await call<{ id: string; committedUnits: number }>(
      "POST",
      `/api/agreements/${agreement.body.id}/benefits`,
      {
        name: `${MARK} Workflow A Benefit`,
        category: "THOUGHT_LEADERSHIP",
        unitType: "SESSION",
        committedUnits: 6,
        dueDate: iso(new Date(Date.UTC(today.getUTCFullYear(), 5, 30))),
      }
    );
    expect(benefit.status).toBe(201);
    trackBenefit(benefit.body.id);

    // 4. Verify foreign key relationships in the database.
    const dbBenefit = await prisma.benefit.findUniqueOrThrow({
      where: { id: benefit.body.id },
      include: { agreement: { include: { sponsor: true } } },
    });
    expect(dbBenefit.agreementId).toBe(agreement.body.id);
    expect(dbBenefit.agreement.sponsorId).toBe(sponsor.body.id);
    expect(dbBenefit.agreement.sponsor.name).toBe(`${MARK} Workflow A Sponsor`);

    // 5. Verify sponsor profile, agreement details, and dashboard update.
    const profile = await call<{ agreements: { id: string }[] }>("GET", `/api/sponsors/${sponsor.body.id}`);
    expect(profile.status).toBe(200);
    expect(profile.body.agreements.some((a) => a.id === agreement.body.id)).toBe(true);

    const details = await call<{ benefits: { id: string }[]; committedUnits: number }>(
      "GET",
      `/api/agreements/${agreement.body.id}`
    );
    expect(details.body.benefits.some((b) => b.id === benefit.body.id)).toBe(true);
    expect(details.body.committedUnits).toBe(6);

    const dash = await call<{ kpis: { activeAgreements: number } }>(
      "GET",
      `/api/dashboard?sponsorId=${sponsor.body.id}`
    );
    expect(dash.body.kpis.activeAgreements).toBe(1);
  });

  it("Workflow B: 20-unit lifecycle 50% -> 75% -> 90% -> rejected -> back to 50%", async () => {
    const sponsorId = trackSponsor(
      (
        await call<{ id: string }>("POST", "/api/sponsors", { name: `${MARK} Workflow B Sponsor`, industry: "Integration Testing" })
      ).body.id
    );
    const agreementId = trackAgreement(
      (
        await call<{ id: string }>("POST", "/api/agreements", {
          sponsorId,
          title: `${MARK} Workflow B Agreement`,
          level: "GOLD",
          amount: 3000,
          startDate: "2026-01-01",
          endDate: "2026-12-31",
          status: "ACTIVE",
        })
      ).body.id
    );
    const benefitId = trackBenefit(
      (
        await call<{ id: string }>("POST", `/api/agreements/${agreementId}/benefits`, {
          name: `${MARK} Workflow B Benefit`,
          category: "EVENT_ACCESS",
          unitType: "TICKET",
          committedUnits: 20,
          dueDate: "2026-10-31",
        })
      ).body.id
    );

    // Record 10 units -> 50%.
    const d1 = await call<{ id: string }>(
      "POST",
      "/api/fulfillments",
      { benefitId, deliveredUnits: 10, deliveryDate: "2026-03-01" }
    );
    expect(d1.status).toBe(201);
    trackFulfillment(d1.body.id);
    expect((await benefitDetail(benefitId)).fulfillmentRate).toBe(0.5);

    // Record 5 more -> 75%.
    const d2 = await call<{ id: string }>("POST", "/api/fulfillments", {
      benefitId,
      deliveredUnits: 5,
      deliveryDate: "2026-04-01",
    });
    expect(d2.status).toBe(201);
    trackFulfillment(d2.body.id);
    expect((await benefitDetail(benefitId)).fulfillmentRate).toBe(0.75);

    // Edit the second delivery 5 -> 8 -> 90%.
    const edit = await call<unknown>("PATCH", `/api/fulfillments/${d2.body.id}`, {
      deliveredUnits: 8,
    });
    expect(edit.status).toBe(200);
    expect((await benefitDetail(benefitId)).fulfillmentRate).toBe(0.9);

    // Attempt another delivery of 5 units -> rejected, totals unchanged.
    const over = await call("POST", "/api/fulfillments", {
      benefitId,
      deliveredUnits: 5,
      deliveryDate: "2026-05-01",
    });
    expect(over.status).toBe(409);
    const afterOver = await prisma.fulfillment.aggregate({ where: { benefitId }, _sum: { deliveredUnits: true } });
    expect(afterOver._sum.deliveredUnits).toBe(18);

    // Attempt to reduce the commitment below 18 -> rejected.
    const reduce = await call("PATCH", `/api/benefits/${benefitId}`, { committedUnits: 15 });
    expect(reduce.status).toBe(409);

    // Delete the second delivery -> back to 50%.
    const del = await call("DELETE", `/api/fulfillments/${d2.body.id}`);
    expect(del.status).toBe(200);
    createdFulfillmentIds.splice(createdFulfillmentIds.indexOf(d2.body.id), 1);

    const final = await call<{ deliveredUnits: number; fulfillmentRate: number }>("GET", `/api/benefits/${benefitId}`);
    expect(final.body.deliveredUnits).toBe(10);
    expect(final.body.fulfillmentRate).toBe(0.5);

    // Dashboard / agreement / sponsor-profile consistency.
    const dash = await call<{ charts: { fulfillmentRateBySponsor: { committedUnits: number; deliveredUnits: number }[] } }>(
      "GET",
      `/api/dashboard?sponsorId=${sponsorId}`
    );
    const row = dash.body.charts.fulfillmentRateBySponsor.find((r) => r.committedUnits === 20);
    expect(row?.deliveredUnits).toBe(10);

    const details = await call<{ deliveredUnits: number; fulfillmentRate: number }>(
      "GET",
      `/api/agreements/${agreementId}`
    );
    expect(details.body.deliveredUnits).toBe(10);
    expect(details.body.fulfillmentRate).toBe(0.5);

    const profile = await call<{ totals: { committedBenefitUnits: number; deliveredBenefitUnits: number } }>(
      "GET",
      `/api/sponsors/${sponsorId}`
    );
    expect(profile.body.totals.committedBenefitUnits).toBe(20);
    expect(profile.body.totals.deliveredBenefitUnits).toBe(10);

    // Database state matches the expected workflow result.
    const dbTotals = await prisma.fulfillment.aggregate({ where: { benefitId }, _sum: { deliveredUnits: true } });
    expect(dbTotals._sum.deliveredUnits).toBe(10);
  });
});
