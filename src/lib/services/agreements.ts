/**
 * Agreement service: CRUD + relational queries for sponsorship agreements.
 *
 * Deletion behavior (per approved design): an agreement with related benefits
 * cannot be deleted; the database FK (ON DELETE RESTRICT) is the safety net.
 *
 * Status changes: changing an agreement's status never deletes or alters
 * related benefits or delivery records — historical business records are
 * preserved. Draft/cancelled agreements simply stop contributing to
 * confirmed metrics and cannot receive new delivery records.
 */

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { ApiError } from "@/lib/api";
import type { AgreementCreateInput, AgreementUpdateInput } from "@/lib/validation";
import {
  AgreementSummary,
  BenefitProgress,
  DeliveryRecordSummary,
  buildAgreementSummaries,
  buildBenefitProgress,
  serializeDeliveryRecordSummary,
  sumDeliveredByBenefit,
} from "@/lib/services/shared";

export interface AgreementListItem extends AgreementSummary {
  sponsorName: string;
}

export interface AgreementDetail extends AgreementListItem {
  benefits: BenefitProgress[];
  deliveries: DeliveryRecordSummary[];
}

function buildListWhere(filters: {
  sponsorId?: string;
  year?: number;
  status?: "DRAFT" | "ACTIVE" | "COMPLETED" | "CANCELLED";
  level?: "PLATINUM" | "GOLD" | "SILVER" | "BRONZE";
}): Prisma.AgreementWhereInput {
  const where: Prisma.AgreementWhereInput = {};
  if (filters.sponsorId) where.sponsorId = filters.sponsorId;
  if (filters.status) where.status = filters.status;
  if (filters.level) where.level = filters.level;
  if (filters.year) {
    // "Agreement Start Year" filter: matches the calendar year of startDate (UTC).
    where.startDate = {
      gte: new Date(Date.UTC(filters.year, 0, 1)),
      lt: new Date(Date.UTC(filters.year + 1, 0, 1)),
    };
  }
  return where;
}

export async function listAgreements(filters: {
  sponsorId?: string;
  year?: number;
  status?: "DRAFT" | "ACTIVE" | "COMPLETED" | "CANCELLED";
  level?: "PLATINUM" | "GOLD" | "SILVER" | "BRONZE";
}): Promise<AgreementListItem[]> {  const where = buildListWhere(filters);
  const [agreements, benefits, fulfillments, sponsors] = await Promise.all([
    prisma.agreement.findMany({ where, orderBy: { startDate: "desc" } }),
    prisma.benefit.findMany({ where: { agreement: where } }),
    prisma.fulfillment.findMany({
      where: { benefit: { agreement: where } },
      select: { benefitId: true, deliveredUnits: true },
    }),
    prisma.sponsor.findMany({
      where: filters.sponsorId ? { id: filters.sponsorId } : undefined,
      select: { id: true, name: true },
    }),
  ]);

  const sponsorNames = new Map(sponsors.map((s) => [s.id, s.name]));
  const summaries = buildAgreementSummaries(agreements, benefits, sumDeliveredByBenefit(fulfillments));

  return summaries.map((s) => ({
    ...s,
    sponsorName: sponsorNames.get(s.sponsorId) ?? "Unknown sponsor",
  }));
}

/** Distinct agreement start years, newest first. Lightweight (single column). */
export async function listAgreementStartYears(): Promise<number[]> {
  const rows = await prisma.agreement.findMany({
    select: { startDate: true },
  });
  return [...new Set(rows.map((a) => a.startDate.getUTCFullYear()))].sort((a, b) => b - a);
}

