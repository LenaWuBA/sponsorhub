/**
 * Dashboard service: server-side analytics computed from database records on
 * every request (never hardcoded, never stored redundantly).
 *
 * Approved metric definitions:
 *  - Filters: sponsorId and "Agreement Start Year" (year of agreement.startDate).
 *  - Confirmed agreements: status ACTIVE or COMPLETED (DRAFT and CANCELLED are
 *    excluded from confirmed commitments).
 *  - Active Agreements: status ACTIVE and startDate <= today <= endDate.
 *  - Active Sponsors: distinct sponsors with at least one currently effective
 *    (active + in-period) agreement.
 *  - Committed amounts/units and delivered units flow through confirmed
 *    agreements -> benefits -> fulfillments, always under the same filters.
 *  - Overall Fulfillment Rate = delivered units / committed units; null (N/A)
 *    when the denominator is zero. Never NaN or Infinity.
 *  - Overdue benefits and agreements expiring within 60 days exclude DRAFT
 *    and CANCELLED agreements.
 *  - Unit-based metrics aggregate different benefit unit types; they are
 *    quantity-based fulfillment measures, not financial value.
 */

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  BenefitStatusCounts,
  sumDeliveredByBenefit,
} from "@/lib/services/shared";
import {
  EXPIRING_SOON_WINDOW_DAYS,
  calcFulfillmentRate,
  daysBetween,
  getFulfillmentStatus,
  toUtcDay,
  todayUtc,
} from "@/lib/metrics";

export interface DashboardFilters {
  sponsorId?: string;
  year?: number;
}

export interface DashboardData {
  filters: DashboardFilters;
  kpis: {
    activeSponsors: number;
    activeAgreements: number;
    committedSponsorshipAmount: string;
    committedBenefitUnits: number;
    deliveredBenefitUnits: number;
    overallFulfillmentRate: number | null;
  };
  charts: {
    amountBySponsor: { sponsorId: string; sponsorName: string; amount: string }[];
    committedVsDeliveredByCategory: {
      category: string;
      committedUnits: number;
      deliveredUnits: number;
      remainingUnits: number;
    }[];
    fulfillmentStatus: { status: string; count: number }[];
    fulfillmentRateBySponsor: {
      sponsorId: string;
      sponsorName: string;
      committedUnits: number;
      deliveredUnits: number;
      fulfillmentRate: number | null;
    }[];
  };
  actionRequired: {
    overdueBenefits: {
      benefitId: string;
      benefitName: string;
      dueDate: string;
      daysOverdue: number;
      committedUnits: number;
      deliveredUnits: number;
      remainingUnits: number;
      agreementId: string;
      agreementTitle: string;
      sponsorId: string;
      sponsorName: string;
    }[];
    expiringAgreements: {
      agreementId: string;
      agreementTitle: string;
      endDate: string;
      daysRemaining: number;
      sponsorId: string;
      sponsorName: string;
    }[];
  };
  meta: {
    generatedAt: string;
    note: string;
  };
}

/** Confirmed agreements = ACTIVE or COMPLETED (DRAFT/CANCELLED excluded). */
function confirmedWhere(filters: DashboardFilters): Prisma.AgreementWhereInput {
  const where: Prisma.AgreementWhereInput = { status: { in: ["ACTIVE", "COMPLETED"] } };
  if (filters.sponsorId) where.sponsorId = filters.sponsorId;
  if (filters.year) {
    // Agreement Start Year filter: full value of a cross-year agreement is
    // counted in its start year only (per approved design).
    where.startDate = {
      gte: new Date(Date.UTC(filters.year, 0, 1)),
      lt: new Date(Date.UTC(filters.year + 1, 0, 1)),
    };
  }
  return where;
}

