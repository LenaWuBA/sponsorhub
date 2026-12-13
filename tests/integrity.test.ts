/**
 * Test area F: data integrity.
 * Verifies database CHECK constraints and foreign-key restrictions remain
 * effective at the PostgreSQL level, and that rejected operations leave no
 * partially applied changes.
 */

import { Prisma } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { prisma } from "./setup";
import { makeAgreement, makeBenefit, makeFulfillment, makeSponsor } from "./fixtures";
import { createFulfillment } from "@/lib/services/fulfillments";
import { deleteSponsor as deleteSponsorService } from "@/lib/services/sponsors";
import { toDateString, todayUtc } from "@/lib/metrics";

describe("Database CHECK constraints", () => {
  it("rejects negative agreement amounts", async () => {
    const sponsor = await makeSponsor();
    await expect(
      prisma.agreement.create({
        data: {
          sponsorId: sponsor.id,
          title: "Bad Amount",
          level: "GOLD",
          amount: "-1.00",
          startDate: new Date("2026-01-01T00:00:00.000Z"),
          endDate: new Date("2026-12-31T00:00:00.000Z"),
        },
      })
    ).rejects.toThrow();
    expect(await prisma.agreement.count()).toBe(0);
  });

  it("rejects agreements with inverted date ranges", async () => {
    const sponsor = await makeSponsor();
    await expect(
      prisma.agreement.create({
        data: {
          sponsorId: sponsor.id,
          title: "Bad Dates",
          level: "GOLD",
          amount: "10.00",
          startDate: new Date("2026-12-31T00:00:00.000Z"),
          endDate: new Date("2026-01-01T00:00:00.000Z"),
        },
      })
    ).rejects.toThrow();
    expect(await prisma.agreement.count()).toBe(0);
  });

  it("rejects non-positive committed units at the database level", async () => {
    const sponsor = await makeSponsor();
    const agreement = await makeAgreement(sponsor.id);
    for (const bad of [0, -4]) {
      await expect(
        prisma.benefit.create({
          data: {
            agreementId: agreement.id,
            name: "Bad Benefit",
            category: "EVENT_ACCESS",
            unitType: "TICKET",
            committedUnits: bad,
            dueDate: new Date("2026-06-30T00:00:00.000Z"),
          },
        })
      ).rejects.toThrow();
    }
    expect(await prisma.benefit.count()).toBe(0);
  });

  it("rejects non-positive delivered units at the database level", async () => {
    const sponsor = await makeSponsor();
    const agreement = await makeAgreement(sponsor.id);
    const benefit = await makeBenefit(agreement.id);
    await expect(
      prisma.fulfillment.create({
        data: {
          benefitId: benefit.id,
          deliveredUnits: 0,
          deliveryDate: new Date("2026-05-01T00:00:00.000Z"),
        },
      })
    ).rejects.toThrow();
    expect(await prisma.fulfillment.count()).toBe(0);
  });
});

describe("Foreign key restrictions at the database level", () => {
  it("prevents deleting a sponsor that has agreements (FK RESTRICT)", async () => {
    const sponsor = await makeSponsor();
    await makeAgreement(sponsor.id);
    await expect(prisma.sponsor.delete({ where: { id: sponsor.id } })).rejects.toThrow(
      Prisma.PrismaClientKnownRequestError
    );
    expect(await prisma.sponsor.count()).toBe(1);
  });

  it("prevents deleting an agreement that has benefits (FK RESTRICT)", async () => {
    const sponsor = await makeSponsor();
    const agreement = await makeAgreement(sponsor.id);
    await makeBenefit(agreement.id);
    await expect(prisma.agreement.delete({ where: { id: agreement.id } })).rejects.toThrow(
      Prisma.PrismaClientKnownRequestError
    );
    expect(await prisma.agreement.count()).toBe(1);
  });
});

