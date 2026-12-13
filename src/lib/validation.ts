/**
 * Zod validation schemas for all SponsorHub API inputs.
 *
 * Validation strategy (per approved design):
 *  - The API/service layer is the single enforcement point; client-side
 *    checks are convenience only.
 *  - Cross-field rules that require database state (e.g. reducing committed
 *    units below delivered, relationship existence) are enforced in the
 *    service layer inside transactions.
 *  - Input is trimmed; optional empty strings are normalized to undefined.
 */

import { z } from "zod";
import {
  BenefitCategory,
  BenefitUnitType,
  AgreementStatus,
  SponsorshipLevel,
} from "@prisma/client";

/* ---------------------------------- helpers ------------------------------ */

const optionalText = (max: number) =>
  z.preprocess(
    (v) => (v === null || v === "" ? undefined : v),
    z.string().trim().max(max, `Must be at most ${max} characters`).optional()
  );

const requiredText = (field: string, max: number) =>
  z
    .string({ message: `${field} is required` })
    .trim()
    .min(1, `${field} is required`)
    .max(max, `${field} must be at most ${max} characters`);

/** Calendar date string "YYYY-MM-DD"; rejects impossible dates like 2026-02-30. */
const dateString = z
  .string({ message: "A date is required in YYYY-MM-DD format" })
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Dates must use YYYY-MM-DD format")
  .refine((v) => {
    const [y, m, d] = v.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return (
      dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
    );
  }, "Invalid calendar date");

/**
 * Monetary amount. Accepted as number or string; normalized to a decimal
 * string with at most 10 integer digits and at most 2 fraction digits
 * (matches DECIMAL(12,2)). Never floats in the database.
 */
const moneyString = z
  .union([z.number(), z.string()], { message: "Amount is required" })
  .transform((v) => String(v).trim())
  .refine((v) => /^\d{1,10}(\.\d{1,2})?$/.test(v), {
    message:
      "Amount must be non-negative with at most 2 decimal places and a maximum of 9,999,999,999.99",
  });

const httpUrl = z
  .string()
  .trim()
  .max(200, "Website must be at most 200 characters")
  .refine((v) => {
    try {
      const u = new URL(v);
      return u.protocol === "http:" || u.protocol === "https:";
    } catch {
      return false;
    }
  }, "Website must be a valid http(s) URL");

const emailText = z
  .string()
  .trim()
  .max(254, "Email must be at most 254 characters")
  .refine((v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Invalid email address");

/** Positive whole quantity (rejects zero, negatives, and fractions). */
const positiveInt = (field: string) =>
  z
    .number({ message: `${field} must be a positive whole number` })
    .int(`${field} must be a whole number`)
    .positive(`${field} must be greater than zero`);

/* ---------------------------------- sponsors ----------------------------- */

export const sponsorCreateSchema = z.object({
  name: requiredText("Sponsor name", 120),
  industry: requiredText("Industry", 80),
  website: z.preprocess(
    (v) => (v === null || v === "" ? undefined : v),
    httpUrl.optional()
  ),
  contactName: optionalText(120),
  contactEmail: z.preprocess(
    (v) => (v === null || v === "" ? undefined : v),
    emailText.optional()
  ),
});

export const sponsorUpdateSchema = sponsorCreateSchema.partial();

export type SponsorCreateInput = z.infer<typeof sponsorCreateSchema>;
export type SponsorUpdateInput = z.infer<typeof sponsorUpdateSchema>;

/* --------------------------------- agreements ---------------------------- */

const agreementStatusSchema = z.enum(AgreementStatus, {
  message: "Status must be one of DRAFT, ACTIVE, COMPLETED, CANCELLED",
});
const sponsorshipLevelSchema = z.enum(SponsorshipLevel, {
  message: "Level must be one of PLATINUM, GOLD, SILVER, BRONZE",
});

export const agreementCreateSchema = z
  .object({
    sponsorId: requiredText("Sponsor", 40),
    title: requiredText("Agreement title", 150),
    level: sponsorshipLevelSchema,
    amount: moneyString,
    startDate: dateString,
    endDate: dateString,
    status: agreementStatusSchema.default("DRAFT"),
    notes: optionalText(500),
  })
  .refine((v) => v.startDate <= v.endDate, {
    message: "Start date must not be later than end date",
    path: ["endDate"],
  });

export const agreementUpdateSchema = z
  .object({
    sponsorId: requiredText("Sponsor", 40).optional(),
    title: requiredText("Agreement title", 150).optional(),
    level: sponsorshipLevelSchema.optional(),
    amount: moneyString.optional(),
    startDate: dateString.optional(),
    endDate: dateString.optional(),
    status: agreementStatusSchema.optional(),
    notes: optionalText(500),
  })
  .refine(
    (v) => !v.startDate || !v.endDate || v.startDate <= v.endDate,
    { message: "Start date must not be later than end date", path: ["endDate"] }
  );

/* ---------------------------------- benefits ----------------------------- */

const benefitCategorySchema = z.enum(BenefitCategory, {
  message: "Invalid benefit category",
});
const benefitUnitTypeSchema = z.enum(BenefitUnitType, {
  message: "Invalid benefit unit type",
});

export const benefitCreateSchema = z.object({
  name: requiredText("Benefit name", 150),
  category: benefitCategorySchema,
  unitType: benefitUnitTypeSchema,
  committedUnits: positiveInt("Committed units"),
  dueDate: dateString,
});

// Note: agreementId is deliberately absent — the parent agreement relationship
// is immutable after creation (set on create via the URL, never via PATCH).
export const benefitUpdateSchema = benefitCreateSchema.partial();

/* -------------------------------- fulfillments --------------------------- */

/** Delivery date must be a real calendar date and cannot be in the future. */
const deliveryDateString = dateString.refine((v) => {
  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  return v <= todayStr;
}, "Delivery date cannot be in the future");

export const fulfillmentCreateSchema = z.object({
  benefitId: requiredText("Benefit", 40),
  deliveredUnits: positiveInt("Delivered units"),
  deliveryDate: deliveryDateString,
  notes: optionalText(500),
});

// Note: benefitId is deliberately absent — the parent benefit relationship is
// immutable when editing a delivery record (per approved design).
export const fulfillmentUpdateSchema = z.object({
  deliveredUnits: positiveInt("Delivered units").optional(),
  deliveryDate: deliveryDateString.optional(),
  notes: optionalText(500),
});

/* ----------------------------------- queries ----------------------------- */

export const sponsorListQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
});

export const agreementListQuerySchema = z.object({
  sponsorId: z.string().trim().min(1).max(40).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  status: agreementStatusSchema.optional(),
  level: sponsorshipLevelSchema.optional(),
});

export const fulfillmentListQuerySchema = z.object({
  sponsorId: z.string().trim().min(1).max(40).optional(),
  agreementId: z.string().trim().min(1).max(40).optional(),
  benefitId: z.string().trim().min(1).max(40).optional(),
});

export const dashboardQuerySchema = z.object({
  sponsorId: z.string().trim().min(1).max(40).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
});

export type AgreementCreateInput = z.infer<typeof agreementCreateSchema>;
export type AgreementUpdateInput = z.infer<typeof agreementUpdateSchema>;
export type BenefitCreateInput = z.infer<typeof benefitCreateSchema>;
export type BenefitUpdateInput = z.infer<typeof benefitUpdateSchema>;
export type FulfillmentCreateInput = z.infer<typeof fulfillmentCreateSchema>;
export type FulfillmentUpdateInput = z.infer<typeof fulfillmentUpdateSchema>;
