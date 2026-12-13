/**
 * Benefit service: CRUD for committed benefits inside agreements.
 *
 * Business rules (per approved design):
 *  - Committed units can never be reduced below the total already delivered
 *    (enforced transactionally with a benefit row lock).
 *  - A benefit with existing fulfillment records cannot be deleted.
 *  - The parent agreement relationship is immutable after creation.
 *  - Documented date rule: a benefit's due date must fall within the parent
 *    agreement's [startDate, endDate] period when created or edited.
 */

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { ApiError } from "@/lib/api";
import type { BenefitCreateInput, BenefitUpdateInput } from "@/lib/validation";
import {
  BenefitProgress,
  DeliveryRecordSummary,
  buildBenefitProgress,
  serializeDeliveryRecordSummary,
  sumDeliveredByBenefit,
} from "@/lib/services/shared";
import { toUtcDay } from "@/lib/metrics";

function toDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

/** Fetch a benefit with its agreement; throws 404 when either is missing. */
async function requireBenefit(id: string) {
  const benefit = await prisma.benefit.findUnique({
    where: { id },
    include: { agreement: { select: { id: true, title: true } } },
  });
  if (!benefit) throw ApiError.notFound("Benefit not found");
  return benefit;
}

function requireAgreementPeriod(benefit: { dueDate: string }, agreement: { startDate: Date; endDate: Date }) {
  const due = toUtcDay(benefit.dueDate);
  const start = toUtcDay(agreement.startDate);
  const end = toUtcDay(agreement.endDate);
  if (due < start || due > end) {
    throw ApiError.badRequest("Due date must fall within the agreement period (startDate to endDate)", {
      dueDate: "Due date must fall within the agreement period",
    });
  }
}

export async function listBenefits(agreementId: string): Promise<BenefitProgress[]> {
  const agreement = await prisma.agreement.findUnique({ where: { id: agreementId } });
  if (!agreement) throw ApiError.notFound("Agreement not found");

  const [benefits, fulfillments] = await Promise.all([
    prisma.benefit.findMany({ where: { agreementId }, orderBy: { dueDate: "asc" } }),
    prisma.fulfillment.findMany({
      where: { benefit: { agreementId } },
      select: { benefitId: true, deliveredUnits: true },
    }),
  ]);

  const deliveredSums = sumDeliveredByBenefit(fulfillments);
  return benefits.map((b) => buildBenefitProgress(b, deliveredSums.get(b.id) ?? 0));
}

/** Batch variant for multiple agreements (two queries total, no N+1). */
export async function listBenefitsByAgreementIds(
  agreementIds: string[]
): Promise<BenefitProgress[]> {
  if (agreementIds.length === 0) return [];
  const [benefits, fulfillments] = await Promise.all([
    prisma.benefit.findMany({
      where: { agreementId: { in: agreementIds } },
      orderBy: { dueDate: "asc" },
    }),
    prisma.fulfillment.findMany({
      where: { benefit: { agreementId: { in: agreementIds } } },
      select: { benefitId: true, deliveredUnits: true },
    }),
  ]);
  const deliveredSums = sumDeliveredByBenefit(fulfillments);
  return benefits.map((b) => buildBenefitProgress(b, deliveredSums.get(b.id) ?? 0));
}

export interface BenefitDetail extends BenefitProgress {
  agreement: { id: string; title: string };
  fulfillments: DeliveryRecordSummary[];
}

export async function getBenefitDetail(id: string): Promise<BenefitDetail> {
  const benefit = await requireBenefit(id);

  const [fulfillments, deliveredRow] = await Promise.all([
    prisma.fulfillment.findMany({
      where: { benefitId: id },
      orderBy: [{ deliveryDate: "desc" }, { createdAt: "desc" }],
      include: {
        benefit: {
          select: {
            id: true,
            name: true,
            agreement: {
              select: { id: true, title: true, sponsorId: true, sponsor: { select: { id: true, name: true } } },
            },
          },
        },
      },
    }),
    prisma.fulfillment.aggregate({
      where: { benefitId: id },
      _sum: { deliveredUnits: true },
    }),
  ]);

  return {
    ...buildBenefitProgress(benefit, deliveredRow._sum.deliveredUnits ?? 0),
    agreement: { id: benefit.agreement.id, title: benefit.agreement.title },
    fulfillments: fulfillments.map(serializeDeliveryRecordSummary),
  };
}

