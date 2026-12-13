import { listFulfillments } from "@/lib/services/fulfillments";
import { listSponsors } from "@/lib/services/sponsors";
import { listAgreements } from "@/lib/services/agreements";
import { listBenefitsByAgreementIds } from "@/lib/services/benefits";
import { FulfillmentView } from "@/components/fulfillment/FulfillmentView";

export const dynamic = "force-dynamic";

interface FulfillmentPageProps {
  searchParams: Promise<{ sponsorId?: string; agreementId?: string; benefitId?: string }>;
}

/**
 * Server wrapper: renders the fulfillment list once with initial data and
 * the initial Record Delivery scope. Filter changes and dependent options
 * are handled client-side by FulfillmentView.
 */
export default async function FulfillmentPage({ searchParams }: FulfillmentPageProps) {
  const sp = await searchParams;
  const filters = {
    ...(sp.sponsorId ? { sponsorId: sp.sponsorId } : {}),
    ...(sp.agreementId ? { agreementId: sp.agreementId } : {}),
    ...(sp.benefitId ? { benefitId: sp.benefitId } : {}),
  };

  const [deliveries, sponsors, allAgreements] = await Promise.all([
    listFulfillments(filters),
    listSponsors({}),
    listAgreements(sp.sponsorId ? { sponsorId: sp.sponsorId } : {}),
  ]);

  // Initial Record Delivery scope: deliverable benefits across the filtered
  // confirmed agreements (batch query, no N+1).
  const scopeAgreements = allAgreements.filter(
    (a) =>
      (sp.agreementId ? a.id === sp.agreementId : true) &&
      (a.status === "ACTIVE" || a.status === "COMPLETED")
  );
  const scopeBenefitProgress = await listBenefitsByAgreementIds(scopeAgreements.map((a) => a.id));

  const benefitMeta: Record<string, { committedUnits: number; deliveredUnits: number; remainingUnits: number; unitType: string }> = {};
  for (const b of scopeBenefitProgress) {
    benefitMeta[b.id] = {
      committedUnits: b.committedUnits,
      deliveredUnits: b.deliveredUnits,
      remainingUnits: b.remainingUnits,
      unitType: b.unitType,
    };
  }

  const byAgreement = new Map(scopeAgreements.map((a) => [a.id, a]));
  const initialDeliverable = scopeBenefitProgress
    .filter((b) => b.remainingUnits > 0)
    .map((b) => {
      const a = byAgreement.get(b.agreementId);
      return {
        id: b.id,
        name: b.name,
        committedUnits: b.committedUnits,
        deliveredUnits: b.deliveredUnits,
        remainingUnits: b.remainingUnits,
        unitType: b.unitType,
        group: `${a?.sponsorName ?? "Sponsor"} — ${a?.title ?? "Agreement"}`,
      };
    });

  return (
    <FulfillmentView
      key={`${sp.sponsorId ?? ""}-${sp.agreementId ?? ""}-${sp.benefitId ?? ""}`}
      initialDeliveries={deliveries}
      agreements={allAgreements.map((a) => ({
        id: a.id,
        title: a.title,
        sponsorId: a.sponsorId,
        sponsorName: a.sponsorName,
        status: a.status,
      }))}
      sponsors={sponsors.map((s) => ({ id: s.id, name: s.name }))}
      initialDeliverable={initialDeliverable}
      initialBenefitMeta={benefitMeta}
      initialFilters={{
        sponsorId: sp.sponsorId ?? "",
        agreementId: sp.agreementId ?? "",
        benefitId: sp.benefitId ?? "",
      }}
    />
  );
}
