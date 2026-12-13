/**
 * Test area A: CRUD and relationships.
 * Runs against the isolated sponsorhub_test database only.
 */

import { describe, expect, it } from "vitest";
import {
  createSponsor,
  deleteSponsor,
  getSponsorDetail,
  listSponsors,
  updateSponsor,
} from "@/lib/services/sponsors";
import {
  deleteAgreement,
  getAgreementDetail,
  updateAgreement,
} from "@/lib/services/agreements";
import {
  deleteBenefit,
  getBenefitDetail,
  updateBenefit,
} from "@/lib/services/benefits";
import {
  deleteFulfillment,
  getFulfillmentDetail,
  updateFulfillment,
} from "@/lib/services/fulfillments";
import { ApiError } from "@/lib/api";
import { makeAgreement, makeBenefit, makeFulfillment, makeSponsor } from "./fixtures";

describe("Sponsor CRUD", () => {
  it("creates, reads, updates, and deletes a sponsor", async () => {
    const created = await makeSponsor({ name: "Cycle Sponsor", industry: "Consulting" });
    expect(created.name).toBe("Cycle Sponsor");
    expect(created.agreementCount).toBe(0);

    const detail = await getSponsorDetail(created.id);
    expect(detail.id).toBe(created.id);
    expect(detail.agreements).toHaveLength(0);

    const updated = await updateSponsor(created.id, {
      name: "Cycle Sponsor Renamed",
      contactEmail: "new@sponsorhub-demo.example.com",
    });
    expect(updated.name).toBe("Cycle Sponsor Renamed");

    await expect(deleteSponsor(created.id)).resolves.toEqual({ id: created.id });
    await expect(getSponsorDetail(created.id)).rejects.toMatchObject({ status: 404 });
  });

  it("lists sponsors with agreement counts", async () => {
    const sponsor = await makeSponsor({ name: "Listing Sponsor" });
    await makeAgreement(sponsor.id);
    const list = await listSponsors({});
    const found = list.find((s) => s.id === sponsor.id);
    expect(found?.agreementCount).toBe(1);
  });

  it("rejects duplicate sponsor names with 409", async () => {
    await makeSponsor({ name: "Duplicate Name Corp" });
    await expect(
      createSponsor({ name: "Duplicate Name Corp", industry: "Consulting" })
    ).rejects.toMatchObject({ status: 409 });
  });

  it("blocks deleting a sponsor that has agreements (409) and allows after cleanup", async () => {
    const sponsor = await makeSponsor();
    const agreement = await makeAgreement(sponsor.id);
    await expect(deleteSponsor(sponsor.id)).rejects.toMatchObject({ status: 409 });
    await deleteAgreement(agreement.id);
    await expect(deleteSponsor(sponsor.id)).resolves.toEqual({ id: sponsor.id });
  });
});

describe("Agreement CRUD", () => {
  it("creates, reads, updates, and deletes an agreement", async () => {
    const sponsor = await makeSponsor();
    const created = await makeAgreement(sponsor.id, { amount: "19999.99" });
    expect(created.amount).toBe("19999.99");

    const detail = await getAgreementDetail(created.id);
    expect(detail.sponsorName).toBe(sponsor.name);
    expect(detail.benefits).toHaveLength(0);

    const updated = await updateAgreement(created.id, { status: "COMPLETED" });
    expect(updated.status).toBe("COMPLETED");
    expect(updated.benefits).toHaveLength(0);

    await deleteAgreement(created.id);
    await expect(getAgreementDetail(created.id)).rejects.toMatchObject({ status: 404 });
  });

  it("rejects agreements with unknown sponsorId (400)", async () => {
    await expect(makeAgreement("sponsor-does-not-exist")).rejects.toMatchObject({
      status: 400,
    });
  });

  it("blocks deleting an agreement that has benefits (409)", async () => {
    const sponsor = await makeSponsor();
    const agreement = await makeAgreement(sponsor.id);
    const benefit = await makeBenefit(agreement.id);
    await expect(deleteAgreement(agreement.id)).rejects.toMatchObject({ status: 409 });
    await deleteBenefit(benefit.id);
    await expect(deleteAgreement(agreement.id)).resolves.toEqual({ id: agreement.id });
  });
});

describe("Benefit CRUD", () => {
  it("creates, reads, updates, and deletes a benefit", async () => {
    const sponsor = await makeSponsor();
    const agreement = await makeAgreement(sponsor.id);
    const created = await makeBenefit(agreement.id, { committedUnits: 12 });
    expect(created.committedUnits).toBe(12);
    expect(created.deliveredUnits).toBe(0);

    const detail = await getBenefitDetail(created.id);
    expect(detail.fulfillments).toHaveLength(0);

    const updated = await updateBenefit(created.id, { committedUnits: 15 });
    expect(updated.committedUnits).toBe(15);

    await deleteBenefit(created.id);
    await expect(getBenefitDetail(created.id)).rejects.toMatchObject({ status: 404 });
  });

  it("rejects benefits for unknown agreements (404) and due dates outside the agreement period (400)", async () => {
    await expect(makeBenefit("agreement-does-not-exist")).rejects.toMatchObject({
      status: 404,
    });

    const sponsor = await makeSponsor();
    const agreement = await makeAgreement(sponsor.id, {
      startDate: "2026-02-01",
      endDate: "2026-11-30",
    });
    await expect(
      makeBenefit(agreement.id, { dueDate: "2027-01-15" })
    ).rejects.toMatchObject({ status: 400 });
  });
});

describe("Fulfillment CRUD", () => {
  it("creates, reads, updates, and deletes delivery records", async () => {
    const sponsor = await makeSponsor();
    const agreement = await makeAgreement(sponsor.id);
    const benefit = await makeBenefit(agreement.id);

    const created = await makeFulfillment(benefit.id, { deliveredUnits: 4 });
    expect(created.deliveredUnits).toBe(4);
    expect(created.benefitName).toBe(benefit.name);
    expect(created.sponsorId).toBe(sponsor.id);

    const updated = await updateFulfillment(created.id, { deliveredUnits: 6 });
    expect(updated.deliveredUnits).toBe(6);

    await deleteFulfillment(created.id);
    await expect(getFulfillmentDetail(created.id)).rejects.toMatchObject({ status: 404 });
  });

  it("rejects deliveries with unknown benefitId (404)", async () => {
    await expect(makeFulfillment("benefit-does-not-exist")).rejects.toMatchObject({
      status: 404,
    });
  });

  it("blocks deleting a benefit that has fulfillment records (409)", async () => {
    const sponsor = await makeSponsor();
    const agreement = await makeAgreement(sponsor.id);
    const benefit = await makeBenefit(agreement.id);
    const fulfillment = await makeFulfillment(benefit.id);

    await expect(deleteBenefit(benefit.id)).rejects.toMatchObject({ status: 409 });

    await deleteFulfillment(fulfillment.id);
    await expect(deleteBenefit(benefit.id)).resolves.toEqual({ id: benefit.id });
  });
});

describe("API error semantics", () => {
  it("exposes ApiError status and message", () => {
    const err = ApiError.conflict("test conflict");
    expect(err.status).toBe(409);
    expect(err.message).toBe("test conflict");
  });
});