describe("Rejected operations leave no partial state", () => {
  it("over-delivery rejection leaves fulfillment totals unchanged", async () => {
    const sponsor = await makeSponsor();
    const agreement = await makeAgreement(sponsor.id, { status: "ACTIVE" });
    const benefit = await makeBenefit(agreement.id, { committedUnits: 5 });
    await makeFulfillment(benefit.id, { deliveredUnits: 5, deliveryDate: "2026-05-01" });

    await expect(
      createFulfillment({
        benefitId: benefit.id,
        deliveredUnits: 1,
        deliveryDate: "2026-06-01",
        notes: undefined,
      })
    ).rejects.toMatchObject({ status: 409 });

    expect(await prisma.fulfillment.count()).toBe(1);
    const delivered = await prisma.fulfillment.aggregate({
      where: { benefitId: benefit.id },
      _sum: { deliveredUnits: true },
    });
    expect(delivered._sum.deliveredUnits).toBe(5);
  });

  it("failed commitment reduction leaves the original commitment intact", async () => {
    const { updateBenefit } = await import("@/lib/services/benefits");
    const sponsor = await makeSponsor();
    const agreement = await makeAgreement(sponsor.id, { status: "ACTIVE" });
    const benefit = await makeBenefit(agreement.id, { committedUnits: 10 });
    await makeFulfillment(benefit.id, { deliveredUnits: 7, deliveryDate: "2026-05-01" });

    await expect(updateBenefit(benefit.id, { committedUnits: 3 })).rejects.toMatchObject({
      status: 409,
    });
    const row = await prisma.benefit.findUniqueOrThrow({ where: { id: benefit.id } });
    expect(row.committedUnits).toBe(10);
  });

  it("sponsor deletion conflict preserves the sponsor record", async () => {
    const sponsor = await makeSponsor();
    await makeAgreement(sponsor.id);
    await expect(deleteSponsorService(sponsor.id)).rejects.toMatchObject({ status: 409 });
    expect(await prisma.sponsor.findUnique({ where: { id: sponsor.id } })).not.toBeNull();
  });

  it("delivery dates are stored and returned as UTC calendar dates without shifts", async () => {
    const sponsor = await makeSponsor();
    const agreement = await makeAgreement(sponsor.id, { status: "ACTIVE" });
    const benefit = await makeBenefit(agreement.id);
    const delivery = await makeFulfillment(benefit.id, {
      deliveryDate: "2026-06-15",
      deliveredUnits: 1,
    });
    expect(delivery.deliveryDate).toBe("2026-06-15");

    const raw = await prisma.fulfillment.findUniqueOrThrow({
      where: { id: delivery.id },
      select: { deliveryDate: true },
    });
    expect(toDateString(raw.deliveryDate)).toBe("2026-06-15");
    expect(toDateString(raw.deliveryDate)).toBe(toDateString(new Date("2026-06-15T00:00:00.000Z")));
  });

  it("normalizes 'today' consistently for expiry checks", () => {
    const today = todayUtc();
    expect(toDateString(today)).toHaveLength(10);
    expect(today.getTime()).toBe(new Date(today.toISOString().slice(0, 10) + "T00:00:00.000Z").getTime());
  });
});

describe("Check constraint and delete restrictions re-verified via services", () => {
  it("keeps money as decimal with exact 2-decimal serialization", async () => {
    const sponsor = await makeSponsor();
    const agreement = await makeAgreement(sponsor.id, { amount: "12345.67" });
    expect(agreement.amount).toBe("12345.67");
  });

  it("allows deleting fulfillment records (leaf records) after confirmation semantics", async () => {
    const sponsor = await makeSponsor();
    const agreement = await makeAgreement(sponsor.id, { status: "ACTIVE" });
    const benefit = await makeBenefit(agreement.id);
    const record = await makeFulfillment(benefit.id, { deliveredUnits: 2 });
    const result = await import("@/lib/services/fulfillments").then((m) =>
      m.deleteFulfillment(record.id)
    );
    expect(result).toEqual({ id: record.id });
  });
});
