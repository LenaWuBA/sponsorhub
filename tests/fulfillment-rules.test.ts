/**
 * Test area C: fulfillment business rules, using a benefit committed to
 * 20 units and stepped deliveries, edits, rejections, and deletion.
 */

import { describe, expect, it } from "vitest";
import { getBenefitDetail } from "@/lib/services/benefits";
import {
  createFulfillment,
  deleteFulfillment,
  updateFulfillment,
} from "@/lib/services/fulfillments";
import { makeAgreement, makeBenefit, makeSponsor } from "./fixtures";

describe("Fulfillment lifecycle on a 20-unit commitment", () => {
  it("tracks 50% -> 75% -> 90%, rejects over-delivery and invalid commitment reduction, then returns to 50%", async () => {
    const sponsor = await makeSponsor();
    const agreement = await makeAgreement(sponsor.id, { status: "ACTIVE" });
    const benefit = await makeBenefit(agreement.id, { committedUnits: 20 });

    // Step 1: deliver 10 units -> 50%.
    const first = await createFulfillment({
      benefitId: benefit.id,
      deliveredUnits: 10,
      deliveryDate: "2026-03-01",
      notes: undefined,
    });
    expect(first.deliveredUnits).toBe(10);

    let detail = await getBenefitDetail(benefit.id);
    expect(detail.deliveredUnits).toBe(10);
    expect(detail.remainingUnits).toBe(10);
    expect(detail.fulfillmentRate).toBe(0.5);
    expect(detail.fulfillmentStatus).toBe("IN_PROGRESS");

    // Step 2: deliver 5 more -> 75%.
    const second = await createFulfillment({
      benefitId: benefit.id,
      deliveredUnits: 5,
      deliveryDate: "2026-04-01",
      notes: undefined,
    });
    expect(second.deliveredUnits).toBe(5);

    detail = await getBenefitDetail(benefit.id);
    expect(detail.deliveredUnits).toBe(15);
    expect(detail.fulfillmentRate).toBe(0.75);

    // Step 3: edit the second delivery from 5 to 8 units -> 90%.
    await updateFulfillment(second.id, { deliveredUnits: 8 });
    detail = await getBenefitDetail(benefit.id);
    expect(detail.deliveredUnits).toBe(18);
    expect(detail.fulfillmentRate).toBe(0.9);

    // Step 4: another delivery of 5 would total 23 > 20 -> rejected, totals unchanged.
    await expect(
      createFulfillment({
        benefitId: benefit.id,
        deliveredUnits: 5,
        deliveryDate: "2026-05-01",
        notes: undefined,
      })
    ).rejects.toMatchObject({ status: 409 });

    detail = await getBenefitDetail(benefit.id);
    expect(detail.deliveredUnits).toBe(18);
    expect(detail.fulfillments).toHaveLength(2);

    // Step 5: reducing the commitment below already-delivered 18 -> rejected.
    await expect(updateBenefitCommitted(benefit.id, 17)).rejects.toMatchObject({
      status: 409,
    });
    detail = await getBenefitDetail(benefit.id);
    expect(detail.committedUnits).toBe(20);

    // Commitment reduction to exactly the delivered total is allowed (18).
    await updateBenefitCommitted(benefit.id, 18);
    detail = await getBenefitDetail(benefit.id);
    expect(detail.committedUnits).toBe(18);
    expect(detail.fulfillmentStatus).toBe("COMPLETED");

    // Step 6: delete the second delivery -> back to 10 delivered (50% of the restored 20).
    await updateBenefitCommitted(benefit.id, 20); // restore commitment first
    await deleteFulfillment(second.id);
    detail = await getBenefitDetail(benefit.id);
    expect(detail.deliveredUnits).toBe(10);
    expect(detail.fulfillmentRate).toBe(0.5);
    expect(detail.fulfillmentStatus).toBe("IN_PROGRESS");
  });

  it("rejects new deliveries for draft and cancelled agreements (409)", async () => {
    const sponsor = await makeSponsor();

    const draftAgreement = await makeAgreement(sponsor.id, { status: "DRAFT" });
    const draftBenefit = await makeBenefit(draftAgreement.id, { dueDate: "2026-06-30" });
    await expect(
      createFulfillment({
        benefitId: draftBenefit.id,
        deliveredUnits: 1,
        deliveryDate: "2026-05-01",
        notes: undefined,
      })
    ).rejects.toMatchObject({ status: 409 });

    const cancelledAgreement = await makeAgreement(sponsor.id, { status: "CANCELLED" });
    const cancelledBenefit = await makeBenefit(cancelledAgreement.id, { dueDate: "2026-06-30" });
    await expect(
      createFulfillment({
        benefitId: cancelledBenefit.id,
        deliveredUnits: 1,
        deliveryDate: "2026-05-01",
        notes: undefined,
      })
    ).rejects.toMatchObject({ status: 409 });
  });

  it("allows corrections (edit/delete) to deliveries on completed agreements", async () => {
    const sponsor = await makeSponsor();
    const agreement = await makeAgreement(sponsor.id, { status: "COMPLETED" });
    const benefit = await makeBenefit(agreement.id, { committedUnits: 10 });

    const record = await createFulfillment({
      benefitId: benefit.id,
      deliveredUnits: 10,
      deliveryDate: "2026-05-01",
      notes: undefined,
    });
    expect((await getBenefitDetail(benefit.id)).fulfillmentStatus).toBe("COMPLETED");

    // Legitimate historical correction: 10 -> 9.
    await updateFulfillment(record.id, { deliveredUnits: 9 });
    const detail = await getBenefitDetail(benefit.id);
    expect(detail.deliveredUnits).toBe(9);
    expect(detail.fulfillmentStatus).toBe("IN_PROGRESS");
  });
});

/** Helper wrapping the benefits service to keep the test readable. */
async function updateBenefitCommitted(benefitId: string, committedUnits: number) {
  const { updateBenefit } = await import("@/lib/services/benefits");
  return updateBenefit(benefitId, { committedUnits });
}