export async function getDashboard(filters: DashboardFilters): Promise<DashboardData> {
  const today = todayUtc();
  const confirmed = confirmedWhere(filters);

  /* ----------------------------------------------------------------------- */
  /* Single concurrent query batch: every query below is independent, so all  */
  /* run in one round trip. Derived values that previously required their own */
  /* queries are computed from these results:                                 */
  /*  - activeAgreements = sum of per-sponsor counts (same effectiveWhere)    */
  /*  - committed amount  = sum of per-sponsor amount groups (Decimal-exact)  */
  /*  - overdue benefits  = filtered subset of the fetched benefit rows       */
  /* ----------------------------------------------------------------------- */

  const effectiveWhere: Prisma.AgreementWhereInput = {
    ...confirmed,
    status: "ACTIVE",
    endDate: { gte: today },
    startDate: { lte: today, ...(filters.year ? { gte: new Date(Date.UTC(filters.year, 0, 1)), lt: new Date(Date.UTC(filters.year + 1, 0, 1)) } : {}) },
  };

  const [
    activeSponsorGroups,
    committedAgg,
    deliveredAgg,
    benefits,
    fulfillments,
    sponsorRows,
    amountGroups,
    expiring,
  ] = await Promise.all([
    prisma.agreement.groupBy({
      by: ["sponsorId"],
      where: effectiveWhere,
      _count: { _all: true },
    }),
    prisma.benefit.aggregate({
      where: { agreement: confirmed },
      _sum: { committedUnits: true },
    }),
    prisma.fulfillment.aggregate({
      where: { benefit: { agreement: confirmed } },
      _sum: { deliveredUnits: true },
    }),
    prisma.benefit.findMany({
      where: { agreement: confirmed },
      select: {
        id: true,
        name: true,
        category: true,
        committedUnits: true,
        dueDate: true,
        agreementId: true,
        agreement: {
          select: { id: true, title: true, sponsorId: true, sponsor: { select: { name: true } } },
        },
      },
    }),
    prisma.fulfillment.findMany({
      where: { benefit: { agreement: confirmed } },
      select: { benefitId: true, deliveredUnits: true },
    }),
    prisma.sponsor.findMany({
      select: { id: true, name: true },
      ...(filters.sponsorId ? { where: { id: filters.sponsorId } } : {}),
    }),
    prisma.agreement.groupBy({
      by: ["sponsorId"],
      where: confirmed,
      _sum: { amount: true },
    }),
    prisma.agreement.findMany({
      where: {
        ...confirmed,
        status: "ACTIVE",
        endDate: {
          gte: today,
          lte: new Date(today.getTime() + EXPIRING_SOON_WINDOW_DAYS * 86_400_000),
        },
      },
      select: {
        id: true,
        title: true,
        endDate: true,
        sponsorId: true,
        sponsor: { select: { name: true } },
      },
    }),
  ]);

  const activeAgreements = activeSponsorGroups.reduce((sum, g) => sum + g._count._all, 0);
  const committedUnits = committedAgg._sum.committedUnits ?? 0;
  const deliveredUnits = deliveredAgg._sum.deliveredUnits ?? 0;
  const committedAmount = amountGroups.reduce(
    (acc, g) => acc.add(g._sum.amount ?? new Prisma.Decimal(0)),
    new Prisma.Decimal(0)
  );

  const deliveredSums = sumDeliveredByBenefit(fulfillments);
  const sponsorNames = new Map(sponsorRows.map((s) => [s.id, s.name]));

  // Per-category aggregation (in-memory join over the filtered benefit set).
  const byCategory = new Map<string, { committed: number; delivered: number }>();
  // Per-sponsor aggregation for chart 4.
  const bySponsor = new Map<string, { committed: number; delivered: number }>();
  const statusCounts: BenefitStatusCounts = { NOT_STARTED: 0, IN_PROGRESS: 0, COMPLETED: 0 };

  for (const benefit of benefits) {
    const delivered = deliveredSums.get(benefit.id) ?? 0;
    const categoryRow = byCategory.get(benefit.category) ?? { committed: 0, delivered: 0 };
    categoryRow.committed += benefit.committedUnits;
    categoryRow.delivered += delivered;
    byCategory.set(benefit.category, categoryRow);

    const sponsorId = benefit.agreement.sponsorId;
    const sponsorRow = bySponsor.get(sponsorId) ?? { committed: 0, delivered: 0 };
    sponsorRow.committed += benefit.committedUnits;
    sponsorRow.delivered += delivered;
    bySponsor.set(sponsorId, sponsorRow);

    const progressStatus = getFulfillmentStatus(delivered, benefit.committedUnits);
    statusCounts[progressStatus] += 1;
  }

  /* -------------------------------- charts -------------------------------- */

  const amountBySponsor = amountGroups
    .map((g) => ({
      sponsorId: g.sponsorId,
      sponsorName: sponsorNames.get(g.sponsorId) ?? "Unknown sponsor",
      decimal: g._sum.amount ?? new Prisma.Decimal(0),
    }))
    .sort((a, b) => (a.decimal.lt(b.decimal) ? 1 : a.decimal.gt(b.decimal) ? -1 : 0))
    .map((g) => ({
      sponsorId: g.sponsorId,
      sponsorName: g.sponsorName,
      amount: g.decimal.toFixed(2),
    }));

  const committedVsDeliveredByCategory = [...byCategory.entries()]
    .map(([category, v]) => ({
      category,
      committedUnits: v.committed,
      deliveredUnits: v.delivered,
      remainingUnits: v.committed - v.delivered,
    }))
    .sort((a, b) => b.committedUnits - a.committedUnits);

  const fulfillmentStatus = Object.entries(statusCounts).map(([status, count]) => ({
    status,
    count,
  }));

  const fulfillmentRateBySponsor = [...bySponsor.entries()]
    .filter(([, v]) => v.committed > 0)
    .map(([sponsorId, v]) => ({
      sponsorId,
      sponsorName: sponsorNames.get(sponsorId) ?? "Unknown sponsor",
      committedUnits: v.committed,
      deliveredUnits: v.delivered,
      fulfillmentRate: calcFulfillmentRate(v.delivered, v.committed),
    }))
    .sort((a, b) => (b.fulfillmentRate ?? 0) - (a.fulfillmentRate ?? 0));

  /* ----------------------------- action required -------------------------- */

  // Overdue = subset of the already-fetched benefit rows: due before today
  // with delivered units below the commitment (same rule as before, no
  // dedicated query).
  const overdueBenefits = benefits
    .filter(
      (b) =>
        b.dueDate.getTime() < today.getTime() &&
        (deliveredSums.get(b.id) ?? 0) < b.committedUnits
    )
    .map((b) => {
      const delivered = deliveredSums.get(b.id) ?? 0;
      return {
        benefitId: b.id,
        benefitName: b.name,
        dueDate: toUtcDay(b.dueDate).toISOString().slice(0, 10),
        daysOverdue: Math.abs(daysBetween(today, b.dueDate)),
        committedUnits: b.committedUnits,
        deliveredUnits: delivered,
        remainingUnits: b.committedUnits - delivered,
        agreementId: b.agreement.id,
        agreementTitle: b.agreement.title,
        sponsorId: b.agreement.sponsorId,
        sponsorName: b.agreement.sponsor.name,
      };
    })
    .sort((a, b) => b.daysOverdue - a.daysOverdue);

  const expiringAgreements = expiring
    .map((a) => ({
      agreementId: a.id,
      agreementTitle: a.title,
      endDate: toUtcDay(a.endDate).toISOString().slice(0, 10),
      daysRemaining: daysBetween(today, a.endDate),
      sponsorId: a.sponsorId,
      sponsorName: a.sponsor.name,
    }))
    .sort((a, b) => a.daysRemaining - b.daysRemaining);

  return {
    filters: {
      ...(filters.sponsorId ? { sponsorId: filters.sponsorId } : {}),
      ...(filters.year ? { year: filters.year } : {}),
    },
    kpis: {
      activeSponsors: activeSponsorGroups.length,
      activeAgreements,
      committedSponsorshipAmount: committedAmount.toFixed(2),
      committedBenefitUnits: committedUnits,
      deliveredBenefitUnits: deliveredUnits,
      overallFulfillmentRate: calcFulfillmentRate(deliveredUnits, committedUnits),
    },
    charts: {
      amountBySponsor,
      committedVsDeliveredByCategory,
      fulfillmentStatus,
      fulfillmentRateBySponsor,
    },
    actionRequired: { overdueBenefits, expiringAgreements },
    meta: {
      generatedAt: new Date().toISOString(),
      note: "Unit-based metrics aggregate different benefit unit types and represent quantity-based fulfillment, not financial value. Fulfillment rate is null (N/A) when nothing is committed.",
    },
  };
}
