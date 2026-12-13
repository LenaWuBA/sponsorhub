/**
 * Shared server-side helpers used by multiple services: benefit fulfillment
 * progress building, agreement summaries, and delivery-record serialization.
 * Keeps metric derivations consistent between the dashboard, sponsor
 * profiles, agreement details, and the fulfillment API.
 */

import { Benefit, Fulfillment, SponsorshipLevel } from "@prisma/client";
import {
  calcFulfillmentRate,
  calcRemainingUnits,
  getFulfillmentStatus,
  isAgreementExpiringSoon,
  isBenefitOverdue,
  toDateString,
  toUtcDay,
  todayUtc,
} from "@/lib/metrics";

export type BenefitStatusCounts = {
  NOT_STARTED: number;
  IN_PROGRESS: number;
  COMPLETED: number;
};

export interface BenefitProgress {
  id: string;
  agreementId: string;
  name: string;
  category: Benefit["category"];
  unitType: Benefit["unitType"];
  committedUnits: number;
  dueDate: string;
  createdAt: string;
  updatedAt: string;
  deliveredUnits: number;
  remainingUnits: number;
  fulfillmentRate: number | null;
  fulfillmentStatus: string;
  overdue: boolean;
}

export function buildBenefitProgress(
  benefit: Benefit,
  deliveredUnits: number,
  today: Date = todayUtc()
): BenefitProgress {
  return {
    id: benefit.id,
    agreementId: benefit.agreementId,
    name: benefit.name,
    category: benefit.category,
    unitType: benefit.unitType,
    committedUnits: benefit.committedUnits,
    dueDate: toDateString(benefit.dueDate),
    createdAt: benefit.createdAt.toISOString(),
    updatedAt: benefit.updatedAt.toISOString(),
    deliveredUnits,
    remainingUnits: calcRemainingUnits(benefit.committedUnits, deliveredUnits),
    fulfillmentRate: calcFulfillmentRate(deliveredUnits, benefit.committedUnits),
    fulfillmentStatus: getFulfillmentStatus(deliveredUnits, benefit.committedUnits),
    overdue: isBenefitOverdue(
      {
        dueDate: benefit.dueDate,
        committedUnits: benefit.committedUnits,
        deliveredUnits,
      },
      today
    ),
  };
}

/** Group fulfillment records by benefitId and sum their delivered units. */
export function sumDeliveredByBenefit(
  fulfillments: Pick<Fulfillment, "benefitId" | "deliveredUnits">[]
): Map<string, number> {
  const sums = new Map<string, number>();
  for (const f of fulfillments) {
    sums.set(f.benefitId, (sums.get(f.benefitId) ?? 0) + f.deliveredUnits);
  }
  return sums;
}

export interface AgreementSummary {
  id: string;
  sponsorId: string;
  title: string;
  level: SponsorshipLevel;
  amount: string;
  startDate: string;
  endDate: string;
  status: string;
  notes: string | null;
  benefitCount: number;
  committedUnits: number;
  deliveredUnits: number;
  remainingUnits: number;
  fulfillmentRate: number | null;
  benefitStatusCounts: BenefitStatusCounts;
  overdueBenefitCount: number;
  currentlyEffective: boolean;
  expiringSoon: boolean;
}

interface AgreementLike {
  id: string;
  sponsorId: string;
  title: string;
  level: SponsorshipLevel;
  amount: PrismaDecimalLike;
  startDate: Date;
  endDate: Date;
  status: string;
  notes: string | null;
}

// Minimal structural type so the helper accepts Prisma model instances
// without importing runtime Decimal types into signatures.
interface PrismaDecimalLike {
  toFixed(fractionDigits: number): string;
}

/**
 * Build per-agreement fulfillment summaries from flat query results
 * (agreements + benefits + per-benefit delivered sums) without N+1 queries.
 */
export function buildAgreementSummaries(
  agreements: AgreementLike[],
  benefits: Benefit[],
  deliveredSums: Map<string, number>,
  today: Date = todayUtc()
): AgreementSummary[] {
  const byAgreement = new Map<string, Benefit[]>();
  for (const b of benefits) {
    const list = byAgreement.get(b.agreementId) ?? [];
    list.push(b);
    byAgreement.set(b.agreementId, list);
  }

  return agreements.map((agreement) => {
    const agreementBenefits = byAgreement.get(agreement.id) ?? [];
    const statusCounts: BenefitStatusCounts = {
      NOT_STARTED: 0,
      IN_PROGRESS: 0,
      COMPLETED: 0,
    };
    let committedUnits = 0;
    let deliveredUnits = 0;
    let overdueCount = 0;

    for (const b of agreementBenefits) {
      const delivered = deliveredSums.get(b.id) ?? 0;
      committedUnits += b.committedUnits;
      deliveredUnits += delivered;
      statusCounts[getFulfillmentStatus(delivered, b.committedUnits)] += 1;
      if (
        isBenefitOverdue(
          { dueDate: b.dueDate, committedUnits: b.committedUnits, deliveredUnits: delivered },
          today
        )
      ) {
        overdueCount += 1;
      }
    }

    return {
      id: agreement.id,
      sponsorId: agreement.sponsorId,
      title: agreement.title,
      level: agreement.level,
      amount: agreement.amount.toFixed(2),
      startDate: toDateString(agreement.startDate),
      endDate: toDateString(agreement.endDate),
      status: agreement.status,
      notes: agreement.notes,
      benefitCount: agreementBenefits.length,
      committedUnits,
      deliveredUnits,
      remainingUnits: calcRemainingUnits(committedUnits, deliveredUnits),
      fulfillmentRate: calcFulfillmentRate(deliveredUnits, committedUnits),
      benefitStatusCounts: statusCounts,
      overdueBenefitCount: overdueCount,
      currentlyEffective:
        agreement.status === "ACTIVE" &&
        toUtcDay(agreement.startDate) <= today &&
        today <= toUtcDay(agreement.endDate),
      expiringSoon: isAgreementExpiringSoon(agreement, today),
    };
  });
}

export interface DeliveryRecordSummary {
  id: string;
  benefitId: string;
  benefitName: string;
  agreementId: string;
  agreementTitle: string;
  sponsorId: string;
  sponsorName: string | null;
  deliveredUnits: number;
  deliveryDate: string;
  notes: string | null;
  createdAt: string;
}

type DeliveryWithRelations = Fulfillment & {
  benefit: {
    id: string;
    name: string;
    agreement: {
      id: string;
      title: string;
      sponsorId: string;
      sponsor: { id: string; name: string } | null;
    };
  };
};

export function serializeDeliveryRecordSummary(delivery: DeliveryWithRelations): DeliveryRecordSummary {
  return {
    id: delivery.id,
    benefitId: delivery.benefitId,
    benefitName: delivery.benefit.name,
    agreementId: delivery.benefit.agreement.id,
    agreementTitle: delivery.benefit.agreement.title,
    sponsorId: delivery.benefit.agreement.sponsorId,
    sponsorName: delivery.benefit.agreement.sponsor?.name ?? null,
    deliveredUnits: delivery.deliveredUnits,
    deliveryDate: toDateString(delivery.deliveryDate),
    notes: delivery.notes,
    createdAt: delivery.createdAt.toISOString(),
  };
}
