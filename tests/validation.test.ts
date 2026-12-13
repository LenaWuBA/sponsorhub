/**
 * Test area B: input validation (Zod schemas + service-level rejects).
 */

import { describe, expect, it } from "vitest";
import {
  agreementCreateSchema,
  benefitCreateSchema,
  fulfillmentCreateSchema,
  sponsorCreateSchema,
} from "@/lib/validation";
import { createAgreement } from "@/lib/services/agreements";
import { makeAgreement, makeSponsor } from "./fixtures";

const validSponsor = {
  name: "Validation Sponsor",
  industry: "Consulting",
  website: "https://valid.example.com",
  contactEmail: "person@valid.example.com",
};

describe("Sponsor validation", () => {
  it("rejects missing required fields", () => {
    expect(sponsorCreateSchema.safeParse({ name: "No Industry" }).success).toBe(false);
    expect(sponsorCreateSchema.safeParse({ industry: "No Name" }).success).toBe(false);
  });

  it("rejects invalid email and website values", () => {
    expect(
      sponsorCreateSchema.safeParse({ ...validSponsor, contactEmail: "not-an-email" }).success
    ).toBe(false);
    expect(
      sponsorCreateSchema.safeParse({ ...validSponsor, website: "not-a-url" }).success
    ).toBe(false);
    expect(
      sponsorCreateSchema.safeParse({ ...validSponsor, website: "ftp://wrong-protocol.example.com" })
        .success
    ).toBe(false);
  });

  it("accepts optional fields and trims input", () => {
    const parsed = sponsorCreateSchema.parse({
      ...validSponsor,
      name: "  Trimmed Name  ",
      contactName: "",
      contactEmail: null,
    });
    expect(parsed.name).toBe("Trimmed Name");
    expect(parsed.contactName).toBeUndefined();
    expect(parsed.contactEmail).toBeUndefined();
  });

  it("rejects excessive field lengths", () => {
    expect(
      sponsorCreateSchema.safeParse({ ...validSponsor, name: "x".repeat(121) }).success
    ).toBe(false);
  });
});

describe("Agreement validation", () => {
  it("rejects invalid enum values", () => {
    const base = {
      sponsorId: "any",
      title: "T",
      amount: "1000.00",
      startDate: "2026-01-01",
      endDate: "2026-12-31",
    };
    expect(
      agreementCreateSchema.safeParse({ ...base, level: "DIAMOND" }).success
    ).toBe(false);
    expect(
      agreementCreateSchema.safeParse({ ...base, level: "GOLD", status: "PAUSED" }).success
    ).toBe(false);
  });

  it("rejects negative amounts and unsupported monetary precision", () => {
    const base = {
      sponsorId: "any",
      title: "T",
      level: "GOLD",
      startDate: "2026-01-01",
      endDate: "2026-12-31",
    };
    expect(agreementCreateSchema.safeParse({ ...base, amount: "-5.00" }).success).toBe(false);
    expect(agreementCreateSchema.safeParse({ ...base, amount: "100.999" }).success).toBe(false);
    expect(agreementCreateSchema.safeParse({ ...base, amount: 1e11 }).success).toBe(false);
    expect(agreementCreateSchema.safeParse({ ...base, amount: "1000.25" }).success).toBe(true);
  });

  it("rejects invalid date ordering and impossible dates", () => {
    const base = { sponsorId: "any", title: "T", level: "GOLD", amount: "1000.00" };
    expect(
      agreementCreateSchema.safeParse({ ...base, startDate: "2026-12-31", endDate: "2026-01-01" })
        .success
    ).toBe(false);
    expect(
      agreementCreateSchema.safeParse({ ...base, startDate: "2026-02-30", endDate: "2026-03-01" })
        .success
    ).toBe(false);
  });

  it("rejects unknown sponsor relationship at service level (400)", async () => {
    await expect(
      createAgreement({
        sponsorId: "no-such-sponsor",
        title: "Orphan Agreement",
        level: "GOLD",
        amount: "5000.00",
        startDate: "2026-01-01",
        endDate: "2026-12-31",
        status: "DRAFT",
        notes: undefined,
      })
    ).rejects.toMatchObject({ status: 400 });
  });
});

describe("Benefit validation", () => {
  const base = {
    name: "Annual Summit Passes",
    category: "EVENT_ACCESS",
    unitType: "TICKET",
    dueDate: "2026-06-30",
  };

  it("rejects zero, negative, and fractional quantities", () => {
    expect(benefitCreateSchema.safeParse({ ...base, committedUnits: 0 }).success).toBe(false);
    expect(benefitCreateSchema.safeParse({ ...base, committedUnits: -3 }).success).toBe(false);
    expect(benefitCreateSchema.safeParse({ ...base, committedUnits: 2.5 }).success).toBe(false);
    expect(benefitCreateSchema.safeParse({ ...base, committedUnits: 20 }).success).toBe(true);
  });

  it("rejects invalid enum values", () => {
    expect(
      benefitCreateSchema.safeParse({ ...base, committedUnits: 1, category: "SWAG" }).success
    ).toBe(false);
    expect(
      benefitCreateSchema.safeParse({ ...base, committedUnits: 1, unitType: "BALLOON" }).success
    ).toBe(false);
  });
});

describe("Fulfillment validation", () => {
  const base = { benefitId: "benefit-x", deliveredUnits: 5, deliveryDate: "2026-05-01" };

  it("rejects invalid quantities", () => {
    expect(fulfillmentCreateSchema.safeParse({ ...base, deliveredUnits: 0 }).success).toBe(false);
    expect(fulfillmentCreateSchema.safeParse({ ...base, deliveredUnits: -1 }).success).toBe(false);
    expect(fulfillmentCreateSchema.safeParse({ ...base, deliveredUnits: 1.5 }).success).toBe(false);
  });

  it("rejects future delivery dates and invalid dates", () => {
    expect(
      fulfillmentCreateSchema.safeParse({ ...base, deliveryDate: "2099-01-01" }).success
    ).toBe(false);
    expect(
      fulfillmentCreateSchema.safeParse({ ...base, deliveryDate: "2026-13-40" }).success
    ).toBe(false);
  });

  it("rejects excessive notes length", () => {
    expect(
      fulfillmentCreateSchema.safeParse({ ...base, notes: "x".repeat(501) }).success
    ).toBe(false);
  });
});

describe("Malformed request handling", () => {
  it("treats non-object bodies as invalid", () => {
    expect(sponsorCreateSchema.safeParse("just a string").success).toBe(false);
    expect(sponsorCreateSchema.safeParse(42).success).toBe(false);
  });

  it("provides merged agreement creation through the service for an existing sponsor", async () => {
    const sponsor = await makeSponsor();
    const agreement = await makeAgreement(sponsor.id, { status: "ACTIVE" });
    expect(agreement.status).toBe("ACTIVE");
  });
});
