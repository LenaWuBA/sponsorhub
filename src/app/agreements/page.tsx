import Link from "next/link";
import { listAgreements } from "@/lib/services/agreements";
import { listSponsors } from "@/lib/services/sponsors";
import { AgreementFilters } from "@/components/agreements/AgreementFilters";
import { AgreementRowActions } from "@/components/agreements/AgreementRowActions";
import {
  AgreementStatusBadge,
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

export const dynamic = "force-dynamic";

export default async function AgreementsPage({
  searchParams,
}: {
  searchParams: Promise<{ sponsorId?: string; year?: string; status?: string; level?: string }>;
}) {
  const sp = await searchParams;
  const filters = {
    ...(sp.sponsorId ? { sponsorId: sp.sponsorId } : {}),
    ...(sp.year ? { year: Number(sp.year) } : {}),
    ...(sp.status ? { status: sp.status as "DRAFT" | "ACTIVE" | "COMPLETED" | "CANCELLED" } : {}),
    ...(sp.level ? { level: sp.level as "PLATINUM" | "GOLD" | "SILVER" | "BRONZE" } : {}),
  };

  const [agreements, sponsors] = await Promise.all([listAgreements(filters), listSponsors({})]);
  const years = [...new Set(
    (await listAgreements({})).map((a) => Number(a.startDate.slice(0, 4)))
  )].sort((a, b) => b - a);

  return (
    <div>
      <PageHeader
        title="Agreements"
        description="Sponsorship agreements with committed benefits and fulfillment progress."
        actions={<LinkButton href="/agreements/new">New Agreement</LinkButton>}
      />

      <Card>
        <div className="border-b border-slate-200 p-4">
          <AgreementFilters sponsors={sponsors.map((s) => ({ id: s.id, name: s.name }))} years={years} />
        </div>

        {agreements.length === 0 ? (
          <EmptyState
            title="No agreements match"
            description="Adjust the filters or create a new agreement."
            action={<LinkButton href="/agreements/new">New Agreement</LinkButton>}
          />
        ) : (
          <Table
            head={
              <>
                <Th>Agreement</Th>
                <Th>Sponsor</Th>
                <Th>Level</Th>
                <Th>Amount</Th>
                <Th>Period</Th>
                <Th>Status</Th>
                <Th>Fulfillment</Th>
                <Th className="text-right">Actions</Th>
              </>
            }
          >
            {agreements.map((a) => {
              const confirmed = a.status === "ACTIVE" || a.status === "COMPLETED";
              return (
                <tr key={a.id} className="hover:bg-slate-50">
                  <Td>
                    <Link href={`/agreements/${a.id}`} className="font-medium text-blue-700 underline-offset-2 hover:underline">
                      {a.title}
                    </Link>
                    <span className="block text-xs text-slate-500">{a.benefitCount} benefit(s)</span>
                  </Td>
                  <Td>{a.sponsorName}</Td>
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
                          <span>{formatQuantity(a.deliveredUnits)} / {formatQuantity(a.committedUnits)}</span>
                          <span>{formatPercent(a.fulfillmentRate)}</span>
                        </div>
                        <ProgressBar value={a.deliveredUnits} max={a.committedUnits} />
                      </div>
                    ) : (
                      <span className="text-xs text-slate-500">N/A ({a.status === "DRAFT" ? "draft" : "cancelled"})</span>
                    )}
                  </Td>
                  <Td>
                    <AgreementRowActions agreement={{ id: a.id, title: a.title, benefitCount: a.benefitCount }} />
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
