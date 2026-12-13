/**
 * Shared derived-metric calculations for SponsorHub.
 *
 * Pure functions only: no Prisma, no HTTP, no React. Used by the service
 * layer (server), the dashboard service, and unit tests.
 *
 * Calendar-date policy (per approved design):
 *  - All date-only fields (agreement start/end, benefit due date, delivery
 *    date) are stored as PostgreSQL DATE columns and handled as UTC-midnight
 *    dates in application code to prevent timezone-related date shifts.
 *  - "Today" is always computed as the current UTC calendar date.
 */

export const FULFILLMENT_STATUSES = [
  "NOT_STARTED",
  "IN_PROGRESS",
  "COMPLETED",
] as const;

export type FulfillmentStatus = (typeof FULFILLMENT_STATUSES)[number];

/** Number of days an ACTIVE agreement must be from its end date to count as "expiring soon". */
export const EXPIRING_SOON_WINDOW_DAYS = 60;

/** Decimal places kept when reporting a fulfillment rate (e.g. 0.7341). */
export const FULFILLMENT_RATE_PRECISION = 4;

/** Normalize any date-like value to UTC midnight of that calendar day. */
export function toUtcDay(value: Date | string): Date {
  const d = typeof value === "string" ? new Date(`${value}T00:00:00.000Z`) : new Date(value);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

/** Current UTC calendar date (midnight). */
export function todayUtc(): Date {
  return toUtcDay(new Date());
}

/** Serialize a date-like value as a "YYYY-MM-DD" string (stable across timezones). */
export function toDateString(value: Date | string): string {
  return toUtcDay(value).toISOString().slice(0, 10);
}

export interface UnitRecord {
  deliveredUnits: number;
}

/** Delivered Units = sum of related fulfillment quantities. */
export function calcDeliveredUnits(records: UnitRecord[]): number {
  return records.reduce((total, r) => total + r.deliveredUnits, 0);
}

/** Remaining Units = committed - delivered (never negative when inputs are consistent). */
export function calcRemainingUnits(committedUnits: number, deliveredUnits: number): number {
  return committedUnits - deliveredUnits;
}

/**
 * Fulfillment Rate = delivered / committed.
 * Returns null when there is nothing committed (N/A); never NaN or Infinity.
 */
export function calcFulfillmentRate(
  deliveredUnits: number,
  committedUnits: number
): number | null {
  if (!Number.isFinite(committedUnits) || committedUnits <= 0) return null;
  const rate = deliveredUnits / committedUnits;
  const factor = 10 ** FULFILLMENT_RATE_PRECISION;
  return Math.round(rate * factor) / factor;
}

/** Fulfillment status derived from delivered vs committed quantities. */
export function getFulfillmentStatus(
  deliveredUnits: number,
  committedUnits: number
): FulfillmentStatus {
  if (deliveredUnits <= 0) return "NOT_STARTED";
  if (deliveredUnits < committedUnits) return "IN_PROGRESS";
  return "COMPLETED";
}

export interface BenefitDueInput {
  dueDate: Date | string;
  committedUnits: number;
  deliveredUnits: number;
}

/**
 * Overdue is an independent time-based risk flag, NOT a fulfillment status:
 * a benefit is overdue when its due date has passed and it is not fully delivered.
 */
export function isBenefitOverdue(benefit: BenefitDueInput, today: Date = todayUtc()): boolean {
  const due = toUtcDay(benefit.dueDate);
  return due < today && benefit.deliveredUnits < benefit.committedUnits;
}

export interface AgreementPeriodInput {
  status: string;
  startDate: Date | string;
  endDate: Date | string;
}

/** An agreement is currently effective when it is ACTIVE and today lies within its period. */
export function isAgreementEffective(agreement: AgreementPeriodInput, today: Date = todayUtc()): boolean {
  if (agreement.status !== "ACTIVE") return false;
  return toUtcDay(agreement.startDate) <= today && today <= toUtcDay(agreement.endDate);
}

export interface AgreementEndInput {
  status: string;
  endDate: Date | string;
}

/** Expiring soon: ACTIVE agreement ending within the approved 60-day window (including today). */
export function isAgreementExpiringSoon(
  agreement: AgreementEndInput,
  today: Date = todayUtc(),
  windowDays: number = EXPIRING_SOON_WINDOW_DAYS
): boolean {
  if (agreement.status !== "ACTIVE") return false;
  const end = toUtcDay(agreement.endDate);
  const horizon = new Date(today.getTime() + windowDays * 86_400_000);
  return today <= end && end <= horizon;
}

/** Whole days from `from` to `to` (positive when `to` is later). */
export function daysBetween(from: Date | string, to: Date | string): number {
  return Math.round((toUtcDay(to).getTime() - toUtcDay(from).getTime()) / 86_400_000);
}