export async function getAgreementDetail(id: string): Promise<AgreementDetail> {
  const agreement = await prisma.agreement.findUnique({
    where: { id },
    include: { sponsor: { select: { id: true, name: true } } },
  });
  if (!agreement) throw ApiError.notFound("Agreement not found");

  const [benefits, fulfillments] = await Promise.all([
    prisma.benefit.findMany({ where: { agreementId: id }, orderBy: { dueDate: "asc" } }),
    prisma.fulfillment.findMany({
      where: { benefit: { agreementId: id } },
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
  ]);

  const deliveredSums = sumDeliveredByBenefit(
    fulfillments.map((f) => ({ benefitId: f.benefitId, deliveredUnits: f.deliveredUnits }))
  );

  const [summary] = buildAgreementSummaries([agreement], benefits, deliveredSums);

  return {
    ...summary,
    sponsorName: agreement.sponsor.name,
    benefits: benefits.map((b) => buildBenefitProgress(b, deliveredSums.get(b.id) ?? 0)),
    deliveries: fulfillments.map(serializeDeliveryRecordSummary),
  };
}

export async function createAgreement(input: AgreementCreateInput): Promise<AgreementListItem> {
  const sponsor = await prisma.sponsor.findUnique({ where: { id: input.sponsorId } });
  if (!sponsor) {
    throw ApiError.badRequest("Sponsor not found for the provided sponsorId", {
      sponsorId: "Sponsor not found",
    });
  }

  const agreement = await prisma.agreement.create({
    data: {
      sponsorId: input.sponsorId,
      title: input.title,
      level: input.level,
      amount: new Prisma.Decimal(input.amount),
      startDate: new Date(`${input.startDate}T00:00:00.000Z`),
      endDate: new Date(`${input.endDate}T00:00:00.000Z`),
      status: input.status,
      notes: input.notes,
    },
  });

  const [summary] = buildAgreementSummaries([agreement], [], new Map());
  return { ...summary, sponsorName: sponsor.name };
}

export async function updateAgreement(
  id: string,
  input: AgreementUpdateInput
): Promise<AgreementDetail> {
  // Transaction + agreement row lock (first lock in the documented global
  // order Agreement -> Benefit):
  //  - serializes status/date changes against fulfillment creation (a new
  //    delivery can never land on an agreement that is being cancelled), and
  //  - guarantees that a date change can never silently invalidate existing
  //    benefit due dates: if any benefit due date would fall outside the new
  //    period, the change is rejected with 409.
  const updated = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "Agreement" WHERE "id" = ${id} FOR UPDATE
    `;
    if (locked.length === 0) throw ApiError.notFound("Agreement not found");
    const existing = await tx.agreement.findUniqueOrThrow({ where: { id } });

    if (input.sponsorId && input.sponsorId !== existing.sponsorId) {
      const sponsor = await tx.sponsor.findUnique({ where: { id: input.sponsorId } });
      if (!sponsor) {
        throw ApiError.badRequest("Sponsor not found for the provided sponsorId", {
          sponsorId: "Sponsor not found",
        });
      }
    }

    // Date-change rule: the resulting period must still cover every existing
    // benefit due date (benefits keep their own due dates; they are never
    // silently rewritten by a parent date change).
    const nextStart = input.startDate ? new Date(`${input.startDate}T00:00:00.000Z`) : existing.startDate;
    const nextEnd = input.endDate ? new Date(`${input.endDate}T00:00:00.000Z`) : existing.endDate;
    if (input.startDate !== undefined || input.endDate !== undefined) {
      if (nextStart.getTime() > nextEnd.getTime()) {
        throw ApiError.badRequest("startDate must be on or before endDate", {
          endDate: "endDate must be on or after startDate",
        });
      }
      const outside = await tx.benefit.count({
        where: {
          agreementId: id,
          OR: [{ dueDate: { lt: nextStart } }, { dueDate: { gt: nextEnd } }],
        },
      });
      if (outside > 0) {
        throw ApiError.conflict(
          `Cannot change the agreement period: ${outside} committed benefit(s) have due date(s) outside the new startDate-endDate range. Update or remove those benefits first.`
        );
      }
    }

    return tx.agreement.update({
      where: { id },
      data: {
        ...(input.sponsorId !== undefined ? { sponsorId: input.sponsorId } : {}),
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.level !== undefined ? { level: input.level } : {}),
        ...(input.amount !== undefined ? { amount: new Prisma.Decimal(input.amount) } : {}),
        ...(input.startDate !== undefined
          ? { startDate: new Date(`${input.startDate}T00:00:00.000Z`) }
          : {}),
        ...(input.endDate !== undefined
          ? { endDate: new Date(`${input.endDate}T00:00:00.000Z`) }
          : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
      },
    });
  });

  return getAgreementDetail(updated.id);
}

export async function deleteAgreement(id: string): Promise<{ id: string }> {
  const existing = await prisma.agreement.findUnique({
    where: { id },
    include: { _count: { select: { benefits: true } } },
  });
  if (!existing) throw ApiError.notFound("Agreement not found");

  if (existing._count.benefits > 0) {
    throw ApiError.conflict(
      `Cannot delete agreement "${existing.title}" because it has ${existing._count.benefits} committed benefit(s). Delete the benefits first.`
    );
  }

  await prisma.agreement.delete({ where: { id } });
  return { id };
}
