import Link from "next/link";
import { listFulfillments } from "@/lib/services/fulfillments";
import { listSponsors } from "@/lib/services/sponsors";
import { listAgreements } from "@/lib/services/agreements";
import { listBenefitsByAgreementIds } from "@/lib/services/benefits";
import { FulfillmentFilters } from "@/components/fulfillment/FulfillmentFilters";
import { RecordDeliveryButton } from "@/components/fulfillment/RecordDeliveryButton";
import { DeliveryRowActions } from "@/components/fulfillment/DeliveryModals";
import {
  Card,
  EmptyState,
  LinkButton,
  PageHeader,
  Table,
  Td,
  Th,
} from "@/components/ui";
import { formatDate, formatQuantity, UNIT_TYPE_LABELS } from "@/lib/format";

export const dynamic = "force-dynamic";

interface FulfillmentPageProps {
  searchParams: Promise<{ sponsorId?: string; agreementId?: string; benefitId?: string }>;
}

export default async function FulfillmentPage({ searchParams }: FulfillmentPageProps) {
  const sp = await searchParams;
  const filters = {
    ...(sp.sponsorId ? { sponsorId: sp.sponsorId } : {}),
    ...(sp.agreementId ? { agreementId: sp.agreementId } : {}),
    ...(sp.benefitId ? { benefitId: sp.benefitId } : {}),
  };

  // Dependent option lists follow the active filters (Sponsor -> Agreement -> Benefit).
  const [deliveries, sponsors, allAgreements] = await Promise.all([
    listFulfillments(filters),
    listSponsors({}),
    listAgreements(sp.sponsorId ? { sponsorId: sp.sponsorId } : {}),
  ]);

  const agreementOptions = allAgreements.map((a) => ({ id: a.id, title: a.title }));
  const selectedAgreementId = sp.agreementId ?? "";

  // Deliverable benefits across the filtered scope (batch query, no N+1).
  const scopeAgreements = allAgreements.filter(
    (a) =>
      (selectedAgreementId ? a.id === selectedAgreementId : true) &&
      (a.status === "ACTIVE" || a.status === "COMPLETED")
  );
  const scopeBenefitProgress = await listBenefitsByAgreementIds(
    scopeAgreements.map((a) => a.id)
  );
  const benefitMeta = new Map(
    scopeBenefitProgress.map((b) => [b.id, { committedUnits: b.committedUnits, deliveredUnits: b.deliveredUnits, unitType: b.unitType }])
  );

  const deliverable = scopeBenefitProgress
    .filter((b) => b.remainingUnits > 0)
    .map((b) => ({
      id: b.id,
      name: b.name,
      committedUnits: b.committedUnits,
      deliveredUnits: b.deliveredUnits,
      remainingUnits: b.remainingUnits,
      unitType: b.unitType,
      group: `${scopeAgreements.find((a) => a.id === b.agreementId)?.sponsorName ?? "Sponsor"} — ${scopeAgreements.find((a) => a.id === b.agreementId)?.title ?? "Agreement"}`,
    }));

  // Benefit filter options follow the selected agreement.
  const benefitOptions = selectedAgreementId
    ? scopeBenefitProgress
        .filter((b) => b.agreementId === selectedAgreementId)
        .map((b) => ({ id: b.id, name: b.name }))
    : [];

  const selectedAgreement = scopeAgreements.find((a) => a.id === selectedAgreementId);

  return (
    <div>
      <PageHeader
        title="Fulfillment"
        description="Record and manage actual benefit deliveries across all sponsors and agreements."
        actions={
          <RecordDeliveryButton
            key={`${sp.sponsorId ?? ""}-${selectedAgreementId}`}
            benefits={deliverable}
            initialBenefitId={sp.benefitId}
            disabled={deliverable.length === 0}
            disabledReason={
              selectedAgreementId && !selectedAgreement
                ? "Deliveries are only available for confirmed (active or completed) agreements."
                : "No eligible benefits with remaining capacity under the current filters."
            }
          />
        }
      />

      {selectedAgreementId && !selectedAgreement ? (
        <p className="mb-4 rounded-md border border-orange-200 bg-orange-50 px-4 py-2 text-sm text-orange-800">
          New deliveries can only be recorded for active or completed agreements. Draft and
          cancelled agreements cannot receive delivery records.
        </p>
      ) : null}

      <Card>
        <div className="border-b border-slate-200 p-4">
          <FulfillmentFilters
            sponsors={sponsors.map((s) => ({ id: s.id, name: s.name }))}
            agreements={agreementOptions}
            benefits={benefitOptions}
          />
        </div>

        {deliveries.length === 0 ? (
          <EmptyState
            title="No delivery records"
            description={
              Object.keys(filters).length > 0
                ? "No deliveries match the current filters."
                : "Record a delivery to start tracking fulfillment."
            }
            action={
              <LinkButton href="/agreements" variant="secondary">
                Browse Agreements
              </LinkButton>
            }
          />
        ) : (
          <Table
            head={
              <>
                <Th>Sponsor / Agreement</Th>
                <Th>Benefit</Th>
                <Th>Units</Th>
                <Th>Unit Type</Th>
                <Th>Delivery Date</Th>
                <Th>Notes</Th>
                <Th className="text-right">Actions</Th>
              </>
            }
          >
            {deliveries.map((d) => {
              const meta = benefitMeta.get(d.benefitId);
              const committed = meta?.committedUnits ?? 0;
              const total = meta?.deliveredUnits ?? d.deliveredUnits;
              return (
                <tr key={d.id} className="hover:bg-slate-50">
                  <Td>
                    <span className="text-slate-900">{d.sponsorName ?? "—"}</span>
                    <span className="block text-xs text-slate-500">
                      {d.agreementId ? (
                        <Link href={`/agreements/${d.agreementId}`} className="text-blue-700 hover:underline">
                          {d.agreementTitle}
                        </Link>
                      ) : (
                        d.agreementTitle
                      )}
                    </span>
                  </Td>
                  <Td>
                    <span className="font-medium text-slate-900">{d.benefitName}</span>
                  </Td>
                  <Td>{formatQuantity(d.deliveredUnits)}</Td>
                  <Td>{meta ? UNIT_TYPE_LABELS[meta.unitType] ?? meta.unitType : "—"}</Td>
                  <Td>{formatDate(d.deliveryDate)}</Td>
                  <Td className="max-w-64 truncate text-slate-600">{d.notes ?? "—"}</Td>
                  <Td>
                    <DeliveryRowActions
                      delivery={{
                        id: d.id,
                        benefitId: d.benefitId,
                        benefitName: d.benefitName,
                        deliveredUnits: d.deliveredUnits,
                        deliveryDate: d.deliveryDate,
                        notes: d.notes,
                        committedUnits: committed,
                        benefitDeliveredTotal: total,
                      }}
                    />
                  </Td>
                </tr>
              );
            })}
          </Table>
        )}
      </Card>
    </div>
  );
}
