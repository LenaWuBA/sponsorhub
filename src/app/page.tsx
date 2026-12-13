import Link from "next/link";
import { getDashboard } from "@/lib/services/dashboard";
import { listAgreements } from "@/lib/services/agreements";
import { listSponsors } from "@/lib/services/sponsors";
import { DashboardFilters } from "@/components/DashboardFilters";
import { KpiCard } from "@/components/KpiCard";
import { AmountBySponsorChart } from "@/components/charts/AmountBySponsorChart";
import { CommittedVsDeliveredChart } from "@/components/charts/CommittedVsDeliveredChart";
import { StatusDonutChart } from "@/components/charts/StatusDonutChart";
import { RateBySponsorChart } from "@/components/charts/RateBySponsorChart";
import {
  Badge,
  Card,
  EmptyState,
  LinkButton,
  OverdueBadge,
  PageHeader,
  Table,
  Td,
  Th,
} from "@/components/ui";
import {
  formatDate,
  formatCurrency,
  formatPercent,
  formatQuantity,
} from "@/lib/format";

interface DashboardProps {
  searchParams: Promise<{ sponsorId?: string; year?: string }>;
}

export default async function DashboardPage({ searchParams }: DashboardProps) {
  const params = await searchParams;
  const filters = {
    ...(params.sponsorId ? { sponsorId: params.sponsorId } : {}),
    ...(params.year ? { year: Number(params.year) } : {}),
  };

  const [dash, sponsors, allAgreements] = await Promise.all([
    getDashboard(filters),
    listSponsors({}),
    listAgreements({}),
  ]);

  const years = [...new Set(allAgreements.map((a) => Number(a.startDate.slice(0, 4))))].sort(
    (a, b) => b - a
  );

  const k = dash.kpis;
  const overdue = dash.actionRequired.overdueBenefits;
  const expiring = dash.actionRequired.expiringAgreements;
  const actionRows = overdue.length + expiring.length;

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Sponsorship commitments and benefit fulfillment performance across your program."
        actions={
          <DashboardFilters
            sponsors={sponsors.map((s) => ({ id: s.id, name: s.name }))}
            years={years}
          />
        }
      />

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">
        <KpiCard
          label="Active Sponsors"
          value={formatQuantity(k.activeSponsors)}
          hint="Sponsors with at least one agreement that is ACTIVE and whose start and end dates include today."
          sub="Currently effective sponsorships"
        />
        <KpiCard
          label="Committed Sponsorship Amount"
          value={formatCurrency(k.committedSponsorshipAmount)}
          hint="Sum of amounts on confirmed (ACTIVE or COMPLETED) agreements. This is the committed contract value, not cash received."
          sub="Confirmed commitments, not cash received"
        />
        <KpiCard
          label="Active Agreements"
          value={formatQuantity(k.activeAgreements)}
          hint="Agreements with ACTIVE status whose start and end dates include the current calendar date."
          sub="Effective today"
        />
        <KpiCard
          label="Committed Benefit Units"
          value={formatQuantity(k.committedBenefitUnits)}
          hint="Total committed quantities on confirmed agreements, across all unit types."
          sub="On confirmed agreements"
        />
        <KpiCard
          label="Delivered Benefit Units"
          value={formatQuantity(k.deliveredBenefitUnits)}
          hint="Total delivered quantities recorded for benefits on confirmed agreements."
          sub="Recorded deliveries"
        />
        <KpiCard
          label="Overall Fulfillment Rate"
          value={formatPercent(k.overallFulfillmentRate)}
          hint="Delivered units divided by committed units. N/A when nothing is committed. Quantity-based across mixed unit types, not weighted by financial value."
          sub="Quantity-based, mixed unit types"
        />
      </div>

      {/* Charts */}
      <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card className="p-4">
          <h2 className="text-sm font-semibold text-slate-900">Sponsorship Amount by Sponsor</h2>
          <p className="mb-2 text-xs text-slate-500">Confirmed agreements (Active + Completed).</p>
          {dash.charts.amountBySponsor.length > 0 ? (
            <AmountBySponsorChart
              data={dash.charts.amountBySponsor.map((r) => ({
                sponsorName: r.sponsorName,
                amount: Number(r.amount),
              }))}
            />
          ) : (
            <EmptyState title="No sponsorship amounts" description="No confirmed agreements match the current filters." />
          )}
        </Card>

        <Card className="p-4">
          <h2 className="text-sm font-semibold text-slate-900">Committed vs. Delivered Benefits by Category</h2>
          <p className="mb-2 text-xs text-slate-500">
            Quantity-based counts that combine different unit types (tickets, sessions, posts, …); not weighted by financial value.
          </p>
          {dash.charts.committedVsDeliveredByCategory.length > 0 ? (
            <CommittedVsDeliveredChart data={dash.charts.committedVsDeliveredByCategory} />
          ) : (
            <EmptyState title="No benefits" description="No benefits on confirmed agreements match the current filters." />
          )}
        </Card>

        <Card className="p-4">
          <h2 className="text-sm font-semibold text-slate-900">Benefit Fulfillment Status</h2>
          <p className="mb-2 text-xs text-slate-500">
            Benefits on confirmed agreements. Overdue is shown separately in Action Required, not as a status.
          </p>
          {dash.charts.fulfillmentStatus.some((s) => s.count > 0) ? (
            <StatusDonutChart data={dash.charts.fulfillmentStatus} />
          ) : (
            <EmptyState title="No benefits" description="No benefits on confirmed agreements match the current filters." />
          )}
        </Card>

        <Card className="p-4">
          <h2 className="text-sm font-semibold text-slate-900">Fulfillment Rate by Sponsor</h2>
          <p className="mb-2 text-xs text-slate-500">
            Delivered ÷ committed units per sponsor (0–100%). Sponsors without commitments are omitted.
          </p>
          {dash.charts.fulfillmentRateBySponsor.length > 0 ? (
            <RateBySponsorChart
              data={dash.charts.fulfillmentRateBySponsor.map((r) => ({
                sponsorName: r.sponsorName,
                rate: r.fulfillmentRate ?? 0,
              }))}
            />
          ) : (
            <EmptyState title="No fulfillment data" description="No sponsor has committed benefits under the current filters." />
          )}
        </Card>
      </div>

      {/* Action Required */}
      <Card className="mt-6">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Action Required</h2>
            <p className="text-xs text-slate-500">
              Overdue benefits and agreements expiring within 60 days (drafts and cancelled agreements excluded).
            </p>
          </div>
          {actionRows > 0 ? <Badge tone="orange">{actionRows} item(s)</Badge> : null}
        </div>

        {actionRows === 0 ? (
          <EmptyState title="Nothing needs attention" description="No overdue benefits or agreements approaching expiration under the current filters." />
        ) : (
          <Table
            head={
              <>
                <Th>Risk</Th>
                <Th>Sponsor</Th>
                <Th>Agreement / Benefit</Th>
                <Th>Date</Th>
                <Th>Detail</Th>
                <Th>Link</Th>
              </>
            }
          >
            {overdue.slice(0, 10).map((o) => (
              <tr key={`o-${o.benefitId}`} className="hover:bg-slate-50">
                <Td><OverdueBadge /></Td>
                <Td>{o.sponsorName}</Td>
                <Td>
                  <span className="font-medium text-slate-900">{o.benefitName}</span>
                  <span className="block text-xs text-slate-500">{o.agreementTitle}</span>
                </Td>
                <Td>Due {formatDate(o.dueDate)}</Td>
                <Td>
                  <span className="text-red-700">{o.remainingUnits} unit(s) remaining</span>
                  <span className="block text-xs text-slate-500">{o.daysOverdue} day(s) overdue</span>
                </Td>
                <Td>
                  <Link className="font-medium text-blue-700 underline-offset-2 hover:underline" href={`/agreements/${o.agreementId}`}>
                    Agreement →
                  </Link>
                </Td>
              </tr>
            ))}
            {expiring.slice(0, 10 - Math.min(overdue.length, 10)).map((e) => (
              <tr key={`e-${e.agreementId}`} className="hover:bg-slate-50">
                <Td><Badge tone="orange">Expiring soon</Badge></Td>
                <Td>{e.sponsorName}</Td>
                <Td>
                  <span className="font-medium text-slate-900">{e.agreementTitle}</span>
                </Td>
                <Td>Ends {formatDate(e.endDate)}</Td>
                <Td>
                  <span className="text-orange-700">{e.daysRemaining} day(s) remaining</span>
                </Td>
                <Td>
                  <Link className="font-medium text-blue-700 underline-offset-2 hover:underline" href={`/agreements/${e.agreementId}`}>
                    Agreement →
                  </Link>
                </Td>
              </tr>
            ))}
          </Table>
        )}
        {actionRows > 10 ? (
          <p className="border-t border-slate-100 px-4 py-2 text-xs text-slate-500">
            Showing the 10 most urgent items of {actionRows}. Adjust filters to focus the list.
          </p>
        ) : null}
      </Card>

      <p className="mt-4 text-xs text-slate-500">
        Unit-based metrics combine different benefit unit types and represent
        quantity-based fulfillment, not financial value. Committed amounts are
        contract values, not cash received. Generated {new Date(dash.meta.generatedAt).toUTCString()}.
        {" "}
        <LinkButton href="/fulfillment" variant="ghost" className="px-1 py-0 text-xs">Go to Fulfillment</LinkButton>
      </p>
    </div>
  );
}
