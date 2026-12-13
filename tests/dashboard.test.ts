/**
 * Test area E: dashboard analytics with independently hand-computed expected
 * values (expected numbers are written out, not derived from the service).
 */

import { describe, expect, it } from "vitest";
import { getDashboard } from "@/lib/services/dashboard";
import { toDateString, todayUtc } from "@/lib/metrics";
import { makeAgreement, makeBenefit, makeFulfillment, makeSponsor, uniqueName } from "./fixtures";import { createFulfillment } from "@/lib/services/fulfillments";

function dayOffset(offset: number): string {
  return toDateString(new Date(todayUtc().getTime() + offset * 86_400_000));
}

describe("Dashboard analytics", () => {
  it("computes KPIs, charts, and action items from controlled fixtures", async () => {
    const today = todayUtc();
    const thisYear = today.getUTCFullYear();
    const lastYear = thisYear - 1;

    const s1 = await makeSponsor({ name: uniqueName("Alpha") });
    const s2 = await makeSponsor({ name: uniqueName("Beta") });
    const s3 = await makeSponsor({ name: uniqueName("Gamma") });

    // A1 (S1): ACTIVE, effective now, expiring in 30 days.
    const a1 = await makeAgreement(s1.id, {
      title: "Active Agreement",
      amount: "10000.00",
      startDate: dayOffset(-200),
      endDate: dayOffset(30),
      status: "ACTIVE",
    });
    // B1: completed (10/10).
    const b1 = await makeBenefit(a1.id, {
      name: "Booth Benefit",
      category: "BRAND_VISIBILITY",
      unitType: "BOOTH",
      committedUnits: 10,
      dueDate: dayOffset(-5),
    });
    await makeFulfillment(b1.id, { deliveredUnits: 10, deliveryDate: dayOffset(-30) });

    // B2: in progress AND overdue (4/10, due 10 days ago).
    const b2 = await makeBenefit(a1.id, {
      name: "Summit Passes",
      category: "EVENT_ACCESS",
      unitType: "TICKET",
      committedUnits: 10,
      dueDate: dayOffset(-10),
    });
    await makeFulfillment(b2.id, { deliveredUnits: 4, deliveryDate: dayOffset(-20) });

    // A2 (S2): COMPLETED agreement in LAST year (confirmed, historical).
    const a2 = await makeAgreement(s2.id, {
      title: "Completed Agreement",
      amount: "5000.00",
      startDate: `${lastYear}-01-10`,
      endDate: `${lastYear}-12-20`,
      status: "COMPLETED",
    });
    const b3 = await makeBenefit(a2.id, {
      name: "Keynote",
      category: "EVENT_ACCESS",
      unitType: "SESSION",
      committedUnits: 10,
      dueDate: `${lastYear}-06-30`,
    });
    await makeFulfillment(b3.id, { deliveredUnits: 10, deliveryDate: `${lastYear}-05-01` });
    const b4 = await makeBenefit(a2.id, {
      name: "Panel",
      category: "THOUGHT_LEADERSHIP",
      unitType: "SESSION",
      committedUnits: 5,
      dueDate: `${lastYear}-08-30`,
    });
    await makeFulfillment(b4.id, { deliveredUnits: 5, deliveryDate: `${lastYear}-07-01` });

    // A3 (S3): DRAFT this year — excluded from confirmed metrics.
    const a3 = await makeAgreement(s3.id, {
      title: "Draft Agreement",
      amount: "99999.00",
      startDate: `${thisYear}-02-01`,
      endDate: `${thisYear}-12-01`,
      status: "DRAFT",
    });
    await makeBenefit(a3.id, { committedUnits: 100, dueDate: `${thisYear}-09-30` });

    // A4 (S2): CANCELLED this year — excluded from confirmed metrics.
    const a4 = await makeAgreement(s2.id, {
      title: "Cancelled Agreement",
      amount: "7777.00",
      startDate: `${thisYear}-03-01`,
      endDate: `${thisYear}-11-30`,
      status: "CANCELLED",
    });
    await makeBenefit(a4.id, { committedUnits: 7, dueDate: `${thisYear}-08-30` });

    /* ------------------------------- KPIs ------------------------------- */

    const dash = await getDashboard({});

    // Hand-computed expectations:
    expect(dash.kpis.activeSponsors).toBe(1); // only S1 has an effective agreement
    expect(dash.kpis.activeAgreements).toBe(1); // only A1
    expect(dash.kpis.committedSponsorshipAmount).toBe("15000.00"); // 10000 + 5000; draft/cancelled excluded
    expect(dash.kpis.committedBenefitUnits).toBe(35); // 10+10+10+5
    expect(dash.kpis.deliveredBenefitUnits).toBe(29); // 10+4+10+5
    expect(dash.kpis.overallFulfillmentRate).toBe(0.8286); // 29/35 = 0.82857... -> 0.8286

    /* ------------------------------- charts ------------------------------ */

    expect(dash.charts.amountBySponsor).toEqual([
      { sponsorId: s1.id, sponsorName: s1.name, amount: "10000.00" },
      { sponsorId: s2.id, sponsorName: s2.name, amount: "5000.00" },
    ]);

    const eventAccess = dash.charts.committedVsDeliveredByCategory.find(
      (c) => c.category === "EVENT_ACCESS"
    );
    expect(eventAccess).toEqual({
      category: "EVENT_ACCESS",
      committedUnits: 20,
      deliveredUnits: 14,
      remainingUnits: 6,
    });
    expect(dash.charts.committedVsDeliveredByCategory).toHaveLength(3);

    const statuses = Object.fromEntries(
      dash.charts.fulfillmentStatus.map((s) => [s.status, s.count])
    );
    expect(statuses).toEqual({ NOT_STARTED: 0, IN_PROGRESS: 1, COMPLETED: 3 });

    // S2 rate 1.0 (15/15) sorts above S1 rate 0.7 (14/20).
    expect(dash.charts.fulfillmentRateBySponsor).toEqual([
      {
        sponsorId: s2.id,
        sponsorName: s2.name,
        committedUnits: 15,
        deliveredUnits: 15,
        fulfillmentRate: 1,
      },
      {
        sponsorId: s1.id,
        sponsorName: s1.name,
        committedUnits: 20,
        deliveredUnits: 14,
        fulfillmentRate: 0.7,
      },
    ]);

    /* ---------------------------- action required ------------------------ */

    expect(dash.actionRequired.overdueBenefits).toHaveLength(1);
    const overdue = dash.actionRequired.overdueBenefits[0];
    expect(overdue.benefitId).toBe(b2.id);
    expect(overdue.daysOverdue).toBe(10);
    expect(overdue.remainingUnits).toBe(6);
    expect(overdue.sponsorId).toBe(s1.id);
    expect(overdue.agreementId).toBe(a1.id);

    expect(dash.actionRequired.expiringAgreements).toHaveLength(1);
    expect(dash.actionRequired.expiringAgreements[0].agreementId).toBe(a1.id);
    expect(dash.actionRequired.expiringAgreements[0].daysRemaining).toBe(30);

    /* --------------------------- sponsor filter -------------------------- */

    const dashS2 = await getDashboard({ sponsorId: s2.id });
    expect(dashS2.kpis.activeSponsors).toBe(0);
    expect(dashS2.kpis.activeAgreements).toBe(0);
    expect(dashS2.kpis.committedSponsorshipAmount).toBe("5000.00");
    expect(dashS2.kpis.committedBenefitUnits).toBe(15);
    expect(dashS2.kpis.deliveredBenefitUnits).toBe(15);
    expect(dashS2.kpis.overallFulfillmentRate).toBe(1);
    expect(dashS2.actionRequired.overdueBenefits).toHaveLength(0);

    /* ------------------------ agreement start year ----------------------- */

    const dashThisYear = await getDashboard({ year: thisYear });
    expect(dashThisYear.kpis.committedSponsorshipAmount).toBe("10000.00"); // A1 only
    expect(dashThisYear.kpis.committedBenefitUnits).toBe(20);
    expect(dashThisYear.kpis.deliveredBenefitUnits).toBe(14);

    const dashLastYear = await getDashboard({ year: lastYear });
    expect(dashLastYear.kpis.committedSponsorshipAmount).toBe("5000.00"); // A2 only
    expect(dashLastYear.kpis.committedBenefitUnits).toBe(15);
    expect(dashLastYear.kpis.deliveredBenefitUnits).toBe(15);

    /* --------------------- cross-year agreement handling ----------------- */

    // A5 starts this December, ends early NEXT year: full value counts ONLY
    // in its start year (Agreement Start Year semantics).
    const nextYear = thisYear + 1;
    const a5 = await makeAgreement(s1.id, {
      title: "Cross Year Agreement",
      amount: "3000.00",
      startDate: `${thisYear}-12-01`,
      endDate: `${nextYear}-02-01`,
      status: "ACTIVE",
    });
    const b5 = await makeBenefit(a5.id, {
      committedUnits: 2,
      dueDate: `${nextYear}-01-15`,
    });
    await makeFulfillment(b5.id, { deliveredUnits: 1, deliveryDate: `${thisYear}-12-15` });

    const dashStartYear = await getDashboard({ year: thisYear });
    // 10000 + 3000 = 13000 (cross-year value appears once).
    expect(dashStartYear.kpis.committedSponsorshipAmount).toBe("13000.00");
    expect(dashStartYear.kpis.committedBenefitUnits).toBe(22); // 20 + 2
    expect(dashStartYear.kpis.deliveredBenefitUnits).toBe(15); // 14 + 1

    const dashNextYear = await getDashboard({ year: nextYear });
    expect(dashNextYear.kpis.committedSponsorshipAmount).toBe("0.00");
    expect(dashNextYear.kpis.committedBenefitUnits).toBe(0);
    expect(dashNextYear.kpis.deliveredBenefitUnits).toBe(0);
    expect(dashNextYear.kpis.overallFulfillmentRate).toBeNull(); // N/A, not NaN

    /* --------------------- metrics update after mutation ----------------- */

    await createFulfillment({
      benefitId: b2.id,
      deliveredUnits: 6,
      deliveryDate: dayOffset(-2),
      notes: undefined,
    });
    const dashAfter = await getDashboard({});
    // 29 original + 1 (cross-year benefit) + 6 (new delivery) = 36 of 37
    // (35 original committed + 2 committed by the cross-year benefit).
    expect(dashAfter.kpis.deliveredBenefitUnits).toBe(36);
    expect(dashAfter.kpis.overallFulfillmentRate).toBe(0.973); // 36/37 = 0.97297... -> 0.973
    // B2 is now 10/10 delivered -> no longer overdue.
    expect(dashAfter.actionRequired.overdueBenefits).toHaveLength(0);
  });

  it("handles empty datasets and zero denominators without NaN", async () => {
    const dash = await getDashboard({});
    expect(dash.kpis.activeSponsors).toBe(0);
    expect(dash.kpis.activeAgreements).toBe(0);
    expect(dash.kpis.committedSponsorshipAmount).toBe("0.00");
    expect(dash.kpis.committedBenefitUnits).toBe(0);
    expect(dash.kpis.deliveredBenefitUnits).toBe(0);
    expect(dash.kpis.overallFulfillmentRate).toBeNull();
    expect(dash.charts.amountBySponsor).toEqual([]);
    expect(dash.charts.fulfillmentRateBySponsor).toEqual([]);
    expect(dash.actionRequired.overdueBenefits).toEqual([]);
    expect(dash.actionRequired.expiringAgreements).toEqual([]);
    expect(Number.isNaN(dash.kpis.overallFulfillmentRate as unknown as number)).toBe(false);
  });
});
