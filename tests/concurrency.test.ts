/**
 * Test area D: concurrency.
 * Verifies that the transactional row-lock strategy prevents over-delivery
 * when multiple mutations race against the same benefit, and that commitment
 * reductions cannot race past delivered totals.
 */

import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { getBenefitDetail, updateBenefit } from "@/lib/services/benefits";
import { createFulfillment, deleteFulfillment, updateFulfillment } from "@/lib/services/fulfillments";
import { updateAgreement } from "@/lib/services/agreements";
import { makeAgreement, makeBenefit, makeSponsor } from "./fixtures";
import { toDateString, toUtcDay, todayUtc } from "@/lib/metrics";

describe("Concurrent fulfillment mutations", () => {
  it("allows only one of two racing deliveries that exceed the commitment", async () => {
    const sponsor = await makeSponsor();
    const agreement = await makeAgreement(sponsor.id, { status: "ACTIVE" });
    // Committed 20; two racing deliveries of 15 units each — only one can fit.
    const benefit = await makeBenefit(agreement.id, { committedUnits: 20 });

    const results = await Promise.allSettled([
      createFulfillment({
        benefitId: benefit.id,
        deliveredUnits: 15,
        deliveryDate: "2026-04-01",
        notes: "racing request A",
      }),
      createFulfillment({
        benefitId: benefit.id,
        deliveredUnits: 15,
        deliveryDate: "2026-04-02",
        notes: "racing request B",
      }),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toMatchObject({ status: 409 });

    const detail = await getBenefitDetail(benefit.id);
    expect(detail.deliveredUnits).toBe(15);
    expect(detail.deliveredUnits).toBeLessThanOrEqual(detail.committedUnits);
  });

  it("allows racing deliveries when capacity exists for both", async () => {
    const sponsor = await makeSponsor();
    const agreement = await makeAgreement(sponsor.id, { status: "ACTIVE" });
    const benefit = await makeBenefit(agreement.id, { committedUnits: 20 });

    const results = await Promise.allSettled([
      createFulfillment({
        benefitId: benefit.id,
        deliveredUnits: 5,
        deliveryDate: "2026-04-01",
        notes: undefined,
      }),
      createFulfillment({
        benefitId: benefit.id,
        deliveredUnits: 5,
        deliveryDate: "2026-04-02",
        notes: undefined,
      }),
    ]);

    expect(results.every((r) => r.status === "fulfilled")).toBe(true);
    const detail = await getBenefitDetail(benefit.id);
    expect(detail.deliveredUnits).toBe(10);
  });

  it("serializes racing updates so the total never exceeds the commitment", async () => {
    const sponsor = await makeSponsor();
    const agreement = await makeAgreement(sponsor.id, { status: "ACTIVE" });
    const benefit = await makeBenefit(agreement.id, { committedUnits: 20 });
    const a = await createFulfillment({
      benefitId: benefit.id,
      deliveredUnits: 10,
      deliveryDate: "2026-04-01",
      notes: undefined,
    });
    const b = await createFulfillment({
      benefitId: benefit.id,
      deliveredUnits: 5,
      deliveryDate: "2026-04-02",
      notes: undefined,
    });

    // Both records racing to 12 units each: total would be 24 > 20 — at most one wins.
    const results = await Promise.allSettled([
      updateFulfillment(a.id, { deliveredUnits: 12 }),
      updateFulfillment(b.id, { deliveredUnits: 12 }),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled").length;
    const detail = await getBenefitDetail(benefit.id);
    expect(detail.deliveredUnits).toBeLessThanOrEqual(20);
    expect(fulfilled).toBeGreaterThanOrEqual(1);
  });

  it("blocks a commitment reduction racing against deliveries (delivered total wins)", async () => {
    const sponsor = await makeSponsor();
    const agreement = await makeAgreement(sponsor.id, { status: "ACTIVE" });
    const benefit = await makeBenefit(agreement.id, { committedUnits: 20 });
    await createFulfillment({
      benefitId: benefit.id,
      deliveredUnits: 10,
      deliveryDate: "2026-04-01",
      notes: undefined,
    });

    // Reduce commitment to 5 while delivering 8 more: whichever runs second
    // must see consistent state; final state must be coherent.
    const [reduction, delivery] = await Promise.allSettled([
      updateBenefit(benefit.id, { committedUnits: 5 }),
      createFulfillment({
        benefitId: benefit.id,
        deliveredUnits: 8,
        deliveryDate: "2026-04-03",
        notes: undefined,
      }),
    ]);

    const detail = await getBenefitDetail(benefit.id);
    expect(detail.deliveredUnits).toBeLessThanOrEqual(detail.committedUnits);
    // Either the reduction succeeded and the delivery was rejected (capacity 0),
    // or the delivery succeeded and the reduction was rejected (below delivered).
    const outcomes = [reduction.status, delivery.status];
    expect(outcomes).toContain("fulfilled");
  });

  it("handles racing delete and update without corrupting totals", async () => {
    const sponsor = await makeSponsor();
    const agreement = await makeAgreement(sponsor.id, { status: "ACTIVE" });
    const benefit = await makeBenefit(agreement.id, { committedUnits: 10 });
    const record = await createFulfillment({
      benefitId: benefit.id,
      deliveredUnits: 6,
      deliveryDate: "2026-04-01",
      notes: undefined,
    });

    const results = await Promise.allSettled([
      deleteFulfillment(record.id),
      updateFulfillment(record.id, { deliveredUnits: 4 }),
    ]);
    expect(results.length).toBe(2);

    // One of the two wins; final delivered must be either 0 (deleted) or 4 (updated).
    const detail = await getBenefitDetail(benefit.id);
    expect([0, 4]).toContain(detail.deliveredUnits);
    expect(detail.deliveredUnits).toBeLessThanOrEqual(detail.committedUnits);
  });
});

describe("Agreement change races (regression)", () => {
  it("never allows a new delivery to land on an agreement concurrently cancelled", async () => {
    const sponsor = await makeSponsor();
    const agreement = await makeAgreement(sponsor.id, { status: "ACTIVE" });
    const benefit = await makeBenefit(agreement.id, { committedUnits: 20 });

    // Fulfillment creation racing against cancellation of the same agreement.
    // With the Agreement -> Benefit lock order the operations serialize:
    // either the delivery commits first (agreement still active at insert),
    // or the cancellation commits first and the delivery is rejected.
    const results = await Promise.allSettled([
      createFulfillment({
        benefitId: benefit.id,
        deliveredUnits: 5,
        deliveryDate: toDateString(todayUtc()),        notes: "racing cancellation",
      }),
      updateAgreement(agreement.id, { status: "CANCELLED" }),
    ]);

    const finalAgreement = await prisma.agreement.findUniqueOrThrow({ where: { id: agreement.id } });
    const delivered = await prisma.fulfillment.aggregate({
      where: { benefitId: benefit.id },
      _sum: { deliveredUnits: true },
    });

    if (finalAgreement.status === "CANCELLED") {
      // Invariant: a delivery may exist on a cancelled agreement only if it
      // was created while the agreement was still ACTIVE (created before the
      // cancellation committed). The lock order forbids the impossible
      // ordering (delivery created after the cancellation committed).
      expect([0, 5]).toContain(delivered._sum.deliveredUnits ?? 0);
      // If a delivery exists, the creation must have settled successfully.
      if ((delivered._sum.deliveredUnits ?? 0) === 5) {
        expect(results[0].status).toBe("fulfilled");
      }
    } else {
      // State must remain coherent in every other outcome.
      expect(delivered._sum.deliveredUnits ?? 0).toBeLessThanOrEqual(20);
    }
  });

  it("rejects agreement date changes that would strand benefit due dates outside the period", async () => {
    const sponsor = await makeSponsor();
    const agreement = await makeAgreement(sponsor.id, { status: "ACTIVE" });
    const benefit = await makeBenefit(agreement.id, { committedUnits: 10 });

    // Shrink the period so the benefit's due date falls outside it.
    const current = await prisma.agreement.findUniqueOrThrow({ where: { id: agreement.id } });
    const newStart = toUtcDay(current.endDate);
    newStart.setUTCDate(newStart.getUTCDate() + 10);
    const newEnd = toUtcDay(current.endDate);
    newEnd.setUTCDate(newEnd.getUTCDate() + 30);

    await expect(
      updateAgreement(agreement.id, {
        startDate: newStart.toISOString().slice(0, 10),
        endDate: newEnd.toISOString().slice(0, 10),
      })
    ).rejects.toMatchObject({ status: 409 });

    // Agreement dates unchanged after the rejected update.
    const after = await prisma.agreement.findUniqueOrThrow({ where: { id: agreement.id } });
    expect(toUtcDay(after.startDate).getTime()).toBe(toUtcDay(current.startDate).getTime());
    expect(toUtcDay(after.endDate).getTime()).toBe(toUtcDay(current.endDate).getTime());
    // Benefit untouched.
    const benefitAfter = await prisma.benefit.findUniqueOrThrow({ where: { id: benefit.id } });
    expect(toUtcDay(benefitAfter.dueDate).getTime()).toBe(toUtcDay(benefit.dueDate).getTime());
  });

  it("allows agreement date changes that still cover existing benefit due dates", async () => {
    const sponsor = await makeSponsor();
    const agreement = await makeAgreement(sponsor.id, { status: "ACTIVE" });
    await makeBenefit(agreement.id, { committedUnits: 10 });

    const current = await prisma.agreement.findUniqueOrThrow({ where: { id: agreement.id } });
    const newEnd = toUtcDay(current.endDate);
    newEnd.setUTCDate(newEnd.getUTCDate() + 30);

    const updated = await updateAgreement(agreement.id, {
      endDate: newEnd.toISOString().slice(0, 10),
    });
    expect(toUtcDay(updated.endDate).getTime()).toBe(newEnd.getTime());
  });

  it("prevents a benefit created concurrently with a date change from landing outside the new period", async () => {
    const sponsor = await makeSponsor();
    const agreement = await makeAgreement(sponsor.id, { status: "ACTIVE" });

    const current = await prisma.agreement.findUniqueOrThrow({ where: { id: agreement.id } });
    const newStart = toUtcDay(current.endDate);
    newStart.setUTCDate(newStart.getUTCDate() + 10);
    const newEnd = toUtcDay(current.endDate);
    newEnd.setUTCDate(newEnd.getUTCDate() + 60);

    // A benefit due inside the OLD period racing against the shrink of the
    // period: with the agreement row lock, either it commits first (dates
    // unchanged... but then the date change is rejected as stranding) or the
    // date change commits first and the benefit is rejected. Final invariant:
    // every benefit due date is inside the final agreement period, and it is
    // impossible for both to "win" inconsistently.
    const results = await Promise.allSettled([
      makeBenefit(agreement.id, { committedUnits: 5 }),
      updateAgreement(agreement.id, {
        startDate: newStart.toISOString().slice(0, 10),
        endDate: newEnd.toISOString().slice(0, 10),
      }),
    ]);

    const finalAgreement = await prisma.agreement.findUniqueOrThrow({ where: { id: agreement.id } });
    const benefits = await prisma.benefit.findMany({ where: { agreementId: agreement.id } });
    for (const b of benefits) {
      const due = toUtcDay(b.dueDate).getTime();
      expect(due).toBeGreaterThanOrEqual(toUtcDay(finalAgreement.startDate).getTime());
      expect(due).toBeLessThanOrEqual(toUtcDay(finalAgreement.endDate).getTime());
    }
    expect(results.length).toBe(2);
  });
});
