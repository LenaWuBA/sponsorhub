import Link from "next/link";
import { notFound } from "next/navigation";
import { getAgreementDetail } from "@/lib/services/agreements";
import { BenefitModalLauncher } from "@/components/benefits/BenefitModalLauncher";
import { BenefitModal } from "@/components/benefits/BenefitModal";
import { BenefitRowActions } from "@/components/benefits/BenefitRowActions";
import { DeliveryRowActions } from "@/components/fulfillment/DeliveryModals";
import { RecordDeliveryButton } from "@/components/fulfillment/RecordDeliveryButton";
import {
  AgreementStatusBadge,
  Badge,
  Card,
  EmptyState,
  FulfillmentStatusBadge,
  LevelBadge,
  LinkButton,
  OverdueBadge,
  PageHeader,
  ProgressBar,
  Table,
  Td,
  Th,
} from "@/components/ui";
import { formatCurrency, formatDate, formatPercent, formatQuantity, UNIT_TYPE_LABELS } from "@/lib/format";

export default async function AgreementDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let agreement;
  try {
    agreement = await getAgreementDetail(id);
  } catch {
    notFound();
  }

  const confirmed = agreement.status === "ACTIVE" || agreement.status === "COMPLETED";
  const deliverableBenefits = agreement.benefits
    .filter((b) => b.remainingUnits > 0)
    .map((b) => ({
      id: b.id,
      name: b.name,
      committedUnits: b.committedUnits,
      deliveredUnits: b.deliveredUnits,
      remainingUnits: b.remainingUnits,
      unitType: b.unitType,
    }));

  const fulfillmentCounts = agreement.benefits.reduce(
    (acc, b) => {
      const detail = agreement.deliveries.filter((d) => d.benefitId === b.id).length;
      acc[b.id] = detail;
      return acc;
    },
    {} as Record<string, number>
  );

  return (
    <div>
      <PageHeader
        title={agreement.title}
        description={
          <span>
            Sponsor:{" "}
            <Link className="font-medium text-blue-700 underline-offset-2 hover:underline" href={`/sponsors/${agreement.sponsorId}`}>
              {agreement.sponsorName} →
            </Link>
          </span>
        }
        actions={
          <>
            <RecordDeliveryButton
              benefits={deliverableBenefits}
              variant="secondary"
              disabled={!confirmed}
              disabledReason={
                confirmed
                  ? undefined
                  : `Deliveries cannot be recorded while the agreement is ${agreement.status === "DRAFT" ? "a draft" : "cancelled"}. Activate the agreement first.`
              }
            />
            <LinkButton href={`/agreements/${agreement.id}/edit`}>Edit Agreement</LinkButton>
          </>
        }
      />

      {!confirmed ? (
        <div className="mb-4 rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
          {agreement.status === "DRAFT"
            ? "This agreement is a draft. Actual deliveries can be recorded once the agreement is activated."
            : "This agreement is cancelled. Existing delivery records are preserved as history, but new deliveries cannot be recorded."}
        </div>
      ) : null}

      {/* Header facts */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-2 text-sm">
          <LevelBadge level={agreement.level} />
          <AgreementStatusBadge status={agreement.status} />
          {agreement.currentlyEffective ? <Badge tone="blue">Currently effective</Badge> : null}
          {agreement.expiringSoon ? <Badge tone="orange">Expiring soon</Badge> : null}
          <span className="text-slate-700">Amount: <strong>{formatCurrency(agreement.amount)}</strong></span>
          <span className="text-slate-700">
            Period: <strong>{formatDate(agreement.startDate)} – {formatDate(agreement.endDate)}</strong>
          </span>
          <span className="text-slate-700">Sponsorship level: <strong>{agreement.level}</strong></span>
        </div>
        {agreement.notes ? <p className="mt-3 border-t border-slate-100 pt-3 text-sm text-slate-600">{agreement.notes}</p> : null}
      </Card>

      {/* Fulfillment summary */}
      <div className="mt-4 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Committed Units</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{formatQuantity(agreement.committedUnits)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Delivered Units</p>
          <p className="mt-2 text-2xl font-bold text-blue-700">{formatQuantity(agreement.deliveredUnits)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Remaining Units</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{formatQuantity(agreement.remainingUnits)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Fulfillment Rate</p>
          <p className="mt-2 text-2xl font-bold text-green-700">
            {confirmed ? formatPercent(agreement.fulfillmentRate) : "N/A"}
          </p>
        </Card>
      </div>

      {/* Benefits */}
      <Card className="mt-6">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Committed Benefits</h2>
            <p className="text-xs text-slate-500">Promised benefits for this agreement and their fulfillment progress.</p>
          </div>
          {confirmed ? (
            <BenefitModalLauncher agreement={{ id: agreement.id, startDate: agreement.startDate, endDate: agreement.endDate }} />
          ) : null}
        </div>

        {agreement.benefits.length === 0 ? (
          <EmptyState
            title="No committed benefits"
            description={
              confirmed
                ? "Add the benefits promised in this agreement to track their delivery."
                : "Benefits can be added after the agreement is confirmed, or by editing the agreement status."
            }
          />
        ) : (
          <Table
            head={
              <>
                <Th>Benefit</Th>
                <Th>Category</Th>
                <Th>Due Date</Th>
                <Th>Progress</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </>
            }
          >
            {agreement.benefits.map((b) => (
              <tr key={b.id} className="hover:bg-slate-50">
                <Td>
                  <span className="font-medium text-slate-900">{b.name}</span>
                  <span className="block text-xs text-slate-500">
                    {UNIT_TYPE_LABELS[b.unitType] ?? b.unitType}
                  </span>
                </Td>
                <Td>{b.category}</Td>
                <Td>
                  <span className={b.overdue ? "font-medium text-red-700" : ""}>{formatDate(b.dueDate)}</span>
                  {b.overdue ? <span className="ml-2 inline-block align-middle"><OverdueBadge /></span> : null}
                </Td>
                <Td className="min-w-44">
                  <div className="mb-1 flex items-center justify-between gap-2 text-xs text-slate-600">
                    <span>
                      {formatQuantity(b.deliveredUnits)} / {formatQuantity(b.committedUnits)} · {formatQuantity(b.remainingUnits)} remaining
                    </span>
                    <span>{formatPercent(b.fulfillmentRate)}</span>
                  </div>
                  <ProgressBar value={b.deliveredUnits} max={b.committedUnits} />
                </Td>
                <Td><FulfillmentStatusBadge status={b.fulfillmentStatus} /></Td>
                <Td>
                  <div className="flex items-center justify-end gap-1">
                    <RecordDeliveryButton
                      benefits={deliverableBenefits.filter((d) => d.id === b.id)}
                      initialBenefitId={b.id}
                      variant="secondary"
                      label="Record Delivery"
                      disabled={!confirmed || b.remainingUnits <= 0}
                      disabledReason={
                        !confirmed
                          ? "Deliveries are unavailable for draft or cancelled agreements."
                          : "This benefit is fully delivered."
                      }
                    />
                    <BenefitRowActions
                      agreement={{ id: agreement.id, startDate: agreement.startDate, endDate: agreement.endDate }}
                      benefit={{
                        id: b.id,
                        name: b.name,
                        category: b.category,
                        unitType: b.unitType,
                        committedUnits: b.committedUnits,
                        dueDate: b.dueDate,
                        deliveredUnits: b.deliveredUnits,
                        fulfillmentCount: fulfillmentCounts[b.id] ?? 0,
                      }}
                    />
                  </div>
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      {/* Deliveries */}
      <Card className="mt-6">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Delivery Records</h2>
            <p className="text-xs text-slate-500">Actual deliveries recorded for this agreement.</p>
          </div>
          <LinkButton href={`/fulfillment?agreementId=${agreement.id}`} variant="secondary" className="text-xs">
            Manage in Fulfillment
          </LinkButton>
        </div>
        {agreement.deliveries.length === 0 ? (
          <EmptyState title="No deliveries recorded" description="Use Record Delivery above to log actual benefit deliveries." />
        ) : (
          <Table
            head={
              <>
                <Th>Benefit</Th>
                <Th>Units</Th>
                <Th>Delivery Date</Th>
                <Th>Notes</Th>
                <Th className="text-right">Actions</Th>
              </>
            }
          >
            {agreement.deliveries.map((d) => {
              const benefit = agreement.benefits.find((b) => b.id === d.benefitId);
              return (
                <tr key={d.id} className="hover:bg-slate-50">
                  <Td>{d.benefitName}</Td>
                  <Td>{formatQuantity(d.deliveredUnits)}</Td>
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
                        committedUnits: benefit?.committedUnits ?? 0,
                        benefitDeliveredTotal: benefit?.deliveredUnits ?? d.deliveredUnits,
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
