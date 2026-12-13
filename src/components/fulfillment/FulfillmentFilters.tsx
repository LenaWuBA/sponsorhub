"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { Button, Select } from "@/components/ui";

/**
 * Dependent fulfillment filters: Sponsor -> Agreement -> Benefit.
 * Selecting a sponsor limits the agreement options; selecting an agreement
 * limits the benefit options. State lives in the URL.
 */
export function FulfillmentFilters({
  sponsors,
  agreements,
  benefits,
}: {
  sponsors: { id: string; name: string }[];
  agreements: { id: string; title: string }[];
  benefits: { id: string; name: string }[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  const setParams = (updates: Record<string, string>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v) params.set(k, v);
      else params.delete(k);
    }
    startTransition(() => router.push(`/fulfillment?${params.toString()}`));
  };

  const hasFilters = ["sponsorId", "agreementId", "benefitId"].some((k) => searchParams.get(k));

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div>
        <label htmlFor="ff-sponsor" className="mb-1 block text-xs font-medium text-slate-600">Sponsor</label>
        <Select
          id="ff-sponsor"
          className="w-44"
          value={searchParams.get("sponsorId") ?? ""}
          onChange={(e) => setParams({ sponsorId: e.target.value, agreementId: "", benefitId: "" })}
          disabled={pending}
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
          value={searchParams.get("agreementId") ?? ""}
          onChange={(e) => setParams({ agreementId: e.target.value, benefitId: "" })}
          disabled={pending}
        >
          <option value="">All agreements</option>
          {agreements.map((a) => (
            <option key={a.id} value={a.id}>{a.title}</option>
          ))}
        </Select>
      </div>
      <div>
        <label htmlFor="ff-benefit" className="mb-1 block text-xs font-medium text-slate-600">Benefit</label>
        <Select
          id="ff-benefit"
          className="w-56"
          value={searchParams.get("benefitId") ?? ""}
          onChange={(e) => setParams({ benefitId: e.target.value })}
          disabled={pending || agreements.length === 0}
        >
          <option value="">All benefits</option>
          {benefits.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </Select>
      </div>
      {hasFilters ? (
        <Button variant="secondary" onClick={() => startTransition(() => router.push("/fulfillment"))} disabled={pending}>
          Clear Filters
        </Button>
      ) : null}
    </div>
  );
}