export async function createBenefit(
  agreementId: string,
  input: BenefitCreateInput
): Promise<BenefitProgress> {
  // Transaction + agreement row lock: the due-date-vs-period validation and
  // the insert are serialized against concurrent agreement date changes, so
  // a benefit can never end up outside the (new) agreement period.
  const benefit = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "Agreement" WHERE "id" = ${agreementId} FOR UPDATE
    `;
    if (locked.length === 0) throw ApiError.notFound("Agreement not found for the provided agreementId");

    const agreement = await tx.agreement.findUniqueOrThrow({ where: { id: agreementId } });
    requireAgreementPeriod({ dueDate: input.dueDate }, agreement);

    return tx.benefit.create({
      data: {
        agreementId,
        name: input.name,
        category: input.category,
        unitType: input.unitType,
        committedUnits: input.committedUnits,
        dueDate: toDate(input.dueDate),
      },
    });
  });
  return buildBenefitProgress(benefit, 0);
}

export async function updateBenefit(id: string, input: BenefitUpdateInput): Promise<BenefitDetail> {
  // Transaction + consistent lock order (Agreement row, then Benefit row):
  //  - the benefit lock keeps commitment changes safe against concurrent
  //    fulfillment inserts and guarantees the new commitment covers delivered units;
  //  - the agreement lock serializes due-date validation against concurrent
  //    agreement date changes, so a due date can never silently end up
  //    outside the (new) agreement period.
  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.benefit.findUnique({ where: { id }, select: { id: true, agreementId: true } });
    if (!existing) throw ApiError.notFound("Benefit not found");

    await tx.$queryRaw`
      SELECT "id" FROM "Agreement" WHERE "id" = ${existing.agreementId} FOR UPDATE
    `;
    const locked = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "Benefit" WHERE "id" = ${id} FOR UPDATE
    `;
    if (locked.length === 0) throw ApiError.notFound("Benefit not found");

    const benefit = await tx.benefit.findUniqueOrThrow({
      where: { id },
      include: { agreement: { select: { id: true, startDate: true, endDate: true } } },
    });

    const delivered = await tx.fulfillment.aggregate({
      where: { benefitId: id },
      _sum: { deliveredUnits: true },
    });
    const deliveredUnits = delivered._sum.deliveredUnits ?? 0;

    const nextCommitted = input.committedUnits ?? benefit.committedUnits;
    if (nextCommitted < deliveredUnits) {
      throw ApiError.conflict(
        `Cannot reduce committed units to ${nextCommitted}: ${deliveredUnits} unit(s) have already been delivered for this benefit.`,
        { committedUnits: `Already delivered: ${deliveredUnits} unit(s)` }
      );
    }

    const nextDue = input.dueDate ?? null;
    if (nextDue) {
      requireAgreementPeriod({ dueDate: nextDue }, benefit.agreement);
    }

    const updated = await tx.benefit.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.unitType !== undefined ? { unitType: input.unitType } : {}),
        ...(input.committedUnits !== undefined ? { committedUnits: input.committedUnits } : {}),
        ...(input.dueDate !== undefined ? { dueDate: toDate(input.dueDate) } : {}),
      },
    });

    return updated;
  });

  return getBenefitDetail(result.id);
}

export async function deleteBenefit(id: string): Promise<{ id: string }> {
  const existing = await prisma.benefit.findUnique({
    where: { id },
    include: { _count: { select: { fulfillments: true } } },
  });
  if (!existing) throw ApiError.notFound("Benefit not found");

  if (existing._count.fulfillments > 0) {
    throw ApiError.conflict(
      `Cannot delete benefit "${existing.name}" because it has ${existing._count.fulfillments} fulfillment record(s). Delete the delivery records first.`
    );
  }

  await prisma.benefit.delete({ where: { id } });
  return { id };
}

/** Shared transaction type for services that need interactive transactions. */
export type TransactionClient = Prisma.TransactionClient;
