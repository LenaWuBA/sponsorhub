"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { Button, Select } from "@/components/ui";

/** Agreement list filters: sponsor, Agreement Start Year, status, level. */
export function AgreementFilters({
  sponsors,
  years,
}: {
  sponsors: { id: string; name: string }[];
  years: number[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  const setParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    startTransition(() => router.push(`/agreements?${params.toString()}`));
  };

  const hasFilters = ["sponsorId", "year", "status", "level"].some((k) => searchParams.get(k));

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div>
        <label htmlFor="agf-sponsor" className="mb-1 block text-xs font-medium text-slate-600">Sponsor</label>
        <Select id="agf-sponsor" className="w-48" value={searchParams.get("sponsorId") ?? ""} onChange={(e) => setParam("sponsorId", e.target.value)} disabled={pending}>
          <option value="">All sponsors</option>
          {sponsors.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </Select>
      </div>
      <div>
        <label htmlFor="agf-year" className="mb-1 block text-xs font-medium text-slate-600">Agreement Start Year</label>
        <Select id="agf-year" className="w-36" value={searchParams.get("year") ?? ""} onChange={(e) => setParam("year", e.target.value)} disabled={pending}>
          <option value="">All years</option>
          {years.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </Select>
      </div>
      <div>
        <label htmlFor="agf-status" className="mb-1 block text-xs font-medium text-slate-600">Status</label>
        <Select id="agf-status" className="w-36" value={searchParams.get("status") ?? ""} onChange={(e) => setParam("status", e.target.value)} disabled={pending}>
          <option value="">All statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="ACTIVE">Active</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </Select>
      </div>
      <div>
        <label htmlFor="agf-level" className="mb-1 block text-xs font-medium text-slate-600">Level</label>
        <Select id="agf-level" className="w-36" value={searchParams.get("level") ?? ""} onChange={(e) => setParam("level", e.target.value)} disabled={pending}>
          <option value="">All levels</option>
          <option value="PLATINUM">Platinum</option>
          <option value="GOLD">Gold</option>
          <option value="SILVER">Silver</option>
          <option value="BRONZE">Bronze</option>
        </Select>
      </div>
      {hasFilters ? (
        <Button variant="secondary" onClick={() => startTransition(() => router.push("/agreements"))} disabled={pending}>
          Clear Filters
        </Button>
      ) : null}
    </div>
  );
}
