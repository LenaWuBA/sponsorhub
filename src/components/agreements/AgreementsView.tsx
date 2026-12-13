"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { AgreementRowActions } from "@/components/agreements/AgreementRowActions";
import {
  AgreementStatusBadge,
  Button,
  Card,
  EmptyState,
  LevelBadge,
  LinkButton,
  PageHeader,
  ProgressBar,
  Select,
  Table,
  Td,
  Th,
} from "@/components/ui";
import { useClientFetch } from "@/lib/use-client-fetch";
import type { AgreementListItem } from "@/lib/services/agreements";
import { formatCurrency, formatDate, formatPercent, formatQuantity } from "@/lib/format";

export interface AgreementFiltersState {
  sponsorId: string;
  year: string;
  status: string;
  level: string;
}

/**
 * Client-owned agreements list. Filter changes fetch /api/agreements
 * directly (no full server re-render); the header, filter controls, and
 * table shell stay mounted. Rows update in place with a lightweight
 * updating indicator; URL state is preserved via history.replaceState.
 */
export function AgreementsView({
  initialAgreements,
  sponsors,
  years,
  initialFilters,
}: {
  initialAgreements: AgreementListItem[];
  sponsors: { id: string; name: string }[];
  years: number[];
  initialFilters: AgreementFiltersState;
}) {
  const [filters, setFilters] = useState<AgreementFiltersState>(initialFilters);

  const buildUrl = useCallback((f: { [k: string]: string | number }) => {
    const params = new URLSearchParams();
    if (f.sponsorId) params.set("sponsorId", String(f.sponsorId));
    if (f.year) params.set("year", String(f.year));
    if (f.status) params.set("status", String(f.status));
    if (f.level) params.set("level", String(f.level));
    const qs = params.toString();
    return `/api/agreements${qs ? `?${qs}` : ""}`;
  }, []);
  const { data, updating, run } = useClientFetch<AgreementListItem[]>(buildUrl);

  const agreements = data ?? initialAgreements;

  const changeFilter = (updates: Partial<AgreementFiltersState>) => {
    const next = { ...filters, ...updates };
    setFilters(next);
    const params = new URLSearchParams();
    if (next.sponsorId) params.set("sponsorId", next.sponsorId);
    if (next.year) params.set("year", next.year);
    if (next.status) params.set("status", next.status);
    if (next.level) params.set("level", next.level);
    const qs = params.toString();
    window.history.replaceState(null, "", `/agreements${qs ? `?${qs}` : ""}`);
    void run({ sponsorId: next.sponsorId, year: next.year, status: next.status, level: next.level });
  };

  const hasFilters = Boolean(filters.sponsorId || filters.year || filters.status || filters.level);
  const dimClass = updating ? "opacity-60 transition-opacity duration-150" : "";

  return (
    <div>
      <PageHeader
        title="Agreements"
        description="Sponsorship agreements with committed benefits and fulfillment progress."
        actions={<LinkButton href="/agreements/new">New Agreement</LinkButton>}
      />

      <Card>
        <div className="border-b border-slate-200 p-4">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label htmlFor="agf-sponsor" className="mb-1 block text-xs font-medium text-slate-600">Sponsor</label>
              <Select id="agf-sponsor" className="w-48" value={filters.sponsorId} onChange={(e) => changeFilter({ sponsorId: e.target.value })}>
                <option value="">All sponsors</option>
                {sponsors.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <label htmlFor="agf-year" className="mb-1 block text-xs font-medium text-slate-600">Agreement Start Year</label>
              <Select id="agf-year" className="w-36" value={filters.year} onChange={(e) => changeFilter({ year: e.target.value })}>
                <option value="">All years</option>
                {years.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </Select>
            </div>
            <div>
              <label htmlFor="agf-status" className="mb-1 block text-xs font-medium text-slate-600">Status</label>
              <Select id="agf-status" className="w-36" value={filters.status} onChange={(e) => changeFilter({ status: e.target.value })}>
                <option value="">All statuses</option>
                <option value="DRAFT">Draft</option>
                <option value="ACTIVE">Active</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
              </Select>
            </div>
            <div>
              <label htmlFor="agf-level" className="mb-1 block text-xs font-medium text-slate-600">Level</label>
              <Select id="agf-level" className="w-36" value={filters.level} onChange={(e) => changeFilter({ level: e.target.value })}>
                <option value="">All levels</option>
                <option value="PLATINUM">Platinum</option>
                <option value="GOLD">Gold</option>
                <option value="SILVER">Silver</option>
                <option value="BRONZE">Bronze</option>
              </Select>
            </div>
            {hasFilters ? (
              <Button variant="secondary" onClick={() => changeFilter({ sponsorId: "", year: "", status: "", level: "" })}>
                Clear Filters
              </Button>
            ) : null}
          </div>
        </div>

        <div className={dimClass}>
          {updating ? (
            <div aria-live="polite" className="px-4 pt-3 text-xs text-slate-500">Updating list…</div>
          ) : null}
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
        </div>
      </Card>
    </div>
  );
}
