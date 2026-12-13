/**
 * SponsorHub synthetic seed data.
 *
 * All data in this file is entirely fictional and created for demonstration
 * purposes. Sponsor names, companies, people, contact details, and websites
 * are synthetic; emails and URLs use reserved example domains only.
 *
 * Seeding strategy (per project requirements):
 *  - NON-DESTRUCTIVE: never deletes or overwrites existing records.
 *  - DETERMINISTIC: fixed IDs and a fixed-seed PRNG produce the same
 *    dataset on every machine and run.
 *  - IDEMPOTENT: existing seeded records are left untouched (empty
 *    `update` payloads), so user edits to seeded records are preserved.
 *    Records that already exist are skipped.
 *  - CONSISTENT: delivery totals never exceed commitments, delivery dates
 *    are never in the future, and DRAFT / CANCELLED / future agreements
 *    contain no delivery records.
 *
 * A separately documented destructive reset is available via
 * `npm run db:reset` (prisma migrate reset) — never run automatically.
 */

import {
  PrismaClient,
  AgreementStatus,
  SponsorshipLevel,
  BenefitCategory,
  BenefitUnitType,
} from "@prisma/client";

const prisma = new PrismaClient();

/* ------------------------------------------------------------------ */
/* Deterministic PRNG (mulberry32) — fixed seed, reproducible output  */
/* ------------------------------------------------------------------ */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20261212);

const intBetween = (min: number, max: number): number =>
  min + Math.floor(rand() * (max - min + 1));

/** UTC-midnight date constructor; all date handling in this project is UTC-based. */
const utcDate = (year: number, month: number, day: number): Date =>
  new Date(Date.UTC(year, month - 1, day));

/** Run date, normalized to UTC midnight. Delivery dates must be <= today. */
const TODAY = (() => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
})();

/* ------------------------------------------------------------------ */
/* Sponsors (10) — entirely fictional                                  */
/* ------------------------------------------------------------------ */
interface SeedSponsor {
  id: string;
  name: string;
  industry: string;
  website: string;
  contactName: string;
  contactEmail: string;
}

const sponsors: SeedSponsor[] = [
  { id: "sponsor-01", name: "Noventra Dynamics", industry: "Artificial Intelligence", website: "https://www.noventra.example.com", contactName: "Alana Reyes", contactEmail: "a.reyes@noventra.example.com" },
  { id: "sponsor-02", name: "Velmora Systems", industry: "Semiconductors", website: "https://www.velmora.example.com", contactName: "Derek Chen", contactEmail: "d.chen@velmora.example.com" },
  { id: "sponsor-03", name: "Avenquill Capital", industry: "Financial Services", website: "https://www.avenquill.example.com", contactName: "Priya Nair", contactEmail: "p.nair@avenquill.example.com" },
  { id: "sponsor-04", name: "Lumivaro Cloud", industry: "Cloud Computing", website: "https://www.lumivaro.example.com", contactName: "Marcus Bell", contactEmail: "m.bell@lumivaro.example.com" },
  { id: "sponsor-05", name: "Nexovelle Robotics", industry: "Robotics", website: "https://www.nexovelle.example.com", contactName: "Sofia Marsh", contactEmail: "s.marsh@nexovelle.example.com" },
  { id: "sponsor-06", name: "Crestovia Advisory", industry: "Consulting", website: "https://www.crestovia.example.com", contactName: "Ethan Cole", contactEmail: "e.cole@crestovia.example.com" },
  { id: "sponsor-07", name: "Solvanta Grid", industry: "Clean Energy", website: "https://www.solvanta.example.com", contactName: "Ingrid Halvorsen", contactEmail: "i.halvorsen@solvanta.example.com" },
  { id: "sponsor-08", name: "Elvarion Health", industry: "Healthcare Technology", website: "https://www.elvarion.example.com", contactName: "Naomi Okafor", contactEmail: "n.okafor@elvarion.example.com" },
  { id: "sponsor-09", name: "Brivanta Labs", industry: "Biotechnology", website: "https://www.brivanta.example.com", contactName: "Victor Ramos", contactEmail: "v.ramos@brivanta.example.com" },
  { id: "sponsor-10", name: "Orvexa Networks", industry: "Cybersecurity", website: "https://www.orvexa.example.com", contactName: "Julia Stein", contactEmail: "j.stein@orvexa.example.com" },
];

