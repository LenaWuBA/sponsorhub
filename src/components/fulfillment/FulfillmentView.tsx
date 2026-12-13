"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { RecordDeliveryButton } from "@/components/fulfillment/RecordDeliveryButton";
import { DeliveryRowActions } from "@/components/fulfillment/DeliveryModals";
import {
  Button,
  Card,
  EmptyState,
  LinkButton,
  PageHeader,
  Select,
  Table,
  Td,
  Th,
} from "@/components/ui";
import { apiFetch } from "@/lib/client";
import { useDataVersion } from "@/lib/data-version";
import { useClientFetch } from "@/lib/use-client-fetch";
import type { DeliverableBenefit } from "@/components/fulfillment/RecordDeliveryModal";
import type { DeliveryRecordSummary } from "@/lib/services/shared";
import { formatDate, formatQuantity, UNIT_TYPE_LABELS } from "@/lib/format";

export interface AgreementOption {
  id: string;
  title: string;
  sponsorId: string;
  sponsorName: string;
  status: string;
}

export interface BenefitMeta {
  committedUnits: number;
  deliveredUnits: number;
  remainingUnits: number;
  unitType: string;
}

interface FulfillmentFiltersState {
  sponsorId: string;
  agreementId: string;
  benefitId: string;
}

/**
 * Client-owned fulfillment list with dependent filters
 * (Sponsor -> Agreement -> Benefit). Options are derived from a single
 * agreements snapshot plus an in-memory per-agreement benefits cache, so
 * changing a parent filter never refetches unchanged option lists. Parent
 * changes reset incompatible child selections. Fetches use the same
 * abort/stale-response protection as the dashboard; data refetches after
 * CRUD mutations via the data-version signal.
 */
