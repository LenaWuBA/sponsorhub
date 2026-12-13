/**
 * Test area D: concurrency.
 * Verifies that the transactional row-lock strategy prevents over-delivery
 * when multiple mutations race against the same benefit, and that commitment
 * reductions cannot race past delivered totals.
 */

import { describe, expect, it } from "vitest";
import { getBenefitDetail, updateBenefit } from "@/lib/services/benefits";
import { createFulfillment, deleteFulfillment, updateFulfillment } from "@/lib/services/fulfillments";
import { makeAgreement, makeBenefit, makeSponsor } from "./fixtures";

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
