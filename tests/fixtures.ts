/**
 * Shared test fixtures: small helpers that create realistic records through
 * the service layer (which is itself part of the behavior under test).
 */

import { createSponsor } from "@/lib/services/sponsors";
import { createAgreement } from "@/lib/services/agreements";
import { createBenefit } from "@/lib/services/benefits";
import { createFulfillment } from "@/lib/services/fulfillments";

export function uniqueName(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function makeSponsor(overrides?: Partial<Parameters<typeof createSponsor>[0]>) {
  return createSponsor({
    name: uniqueName("Sponsor"),
    industry: "Artificial Intelligence",
    website: "https://www.sponsorhub-demo.example.com",
    contactName: "Test Contact",
    contactEmail: "contact@sponsorhub-demo.example.com",
    ...overrides,
  });
}

export async function makeAgreement(
  sponsorId: string,
  overrides?: Partial<Parameters<typeof createAgreement>[0]>
) {
  return createAgreement({
    sponsorId,
    title: uniqueName("Agreement"),
    level: "GOLD",
    amount: "25000.00",
    startDate: "2026-01-15",
    endDate: "2026-12-15",
    status: "ACTIVE",
    notes: undefined,
    ...overrides,
  });
}

export async function makeBenefit(
  agreementId: string,
  overrides?: Partial<Parameters<typeof createBenefit>[1]>
) {
  return createBenefit(agreementId, {
    name: "Annual Summit Passes",
    category: "EVENT_ACCESS",
    unitType: "TICKET",
    committedUnits: 20,
    dueDate: "2026-06-30",
    ...overrides,
  });
}

export async function makeFulfillment(
  benefitId: string,
  overrides?: Partial<Parameters<typeof createFulfillment>[0]>
) {
  return createFulfillment({
    benefitId,
    deliveredUnits: 5,
    deliveryDate: "2026-03-01",
    notes: undefined,
    ...overrides,
  });
}