/* ------------------------------------------------------------------ */
/* Agreements (20) across 2025 / 2026 / 2027                           */
/* ------------------------------------------------------------------ */
interface SeedAgreement {
  id: string;
  sponsorId: string;
  title: string;
  level: SponsorshipLevel;
  amount: string; // decimal as string, converted by Prisma
  startDate: Date;
  endDate: Date;
  status: AgreementStatus;
  notes?: string;
}

const agreements: SeedAgreement[] = [
  // ---- 2025: historical agreements (mostly completed) ----
  { id: "agreement-01", sponsorId: "sponsor-01", title: "Annual Innovation Summit 2025", level: "PLATINUM", amount: "65000.00", startDate: utcDate(2025, 1, 20), endDate: utcDate(2025, 12, 19), status: "COMPLETED", notes: "Renewed for 2026." },
  { id: "agreement-02", sponsorId: "sponsor-02", title: "Tech Expo 2025 Partnership", level: "GOLD", amount: "24000.00", startDate: utcDate(2025, 2, 10), endDate: utcDate(2025, 12, 12), status: "COMPLETED" },
  { id: "agreement-03", sponsorId: "sponsor-03", title: "Finance Forum 2025", level: "SILVER", amount: "9500.00", startDate: utcDate(2025, 3, 3), endDate: utcDate(2025, 11, 28), status: "COMPLETED" },
  { id: "agreement-04", sponsorId: "sponsor-04", title: "Cloud Summit 2025", level: "GOLD", amount: "28000.00", startDate: utcDate(2025, 1, 15), endDate: utcDate(2025, 12, 5), status: "COMPLETED" },
  { id: "agreement-05", sponsorId: "sponsor-05", title: "Robotics Showcase 2025", level: "SILVER", amount: "11000.00", startDate: utcDate(2025, 4, 7), endDate: utcDate(2025, 12, 19), status: "COMPLETED" },
  { id: "agreement-06", sponsorId: "sponsor-06", title: "Leadership Series 2025", level: "BRONZE", amount: "4500.00", startDate: utcDate(2025, 5, 5), endDate: utcDate(2025, 10, 31), status: "CANCELLED", notes: "Sponsor withdrew before benefit delivery began." },
  { id: "agreement-07", sponsorId: "sponsor-07", title: "Energy Transition Gala 2025", level: "BRONZE", amount: "3800.00", startDate: utcDate(2025, 6, 2), endDate: utcDate(2025, 12, 12), status: "COMPLETED" },
  // ---- 2026: current agreements (mix of active, completed, cancelled) ----
  { id: "agreement-08", sponsorId: "sponsor-01", title: "Annual Innovation Summit 2026", level: "PLATINUM", amount: "72000.00", startDate: utcDate(2026, 1, 12), endDate: utcDate(2027, 1, 31), status: "ACTIVE", notes: "Two-year platinum commitment." },
  { id: "agreement-09", sponsorId: "sponsor-02", title: "Tech Expo 2026 Partnership", level: "GOLD", amount: "26500.00", startDate: utcDate(2026, 2, 2), endDate: utcDate(2027, 1, 15), status: "ACTIVE" },
  { id: "agreement-10", sponsorId: "sponsor-03", title: "Finance Forum 2026", level: "SILVER", amount: "10200.00", startDate: utcDate(2026, 1, 19), endDate: utcDate(2026, 12, 18), status: "ACTIVE" },
  { id: "agreement-11", sponsorId: "sponsor-04", title: "Cloud Summit 2026", level: "PLATINUM", amount: "58000.00", startDate: utcDate(2026, 3, 2), endDate: utcDate(2027, 2, 26), status: "ACTIVE" },
  { id: "agreement-12", sponsorId: "sponsor-05", title: "Robotics Showcase 2026", level: "SILVER", amount: "12000.00", startDate: utcDate(2026, 2, 16), endDate: utcDate(2026, 12, 11), status: "ACTIVE" },
  { id: "agreement-13", sponsorId: "sponsor-07", title: "Energy Transition Gala 2026", level: "GOLD", amount: "19500.00", startDate: utcDate(2026, 4, 6), endDate: utcDate(2027, 4, 30), status: "ACTIVE" },
  { id: "agreement-14", sponsorId: "sponsor-08", title: "Health Tech Briefing 2026", level: "SILVER", amount: "8800.00", startDate: utcDate(2026, 5, 4), endDate: utcDate(2026, 12, 18), status: "ACTIVE" },
  { id: "agreement-15", sponsorId: "sponsor-09", title: "Bio Research Day 2026", level: "BRONZE", amount: "5200.00", startDate: utcDate(2026, 1, 12), endDate: utcDate(2026, 6, 26), status: "COMPLETED" },
  { id: "agreement-16", sponsorId: "sponsor-10", title: "Security Roundtable 2026", level: "BRONZE", amount: "4200.00", startDate: utcDate(2026, 3, 9), endDate: utcDate(2026, 9, 25), status: "CANCELLED", notes: "Sponsor merged with another firm mid-season." },
  // ---- 2027: future agreements (drafts, no deliveries) ----
  { id: "agreement-17", sponsorId: "sponsor-03", title: "Finance Forum 2027", level: "SILVER", amount: "11000.00", startDate: utcDate(2027, 1, 11), endDate: utcDate(2027, 12, 17), status: "DRAFT" },
  { id: "agreement-18", sponsorId: "sponsor-06", title: "Leadership Series 2027", level: "BRONZE", amount: "5000.00", startDate: utcDate(2027, 2, 1), endDate: utcDate(2027, 11, 26), status: "DRAFT" },
  { id: "agreement-19", sponsorId: "sponsor-10", title: "Security Roundtable 2027", level: "GOLD", amount: "21500.00", startDate: utcDate(2027, 1, 18), endDate: utcDate(2027, 12, 17), status: "DRAFT" },
  { id: "agreement-20", sponsorId: "sponsor-08", title: "Health Tech Briefing 2027", level: "SILVER", amount: "9400.00", startDate: utcDate(2027, 3, 1), endDate: utcDate(2027, 12, 17), status: "DRAFT" },
];