export function FulfillmentView({
  initialDeliveries,
  agreements,
  sponsors,
  initialDeliverable,
  initialBenefitMeta,
  initialFilters,
}: {
  initialDeliveries: DeliveryRecordSummary[];
  agreements: AgreementOption[];
  sponsors: { id: string; name: string }[];
  initialDeliverable: DeliverableBenefit[];
  initialBenefitMeta: Record<string, BenefitMeta>;
  initialFilters: FulfillmentFiltersState;
}) {
  const [filters, setFilters] = useState<FulfillmentFiltersState>(initialFilters);
  const [deliverable, setDeliverable] = useState<DeliverableBenefit[]>(initialDeliverable);
  const [benefitMeta, setBenefitMeta] = useState<Record<string, BenefitMeta>>(initialBenefitMeta);
  const benefitsCacheRef = useRef<Map<string, BenefitProgressRow[]>>(new Map());
  const scopeKeyRef = useRef<string>("");

  const buildUrl = useCallback((f: { [k: string]: string | number }) => {
    const params = new URLSearchParams();
    if (f.sponsorId) params.set("sponsorId", String(f.sponsorId));
    if (f.agreementId) params.set("agreementId", String(f.agreementId));
    if (f.benefitId) params.set("benefitId", String(f.benefitId));
    const qs = params.toString();
    return `/api/fulfillments${qs ? `?${qs}` : ""}`;
  }, []);
  const { data, updating, run } = useClientFetch<DeliveryRecordSummary[]>(buildUrl);
  const deliveries = data ?? initialDeliveries;

  // Dependent option lists follow the active filters entirely in memory
  // (no request): agreements narrow by sponsor, benefits narrow by agreement.
  const agreementOptions = filters.sponsorId
    ? agreements.filter((a) => a.sponsorId === filters.sponsorId)
    : agreements;
  const selectedAgreement = agreements.find((a) => a.id === filters.agreementId);
  const benefitsForAgreement = filters.agreementId ? benefitsCacheRef.current.get(filters.agreementId) : undefined;

  // Scope = the confirmed agreements whose benefits power both the benefit
  // dropdown and the Record Delivery modal. Only this scope is fetched
  // (parallel, cached per agreement; a single agreement when selected).
  // Re-runs when the scope changes or when a CRUD mutation bumps the data
  // version (cache cleared so mutated capacity is never stale).
  const scopeKey = filters.agreementId
    ? `a:${filters.agreementId}`
    : `s:${filters.sponsorId}`;
  const dataVersion = useDataVersion();
  const isFirstScopeRun = useRef(true);

  useEffect(() => {
    if (isFirstScopeRun.current) {
      isFirstScopeRun.current = false;
      scopeKeyRef.current = scopeKey;
      return;
    }
    scopeKeyRef.current = scopeKey;
    benefitsCacheRef.current.clear();

    const scopeAgreements = filters.agreementId
      ? agreements.filter((a) => a.id === filters.agreementId && (a.status === "ACTIVE" || a.status === "COMPLETED"))
      : agreements.filter(
          (a) =>
            (filters.sponsorId ? a.sponsorId === filters.sponsorId : true) &&
            (a.status === "ACTIVE" || a.status === "COMPLETED")
        );

    let cancelled = false;
    void Promise.all(
      scopeAgreements.map(async (a) => {
        const cached = benefitsCacheRef.current.get(a.id);
        if (cached) return cached;
        const rows = await apiFetch<BenefitProgressRow[]>(`/api/agreements/${a.id}/benefits`);
        benefitsCacheRef.current.set(a.id, rows);
        return rows;
      })
    ).then((lists) => {
      if (cancelled) return;
      const allRows = lists.flat();
      const meta: Record<string, BenefitMeta> = {};
      for (const row of allRows) {
        meta[row.id] = {
          committedUnits: row.committedUnits,
          deliveredUnits: row.deliveredUnits,
          remainingUnits: row.remainingUnits,
          unitType: row.unitType,
        };
      }
      setBenefitMeta(meta);
      const byAgreement = new Map(scopeAgreements.map((a) => [a.id, a]));
      setDeliverable(
        allRows
          .filter((row) => row.remainingUnits > 0)
          .map((row) => {
            const a = byAgreement.get(row.agreementId);
            return {
              id: row.id,
              name: row.name,
              committedUnits: row.committedUnits,
              deliveredUnits: row.deliveredUnits,
              remainingUnits: row.remainingUnits,
              unitType: row.unitType,
              group: `${a?.sponsorName ?? "Sponsor"} — ${a?.title ?? "Agreement"}`,
            };
          })
      );
    }).catch((err) => console.error(err));

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopeKey, dataVersion]);

  const changeFilter = (updates: Partial<FulfillmentFiltersState>) => {
    // Parent changes reset incompatible child selections.
    const next: FulfillmentFiltersState = {
      sponsorId: updates.sponsorId !== undefined ? updates.sponsorId : filters.sponsorId,
      agreementId: updates.agreementId !== undefined ? updates.agreementId : filters.agreementId,
      benefitId: updates.benefitId !== undefined ? updates.benefitId : filters.benefitId,
    };
    if (updates.sponsorId !== undefined && updates.sponsorId !== filters.sponsorId) {
      next.agreementId = "";
      next.benefitId = "";
    }
    if (updates.agreementId !== undefined && updates.agreementId !== filters.agreementId) {
      next.benefitId = "";
    }
    setFilters(next);
    const params = new URLSearchParams();
    if (next.sponsorId) params.set("sponsorId", next.sponsorId);
    if (next.agreementId) params.set("agreementId", next.agreementId);
    if (next.benefitId) params.set("benefitId", next.benefitId);
    const qs = params.toString();
    window.history.replaceState(null, "", `/fulfillment${qs ? `?${qs}` : ""}`);
    run({ sponsorId: next.sponsorId, agreementId: next.agreementId, benefitId: next.benefitId });
  };

  const hasFilters = Boolean(filters.sponsorId || filters.agreementId || filters.benefitId);
  const dimClass = updating ? "opacity-60 transition-opacity duration-150" : "";

  return (
    <div>
      <PageHeader
        title="Fulfillment"
        description="Record and manage actual benefit deliveries across all sponsors and agreements."
        actions={
          <RecordDeliveryButton
            key={scopeKey}
            benefits={deliverable}
            initialBenefitId={filters.benefitId}
            disabled={deliverable.length === 0}
            disabledReason={
              filters.agreementId && !selectedAgreement
                ? "Deliveries are only available for confirmed (active or completed) agreements."
                : "No eligible benefits with remaining capacity under the current filters."
            }
          />
        }
      />

      {filters.agreementId && !selectedAgreement ? (
        <p className="mb-4 rounded-md border border-orange-200 bg-orange-50 px-4 py-2 text-sm text-orange-800">
          New deliveries can only be recorded for active or completed agreements. Draft and
          cancelled agreements cannot receive delivery records.
        </p>
      ) : null}

      <Card>
        <div className="border-b border-slate-200 p-4">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label htmlFor="ff-sponsor" className="mb-1 block text-xs font-medium text-slate-600">Sponsor</label>
              <Select
                id="ff-sponsor"
                className="w-44"
                value={filters.sponsorId}
                onChange={(e) => changeFilter({ sponsorId: e.target.value })}
              >
                <option value="">All sponsors</option>
                {sponsors.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <label htmlFor="ff-agreement" className="mb-1 block text-xs font-medium text-slate-600">Agreement</label>
              <Select
                id="ff-agreement"
                className="w-56"
                value={filters.agreementId}
                onChange={(e) => changeFilter({ agreementId: e.target.value })}
              >
                <option value="">All agreements</option>
                {agreementOptions.map((a) => (
                  <option key={a.id} value={a.id}>{a.title}</option>
                ))}
              </Select>
            </div>
            <div>
              <label htmlFor="ff-benefit" className="mb-1 block text-xs font-medium text-slate-600">Benefit</label>
              <Select
                id="ff-benefit"
                className="w-56"
                value={filters.benefitId}
                onChange={(e) => changeFilter({ benefitId: e.target.value })}
                disabled={!filters.agreementId}
              >
                <option value="">All benefits</option>
                {(benefitsForAgreement ?? []).map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </Select>
            </div>
            {hasFilters ? (
              <Button variant="secondary" onClick={() => changeFilter({ sponsorId: "", agreementId: "", benefitId: "" })}>
                Clear Filters
              </Button>
            ) : null}
          </div>
        </div>

        <div className={dimClass}>
          {updating ? (
            <div aria-live="polite" className="px-4 pt-3 text-xs text-slate-500">Updating list…</div>
          ) : null}
          {deliveries.length === 0 ? (
            <EmptyState
              title="No delivery records"
              description={hasFilters ? "No deliveries match the current filters." : "Record a delivery to start tracking fulfillment."}
              action={<LinkButton href="/agreements" variant="secondary">Browse Agreements</LinkButton>}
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
                const meta = benefitMeta[d.benefitId];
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
        </div>
      </Card>
    </div>
  );
}

interface BenefitProgressRow {
  id: string;
  agreementId: string;
  name: string;
  committedUnits: number;
  deliveredUnits: number;
  remainingUnits: number;
  unitType: string;
}
