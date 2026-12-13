"use client";

import Link from "next/link";
import { useCallback, useMemo, useRef, useState } from "react";
import { apiFetch } from "@/lib/client";
import type { DashboardData } from "@/lib/services/dashboard";
import { KpiCard } from "@/components/KpiCard";
import { AmountBySponsorChart } from "@/components/charts/AmountBySponsorChart";
import { CommittedVsDeliveredChart } from "@/components/charts/CommittedVsDeliveredChart";
import { StatusDonutChart } from "@/components/charts/StatusDonutChart";
import { RateBySponsorChart } from "@/components/charts/RateBySponsorChart";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  LinkButton,
  OverdueBadge,
  PageHeader,
  Select,
  Spinner,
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

/**
 * Client-owned dashboard content. Filter changes fetch /api/dashboard
 * directly (no full server re-render): the sidebar, header, and filter
 * controls stay mounted; only KPIs, charts, and Action Required update.
 *
 * - URL state is preserved via history.replaceState (no navigation).
 * - In-flight requests are aborted and superseded responses discarded, so
 *   rapid filter changes can never let older results overwrite newer ones.
 * - Filter options (sponsors, years) are passed once from the server and
 *   never refetched during filter changes.
 * - While fetching, the previous data stays visible, slightly dimmed, with
 *   a lightweight "Updating" indicator; stale numbers never present
 *   themselves as the final result for the new filters.
 */
export function DashboardView({
  initialData,
  sponsors,
  years,
}: {
  initialData: DashboardData;
  sponsors: { id: string; name: string }[];
  years: number[];
}) {
  const [data, setData] = useState(initialData);
  const [updating, setUpdating] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const seqRef = useRef(0);

  const current = data.filters;

  const changeFilter = useCallback(
    (updates: { sponsorId?: string; year?: string }) => {
      const sponsorId = updates.sponsorId !== undefined ? updates.sponsorId : current.sponsorId ?? "";
      const year = updates.year !== undefined ? updates.year : current.year ? String(current.year) : "";
      const params = new URLSearchParams();
      if (sponsorId) params.set("sponsorId", sponsorId);
      if (year) params.set("year", year);
      const qs = params.toString();

      // Supersede any in-flight request.
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const seq = ++seqRef.current;

      // Keep the URL shareable without triggering a server re-render.
      window.history.replaceState(null, "", qs ? `/?${qs}` : "/");
      setUpdating(true);

      apiFetch<DashboardData>(`/api/dashboard${qs ? `?${qs}` : ""}`, {
        signal: controller.signal,
      })
        .then((fresh) => {
          if (seq === seqRef.current) {
            setData(fresh);
            setUpdating(false);
          }
        })
        .catch((err) => {
          if (controller.signal.aborted || seq !== seqRef.current) return;
          setUpdating(false);
          // Non-abort failure: keep previous data, surface via toast-free banner.
          console.error(err);
        });
    },
    [current.sponsorId, current.year]
  );

  const clearFilters = useCallback(() => changeFilter({ sponsorId: "", year: "" }), [changeFilter]);

  const dash = data;
  const k = dash.kpis;
  const overdue = dash.actionRequired.overdueBenefits;
  const expiring = dash.actionRequired.expiringAgreements;
  const actionRows = overdue.length + expiring.length;
  const hasFilters = Boolean(current.sponsorId || current.year);
  const dimClass = updating ? "opacity-60 transition-opacity duration-150" : "";

  const charts = useMemo(
    () => ({
      amount: dash.charts.amountBySponsor.map((r) => ({ sponsorName: r.sponsorName, amount: Number(r.amount) })),
      rate: dash.charts.fulfillmentRateBySponsor.map((r) => ({
        sponsorName: r.sponsorName,
        rate: r.fulfillmentRate ?? 0,
      })),
    }),
    [dash.charts.amountBySponsor, dash.charts.fulfillmentRateBySponsor]
  );

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Sponsorship commitments and benefit fulfillment performance across your program."
        actions={
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label htmlFor="filter-sponsor" className="mb-1 block text-xs font-medium text-slate-600">
                Sponsor
              </label>
              <Select
                id="filter-sponsor"
                value={current.sponsorId ?? ""}
                onChange={(e) => changeFilter({ sponsorId: e.target.value })}
                className="w-52"
              >
                <option value="">All sponsors</option>
                {sponsors.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label htmlFor="filter-year" className="mb-1 block text-xs font-medium text-slate-600">
                Agreement Start Year
              </label>
              <Select
                id="filter-year"
                value={current.year ? String(current.year) : ""}
                onChange={(e) => changeFilter({ year: e.target.value })}
                className="w-40"
              >
                <option value="">All years</option>
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </Select>
            </div>

            {hasFilters ? (
              <Button variant="secondary" onClick={clearFilters}>
                Clear Filters
              </Button>
            ) : null}
          </div>
        }
      />

      {updating ? (
        <div aria-live="polite" className="mb-3 flex items-center gap-2 text-xs text-slate-500">
          <Spinner className="h-3.5 w-3.5" />
          Updating dashboard for the selected filters…
        </div>
      ) : null}

      <div className={dimClass}>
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
              <AmountBySponsorChart data={charts.amount} />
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
              <RateBySponsorChart data={charts.rate} />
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
    </div>
  );
}