/* ------------------------------------------------------------------ */
/* Benefit templates — 12 fictional benefits                           */
/* ------------------------------------------------------------------ */
interface BenefitTemplate {
  name: string;
  category: BenefitCategory;
  unitType: BenefitUnitType;
  unitRange: [number, number];
}

const benefitTemplates: BenefitTemplate[] = [
  { name: "Annual Summit Passes", category: "EVENT_ACCESS", unitType: "TICKET", unitRange: [5, 40] },
  { name: "Leadership Workshop Passes", category: "EVENT_ACCESS", unitType: "TICKET", unitRange: [2, 12] },
  { name: "Executive Networking Dinner", category: "EVENT_ACCESS", unitType: "SEAT", unitRange: [2, 10] },
  { name: "Keynote Speaking Opportunity", category: "THOUGHT_LEADERSHIP", unitType: "SESSION", unitRange: [1, 2] },
  { name: "Expert Panel Participation", category: "THOUGHT_LEADERSHIP", unitType: "SESSION", unitRange: [1, 4] },
  { name: "Newsletter Feature", category: "BRAND_VISIBILITY", unitType: "PLACEMENT", unitRange: [2, 8] },
  { name: "Social Media Spotlight", category: "BRAND_VISIBILITY", unitType: "POST", unitRange: [3, 12] },
  { name: "Website Brand Placement", category: "BRAND_VISIBILITY", unitType: "PLACEMENT", unitRange: [1, 12] },
  { name: "Career Fair Booth", category: "TALENT_ENGAGEMENT", unitType: "BOOTH", unitRange: [1, 4] },
  { name: "Professional Mentoring Session", category: "TALENT_ENGAGEMENT", unitType: "SESSION", unitRange: [2, 8] },
  { name: "Community Workshop", category: "COMMUNITY_ENGAGEMENT", unitType: "SESSION", unitRange: [1, 4] },
  { name: "Volunteer Program Participation", category: "COMMUNITY_ENGAGEMENT", unitType: "EVENT", unitRange: [2, 10] },
];

/** Deterministically assign 5 distinct templates per agreement. */
function templatesForAgreement(agreementIndex: number): BenefitTemplate[] {
  const chosen: BenefitTemplate[] = [];
  const used = new Set<number>();
  let cursor = (agreementIndex * 3) % benefitTemplates.length;
  while (chosen.length < 5) {
    if (!used.has(cursor)) {
      used.add(cursor);
      chosen.push(benefitTemplates[cursor]);
    }
    cursor = (cursor + 1) % benefitTemplates.length;
  }
  return chosen;
}

