import Link from "next/link";
import { notFound } from "next/navigation";
import { getSponsorDetail } from "@/lib/services/sponsors";
import {
  AgreementStatusBadge,
  Avatar,
  Badge,
  Card,
  EmptyState,
  LevelBadge,
  LinkButton,
  PageHeader,
  ProgressBar,
  Table,
  Td,
  Th,
} from "@/components/ui";
import { formatCurrency, formatDate, formatPercent, formatQuantity } from "@/lib/format";

export default async function SponsorProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let sponsor;
  try {
    sponsor = await getSponsorDetail(id);
  } catch {
    notFound();
  }

  const t = sponsor.totals;
  const status = sponsor.benefitStatusCounts;

  return (
    <div>
      <PageHeader
        title="Sponsor Profile"
        description="Consolidated view of agreements, commitments, and fulfillment."
        actions={
          <>
            <LinkButton href={`/agreements/new?sponsorId=${sponsor.id}`} variant="secondary">
              New Agreement
            </LinkButton>
            <LinkButton href={`/sponsors/${sponsor.id}/edit`}>Edit Sponsor</LinkButton>
          </>
        }
      />

      {/* Header card */}
      <Card className="p-6">
        <div className="flex items-start gap-4">
          <Avatar name={sponsor.name} size="lg" />
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold text-slate-900">{sponsor.name}</h2>
            <p className="text-sm text-slate-600">{sponsor.industry}</p>
            <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-600">
              {sponsor.website ? (
                <span>
                  Website:{" "}
                  <a className="text-blue-700 hover:underline" href={sponsor.website} target="_blank" rel="noreferrer">
                    {sponsor.website}
                  </a>
                </span>
              ) : null}
              {sponsor.contactName ? <span>Contact: {sponsor.contactName}</span> : null}
              {sponsor.contactEmail ? <span>Email: {sponsor.contactEmail}</span> : null}
            </div>
          </div>
        </div>
      </Card>

      {/* Summary metrics */}
      <div className="mt-4 grid grid-cols-2 gap-4 xl:grid-cols-3">
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Confirmed Sponsorship Amount</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{formatCurrency(t.committedAmount)}</p>
          <p className="mt-1 text-xs text-slate-500">Active + completed agreements; not cash received</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Agreements</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{formatQuantity(sponsor.agreementCount)}</p>
          <p className="mt-1 text-xs text-slate-500">All statuses, historical included</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Committed Benefit Units</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{formatQuantity(t.committedBenefitUnits)}</p>
          <p className="mt-1 text-xs text-slate-500">Confirmed agreements only</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Delivered Benefit Units</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{formatQuantity(t.deliveredBenefitUnits)}</p>
          <p className="mt-1 text-xs text-slate-500">Recorded deliveries</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Remaining Benefit Units</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{formatQuantity(t.remainingBenefitUnits)}</p>
          <p className="mt-1 text-xs text-slate-500">Committed minus delivered</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Overall Fulfillment Rate</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{formatPercent(t.fulfillmentRate)}</p>
          <p className="mt-1 text-xs text-slate-500">Quantity-based across mixed unit types</p>
        </Card>
      </div>

      {/* Agreements */}
      <Card className="mt-6">
        <div className="border-b border-slate-200 px-4 py-3">
          <h2 className="text-sm font-semibold text-slate-900">Sponsorship Agreements</h2>
        </div>
        {sponsor.agreements.length === 0 ? (
          <EmptyState
            title="No agreements yet"
            description="Create the first agreement for this sponsor."
            action={<LinkButton href={`/agreements/new?sponsorId=${sponsor.id}`}>New Agreement</LinkButton>}
          />
        ) : (
          <Table
            head={
              <>
                <Th>Title</Th>
                <Th>Level</Th>
                <Th>Amount</Th>
                <Th>Period</Th>
                <Th>Status</Th>
                <Th>Fulfillment</Th>
                <Th className="text-right">Link</Th>
              </>
            }
          >
            {sponsor.agreements.map((a) => {
              const confirmed = a.status === "ACTIVE" || a.status === "COMPLETED";
              return (
                <tr key={a.id} className="hover:bg-slate-50">
                  <Td>
                    <span className="font-medium text-slate-900">{a.title}</span>
                    {a.currentlyEffective ? (
                      <span className="block text-xs text-blue-700">Currently effective</span>
                    ) : null}
                  </Td>
                  <Td><LevelBadge level={a.level} /></Td>
                  <Td>{formatCurrency(a.amount)}</Td>
                  <Td>
                    {formatDate(a.startDate)} – {formatDate(a.endDate)}
                  </Td>
                  <Td><AgreementStatusBadge status={a.status} /></Td>
                  <Td className="min-w-40">
                    {confirmed ? (
                      <div>
                        <div className="mb-1 flex items-center justify-between gap-2 text-xs text-slate-600">
                          <span>
                            {formatQuantity(a.deliveredUnits)} / {formatQuantity(a.committedUnits)} units
                          </span>
                          <span>{formatPercent(a.fulfillmentRate)}</span>
                        </div>
                        <ProgressBar value={a.deliveredUnits} max={a.committedUnits} />
                      </div>
                    ) : (
                      <span title="Fulfillment metrics apply to confirmed agreements only">
                        <Badge tone="gray">N/A ({a.status === "DRAFT" ? "draft" : "cancelled"})</Badge>
                      </span>
                    )}
                  </Td>
                  <Td className="text-right">
                    <Link className="font-medium text-blue-700 underline-offset-2 hover:underline" href={`/agreements/${a.id}`}>
                      Details →
                    </Link>
                  </Td>
                </tr>
              );
            })}
          </Table>
        )}
      </Card>

      {/* Benefit overview + delivery history */}
      <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <div className="border-b border-slate-200 px-4 py-3">
            <h2 className="text-sm font-semibold text-slate-900">Benefit Fulfillment Overview</h2>
            <p className="text-xs text-slate-500">Benefits on confirmed agreements</p>
          </div>
          <div className="flex gap-4 px-4 py-4">
            <div className="flex-1 rounded-md bg-slate-50 p-3 text-center">
              <p className="text-xl font-bold text-slate-300">{status.NOT_STARTED}</p>
              <p className="text-xs text-slate-500">Not Started</p>
            </div>
            <div className="flex-1 rounded-md bg-blue-50 p-3 text-center">
              <p className="text-xl font-bold text-blue-700">{status.IN_PROGRESS}</p>
              <p className="text-xs text-slate-500">In Progress</p>
            </div>
            <div className="flex-1 rounded-md bg-green-50 p-3 text-center">
              <p className="text-xl font-bold text-green-700">{status.COMPLETED}</p>
              <p className="text-xs text-slate-500">Completed</p>
            </div>
          </div>
          <p className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
            Overdue is tracked separately as a risk indicator on the Dashboard and Agreement pages.
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Recent Delivery History</h2>
              <p className="text-xs text-slate-500">Latest 10 delivery records</p>
            </div>
            <LinkButton href={`/fulfillment?sponsorId=${sponsor.id}`} variant="secondary" className="text-xs">
              Manage Deliveries
            </LinkButton>
          </div>
          {sponsor.recentDeliveries.length === 0 ? (
            <EmptyState title="No deliveries recorded" description="Record deliveries from the Agreement Details page or the Fulfillment section." />
          ) : (
            <Table
              head={
                <>
                  <Th>Benefit</Th>
                  <Th>Units</Th>
                  <Th>Date</Th>
                </>
              }
            >
              {sponsor.recentDeliveries.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50">
                  <Td>
                    <span className="font-medium text-slate-900">{d.benefitName}</span>
                    <span className="block text-xs text-slate-500">{d.agreementTitle}</span>
                  </Td>
                  <Td>{formatQuantity(d.deliveredUnits)}</Td>
                  <Td>{formatDate(d.deliveryDate)}</Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      </div>
    </div>
  );
}
