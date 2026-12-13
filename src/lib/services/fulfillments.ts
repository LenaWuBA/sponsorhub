/**
 * Fulfillment service: records of actual benefit deliveries.
 *
 * Concurrency strategy (per approved design): every mutation runs in an
 * interactive Prisma transaction that first locks the parent benefit row
 * with a parameterized `SELECT ... FOR UPDATE`, then aggregates existing
 * deliveries and validates the change. This serializes concurrent mutations
 * against the same benefit and makes over-delivery impossible even when
 * requests race.
 *
 * Business rules:
 *  - Total delivered can never exceed the committed quantity (409 on violation).
 *  - New delivery records are rejected for DRAFT or CANCELLED agreements.
 *    Records on COMPLETED agreements remain correctable by design (legitimate
 *    historical corrections are not blocked); editing or deleting an existing
 *    record is allowed regardless of current status so fixes never corrupt.
 *  - The parent benefit relationship is immutable on edit.
 *  - Delivery dates cannot be in the future (validated).
 */

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { ApiError } from "@/lib/api";
import type { FulfillmentCreateInput, FulfillmentUpdateInput } from "@/lib/validation";
import { DeliveryRecordSummary, serializeDeliveryRecordSummary } from "@/lib/services/shared";
import { toDateString } from "@/lib/metrics";

function toDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

/** Lock the benefit row for this benefitId inside a transaction; 404 when missing. */
async function lockBenefit(tx: Prisma.TransactionClient, benefitId: string) {
  const locked = await tx.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "Benefit" WHERE "id" = ${benefitId} FOR UPDATE
  `;
  if (locked.length === 0) throw ApiError.notFound("Benefit not found");

  const benefit = await tx.benefit.findUniqueOrThrow({
    where: { id: benefitId },
    include: { agreement: { select: { id: true, status: true, startDate: true, endDate: true } } },
  });
  return benefit;
}

async function sumDelivered(tx: Prisma.TransactionClient, benefitId: string): Promise<number> {
  const agg = await tx.fulfillment.aggregate({
    where: { benefitId },
    _sum: { deliveredUnits: true },
  });
  return agg._sum.deliveredUnits ?? 0;
}

export async function listFulfillments(filters: {
  sponsorId?: string;
  agreementId?: string;
  benefitId?: string;
}): Promise<DeliveryRecordSummary[]> {
  const where: Prisma.FulfillmentWhereInput = {};
  if (filters.benefitId) where.benefitId = filters.benefitId;
  if (filters.agreementId) where.benefit = { agreementId: filters.agreementId };
  if (filters.sponsorId) where.benefit = { agreement: { sponsorId: filters.sponsorId } };

  const records = await prisma.fulfillment.findMany({
    where,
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
  });
  return records.map(serializeDeliveryRecordSummary);
}

export async function getFulfillmentDetail(id: string): Promise<DeliveryRecordSummary> {
  const record = await prisma.fulfillment.findUnique({
    where: { id },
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
  });
  if (!record) throw ApiError.notFound("Fulfillment record not found");
  return serializeDeliveryRecordSummary(record);
}

export async function createFulfillment(input: FulfillmentCreateInput): Promise<DeliveryRecordSummary> {
  const created = await prisma.$transaction(async (tx) => {
    // 0. Resolve the benefit (plain read; ids are immutable).
    const existing = await tx.benefit.findUnique({
      where: { id: input.benefitId },
      select: { id: true, agreementId: true },
    });
    if (!existing) throw ApiError.notFound("Benefit not found");

    // 1. Lock the agreement row FIRST (consistent lock order: Agreement, then
    //    Benefit). This serializes the status check below against concurrent
    //    agreement status changes, so a delivery can never land on an
    //    agreement that is (or is becoming) DRAFT/CANCELLED.
    await tx.$queryRaw`
      SELECT "id" FROM "Agreement" WHERE "id" = ${existing.agreementId} FOR UPDATE
    `;

    // 2. Lock the benefit row (parameterized query) to serialize capacity
    //    accounting against concurrent fulfillment/commitment mutations.
    const benefit = await lockBenefit(tx, input.benefitId);

    // 3. Status rule (re-read under the agreement lock): no new deliveries
    //    for draft or cancelled agreements.
    if (benefit.agreement.status === "DRAFT" || benefit.agreement.status === "CANCELLED") {
      throw ApiError.conflict(
        `Cannot record deliveries for a ${benefit.agreement.status.toLowerCase()} agreement. Activate the agreement first.`
      );
    }
    // 4. Read current totals and validate the proposed delivery.
    const delivered = await sumDelivered(tx, benefit.id);
    const resulting = delivered + input.deliveredUnits;
    if (resulting > benefit.committedUnits) {
      throw ApiError.conflict(
        `Over-delivery rejected: committed ${benefit.committedUnits}, already delivered ${delivered}, requested ${input.deliveredUnits}. Remaining capacity: ${benefit.committedUnits - delivered}.`,
        { deliveredUnits: `Exceeds remaining capacity of ${benefit.committedUnits - delivered} unit(s)` }
      );
    }

    // 5. Insert only when valid.
    return tx.fulfillment.create({
      data: {
        benefitId: input.benefitId,
        deliveredUnits: input.deliveredUnits,
        deliveryDate: toDate(input.deliveryDate),
        notes: input.notes,
      },
    });
  });

  return getFulfillmentDetail(created.id);
}

export async function updateFulfillment(
  id: string,
  input: FulfillmentUpdateInput
): Promise<DeliveryRecordSummary> {
  await prisma.$transaction(async (tx) => {
    const existing = await tx.fulfillment.findUnique({ where: { id } });
    if (!existing) throw ApiError.notFound("Fulfillment record not found");

    // Lock the benefit row (same strategy as creation).
    const benefit = await lockBenefit(tx, existing.benefitId);

    // Recalculate the total excluding the record being edited.
    const others = await tx.fulfillment.aggregate({
      where: { benefitId: existing.benefitId, id: { not: id } },
      _sum: { deliveredUnits: true },
    });
    const deliveredByOthers = others._sum.deliveredUnits ?? 0;

    const nextUnits = input.deliveredUnits ?? existing.deliveredUnits;
    if (deliveredByOthers + nextUnits > benefit.committedUnits) {
      throw ApiError.conflict(
        `Over-delivery rejected: committed ${benefit.committedUnits}, delivered by other records ${deliveredByOthers}, requested ${nextUnits}. Maximum allowed for this record: ${benefit.committedUnits - deliveredByOthers}.`,
        { deliveredUnits: `Exceeds remaining capacity of ${benefit.committedUnits - deliveredByOthers} unit(s)` }
      );
    }

    await tx.fulfillment.update({
      where: { id },
      data: {
        ...(input.deliveredUnits !== undefined ? { deliveredUnits: input.deliveredUnits } : {}),
        ...(input.deliveryDate !== undefined ? { deliveryDate: toDate(input.deliveryDate) } : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
      },
    });
  });

  return getFulfillmentDetail(id);
}

export async function deleteFulfillment(id: string): Promise<{ id: string }> {
  await prisma.$transaction(async (tx) => {
    const existing = await tx.fulfillment.findUnique({ where: { id } });
    if (!existing) throw ApiError.notFound("Fulfillment record not found");

    // Consistent locking strategy: hold the benefit row lock while deleting so
    // concurrent mutations against the same benefit serialize cleanly.
    await lockBenefit(tx, existing.benefitId);
    await tx.fulfillment.delete({ where: { id } });
  });
  return { id };
}

export function serializeDeliveryDate(date: Date): string {
  return toDateString(date);
}
