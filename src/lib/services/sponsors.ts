/**
 * Sponsor service: business logic for sponsor CRUD and the consolidated
 * sponsor profile query. Route handlers stay thin; Server Components reuse
 * these functions directly. All DB access is server-only.
 */

import { Prisma, Sponsor } from "@prisma/client";
import { prisma } from "@/lib/db";
import { ApiError } from "@/lib/api";
import type { SponsorCreateInput, SponsorUpdateInput } from "@/lib/validation";
import {
  AgreementSummary,
  buildAgreementSummaries,
  sumDeliveredByBenefit,
  DeliveryRecordSummary,
  serializeDeliveryRecordSummary,
} from "@/lib/services/shared";
import { calcFulfillmentRate } from "@/lib/metrics";

export interface SponsorListItem {
  id: string;
  name: string;
  industry: string;
  website: string | null;
  contactName: string | null;
  contactEmail: string | null;
  createdAt: string;
  updatedAt: string;
  agreementCount: number;
}

export interface SponsorDetail extends Omit<SponsorListItem, "agreementCount"> {
  agreementCount: number;
  totals: {
    committedAmount: string;
    committedBenefitUnits: number;
    deliveredBenefitUnits: number;
    remainingBenefitUnits: number;
    fulfillmentRate: number | null;
  };
  benefitStatusCounts: { NOT_STARTED: number; IN_PROGRESS: number; COMPLETED: number };
  agreements: AgreementSummary[];
  recentDeliveries: DeliveryRecordSummary[];
}

export function serializeSponsor(sponsor: Sponsor, agreementCount = 0): SponsorListItem {
  return {
    id: sponsor.id,
    name: sponsor.name,
    industry: sponsor.industry,
    website: sponsor.website,
    contactName: sponsor.contactName,
    contactEmail: sponsor.contactEmail,
    createdAt: sponsor.createdAt.toISOString(),
    updatedAt: sponsor.updatedAt.toISOString(),
    agreementCount,
  };
}

export async function listSponsors(params: { q?: string }): Promise<SponsorListItem[]> {
  const { q } = params;
  const where: Prisma.SponsorWhereInput | undefined = q
    ? {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { industry: { contains: q, mode: "insensitive" } },
        ],
      }
    : undefined;

  const sponsors = await prisma.sponsor.findMany({
    where,
    orderBy: { name: "asc" },
    include: { _count: { select: { agreements: true } } },
  });

  return sponsors.map((s) => serializeSponsor(s, s._count.agreements));
}

export async function getSponsorDetail(id: string): Promise<SponsorDetail> {
  const sponsor = await prisma.sponsor.findUnique({ where: { id } });
  if (!sponsor) throw ApiError.notFound("Sponsor not found");

  // Four flat queries + in-memory join avoids N+1 query chains.
  const [agreements, benefits, fulfillments, deliveries] = await Promise.all([
    prisma.agreement.findMany({
      where: { sponsorId: id },
      orderBy: { startDate: "desc" },
    }),
    prisma.benefit.findMany({
      where: { agreement: { sponsorId: id } },
      orderBy: { dueDate: "asc" },
    }),
    prisma.fulfillment.findMany({
      where: { benefit: { agreement: { sponsorId: id } } },
      select: { benefitId: true, deliveredUnits: true },
    }),
    prisma.fulfillment.findMany({
      where: { benefit: { agreement: { sponsorId: id } } },
      orderBy: [{ deliveryDate: "desc" }, { createdAt: "desc" }],
      take: 10,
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

  const summaries = buildAgreementSummaries(
    agreements,
    benefits,
    sumDeliveredByBenefit(fulfillments)
  );
  const totalAmount = agreements
    .filter((a) => a.status !== "DRAFT" && a.status !== "CANCELLED")
    .reduce((sum, a) => sum.add(a.amount), new Prisma.Decimal(0));

  const delivered = summaries.reduce((n, s) => n + s.deliveredUnits, 0);
  const committedUnits = summaries.reduce((n, s) => n + s.committedUnits, 0);
  const statusCounts = { NOT_STARTED: 0, IN_PROGRESS: 0, COMPLETED: 0 };
  for (const s of summaries) {
    statusCounts.NOT_STARTED += s.benefitStatusCounts.NOT_STARTED;
    statusCounts.IN_PROGRESS += s.benefitStatusCounts.IN_PROGRESS;
    statusCounts.COMPLETED += s.benefitStatusCounts.COMPLETED;
  }

  return {
    ...serializeSponsor(sponsor, agreements.length),
    totals: {
      committedAmount: totalAmount.toFixed(2),
      committedBenefitUnits: committedUnits,
      deliveredBenefitUnits: delivered,
      remainingBenefitUnits: committedUnits - delivered,
      fulfillmentRate: calcFulfillmentRate(delivered, committedUnits),
    },
    benefitStatusCounts: statusCounts,
    agreements: summaries,
    recentDeliveries: deliveries.map(serializeDeliveryRecordSummary),
  };
}

export async function createSponsor(input: SponsorCreateInput): Promise<SponsorListItem> {
  try {
    const sponsor = await prisma.sponsor.create({
      data: {
        name: input.name,
        industry: input.industry,
        website: input.website,
        contactName: input.contactName,
        contactEmail: input.contactEmail,
      },
    });
    return serializeSponsor(sponsor, 0);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw ApiError.conflict(`A sponsor named "${input.name}" already exists`, {
        name: "A sponsor with this name already exists",
      });
    }
    throw error;
  }
}

export async function updateSponsor(
  id: string,
  input: SponsorUpdateInput
): Promise<SponsorListItem> {
  const existing = await prisma.sponsor.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound("Sponsor not found");

  const sponsor = await prisma.sponsor.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.industry !== undefined ? { industry: input.industry } : {}),
      ...(input.website !== undefined ? { website: input.website } : {}),
      ...(input.contactName !== undefined ? { contactName: input.contactName } : {}),
      ...(input.contactEmail !== undefined ? { contactEmail: input.contactEmail } : {}),
    },
    include: { _count: { select: { agreements: true } } },
  });
  return serializeSponsor(sponsor, sponsor._count.agreements);
}

/**
 * Restrictive deletion: a sponsor with related agreements cannot be deleted.
 * The application pre-check returns a meaningful 409; the database FK
 * constraint (ON DELETE RESTRICT) is the safety net against races.
 */
export async function deleteSponsor(id: string): Promise<{ id: string }> {
  const existing = await prisma.sponsor.findUnique({
    where: { id },
    include: { _count: { select: { agreements: true } } },
  });
  if (!existing) throw ApiError.notFound("Sponsor not found");

  if (existing._count.agreements > 0) {
    throw ApiError.conflict(
      `Cannot delete sponsor "${existing.name}" because it has ${existing._count.agreements} related agreement(s). Delete or reassign the agreements first.`
    );
  }

  await prisma.sponsor.delete({ where: { id } });
  return { id };
}