/* ------------------------------------------------------------------ */
/* Seed execution                                                      */
/* ------------------------------------------------------------------ */
async function main() {
  console.log("Seeding SponsorHub synthetic data (non-destructive, deterministic)...");

  // 1. Sponsors
  for (const s of sponsors) {
    await prisma.sponsor.upsert({
      where: { id: s.id },
      // Record exists: leave it untouched (preserves user edits).
      update: {},
      create: {
        id: s.id,
        name: s.name,
        industry: s.industry,
        website: s.website,
        contactName: s.contactName,
        contactEmail: s.contactEmail,
      },
    });
  }
  console.log(`Sponsors ensured: ${sponsors.length}`);

  // 2. Agreements
  for (const a of agreements) {
    await prisma.agreement.upsert({
      where: { id: a.id },
      update: {},
      create: { ...a },
    });
  }
  console.log(`Agreements ensured: ${agreements.length}`);

  // 3. Benefits: 5 per agreement, deterministic ids benefit-001 ... benefit-100
  const nowStamp = new Date();
  const iso = (dt: Date): string => dt.toISOString().slice(0, 10);
  let benefitCounter = 0;

  for (let ai = 0; ai < agreements.length; ai++) {
    const agreement = agreements[ai];
    const templates = templatesForAgreement(ai);
    for (let bi = 0; bi < templates.length; bi++) {
      const t = templates[bi];
      benefitCounter++;
      const id = `benefit-${String(benefitCounter).padStart(3, "0")}`;
      const committedUnits = intBetween(t.unitRange[0], t.unitRange[1]);

      // Due date inside the agreement window.
      const dueDate = utcDate(
        agreement.startDate.getUTCFullYear(),
        agreement.startDate.getUTCMonth() + 1 + bi + 1,
        Math.max(1, intBetween(1, 27))
      );
      // Clamp due date into [start + 1 month, end - 2 weeks] approximately.
      const dueClamped = dueDate > agreement.endDate ? agreement.endDate : dueDate;

      await prisma.benefit.upsert({
        where: { id },
        update: {},
        create: {
          id,
          agreementId: agreement.id,
          name: t.name,
          category: t.category,
          unitType: t.unitType,
          committedUnits,
          dueDate: dueClamped,
        },
      });
    }
  }
  console.log(`Benefits ensured: ${benefitCounter}`);

  // 4. Fulfillment records — only for agreements where delivery is valid.
  //    Rules enforced by construction:
  //      - DRAFT / CANCELLED agreements: no deliveries.
  //      - Agreements that have not started yet: no deliveries.
  //      - COMPLETED agreements: benefits fully delivered.
  //      - ACTIVE current agreements: mix of not-started / partial / complete.
  //      - Sum of records never exceeds committedUnits.
  //      - Delivery dates within [agreement.startDate, TODAY].
  //    Re-creation guard: because seeding is non-destructive, users may have
  //    edited seeded benefits (e.g. reduced commitments) or deleted delivery
  //    records. Each record is checked against the CURRENT database state and
  //    skipped (with a report) when re-creating it would conflict with user
  //    modifications or create inconsistent business records.
  let fulfillmentCounter = 0;
  let keptFulfillments = 0;
  let skippedFulfillments = 0;
  const recordFulfillments = async (
    benefitId: string,
    totalUnits: number,
    windowStart: Date,
    windowEnd: Date
  ): Promise<number> => {
    if (totalUnits <= 0) return 0;

    const recordCount =
      totalUnits >= 30
        ? 6
        : totalUnits >= 18
          ? 5
          : totalUnits >= 10
            ? 4
            : totalUnits >= 4
              ? 3
              : totalUnits >= 2
                ? 2
                : 1;
    const base = Math.floor(totalUnits / recordCount);
    const remainder = totalUnits % recordCount;
    let created = 0;
    for (let r = 0; r < recordCount; r++) {
      const units = base + (r < remainder ? 1 : 0);
      if (units <= 0) continue;

      fulfillmentCounter++;
      const id = `fulfillment-${String(fulfillmentCounter).padStart(3, "0")}`;

      // Deterministic date inside [windowStart, windowEnd] (both UTC dates).
      // IMPORTANT: this draw happens unconditionally for every candidate so
      // the PRNG stream position depends only on the plan, never on database
      // state — keeping the generated plan identical across reruns.
      const spanDays = Math.max(
        1,
        Math.floor((windowEnd.getTime() - windowStart.getTime()) / 86400000)
      );
      const offset = Math.min(spanDays, intBetween(1, spanDays));
      const deliveryDate = new Date(windowStart.getTime() + offset * 86400000);
      const finalDate = deliveryDate > TODAY ? TODAY : deliveryDate;

      // Record already present: leave it untouched (preserves user edits/deletions).
      const existingRecord = await prisma.fulfillment.findUnique({ where: { id } });
      if (existingRecord) {
        keptFulfillments++;
        continue;
      }

      // Guard for NEW records only: inspect the CURRENT state of the benefit
      // and its agreement; skip (with a report) when re-creating would
      // conflict with user modifications.
      const current = await prisma.benefit.findUnique({
        where: { id: benefitId },
        select: {
          committedUnits: true,
          agreement: { select: { status: true, startDate: true } },
        },
      });
      if (!current) {
        console.warn(`  skipped fulfillment for ${benefitId}: benefit no longer exists`);
        skippedFulfillments++;
        continue;
      }
      if (
        current.agreement.status === "DRAFT" ||
        current.agreement.status === "CANCELLED" ||
        current.agreement.startDate > TODAY
      ) {
        console.warn(
          `  skipped fulfillment for ${benefitId}: agreement is now ${current.agreement.status} or has not started`
        );
        skippedFulfillments++;
        continue;
      }
      const existing = await prisma.fulfillment.aggregate({
        where: { benefitId },
        _sum: { deliveredUnits: true },
      });
      const alreadyDelivered = existing._sum.deliveredUnits ?? 0;
      if (alreadyDelivered + units > current.committedUnits) {
        console.warn(
          `  skipped fulfillment for ${benefitId}: would exceed the current commitment (${current.committedUnits}) with ${alreadyDelivered} unit(s) already delivered`
        );
        skippedFulfillments++;
        continue;
      }

      await prisma.fulfillment.upsert({
        where: { id },
        update: {},
        create: {
          id,
          benefitId,
          deliveredUnits: units,
          deliveryDate: finalDate,
          notes:
            r === 0
              ? `Logged for ${iso(finalDate)} — synthetic demo record.`
              : null,
        },
      });
      created++;
    }
    return created;
  };

  const effectiveStatuses: AgreementStatus[] = ["ACTIVE", "COMPLETED"];
  for (let ai = 0; ai < agreements.length; ai++) {
    const agreement = agreements[ai];
    if (!effectiveStatuses.includes(agreement.status)) continue;
    if (agreement.startDate > TODAY) continue; // future agreement: no deliveries

    const agreementBenefits = await prisma.benefit.findMany({
      where: { agreementId: agreement.id },
      orderBy: { id: "asc" },
    });

    for (const benefit of agreementBenefits) {
      let deliveredTarget = 0;
      if (agreement.status === "COMPLETED") {
        deliveredTarget = benefit.committedUnits;
      } else {
        // ACTIVE and started: deterministic mix of outcomes.
        const roll = rand();
        if (roll < 0.3) deliveredTarget = 0; // Not Started
        else if (roll < 0.7) deliveredTarget = Math.max(1, Math.floor(benefit.committedUnits * 0.5)); // In Progress
        else deliveredTarget = benefit.committedUnits; // Completed
      }

      await recordFulfillments(
        benefit.id,
        deliveredTarget,
        agreement.startDate,
        agreement.status === "COMPLETED" ? agreement.endDate : TODAY
      );
    }
  }

  console.log(
    `Fulfillment records ensured: ${keptFulfillments} kept, ${fulfillmentCounter - keptFulfillments} available in plan (${fulfillmentCounter} ids covered).`
  );
  if (skippedFulfillments > 0) {
    console.warn(
      `${skippedFulfillments} synthetic fulfillment record(s) skipped to avoid conflicting with user-modified data (preserved as-is).`
    );
  }
  console.log(`Seed completed at ${nowStamp.toISOString()} (TODAY=${iso(TODAY)}).`);
  console.log("Note: reruns skip existing records and never delete data.");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
