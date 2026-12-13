"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { Button, Select } from "@/components/ui";

/**
 * Dashboard filters (Sponsor + Agreement Start Year) with URL-based state.
 * Changing a filter navigates to the same page with updated search params;
 * the server-rendered dashboard then re-fetches from the dashboard service.
 */
export function DashboardFilters({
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
    startTransition(() => router.push(`/?${params.toString()}`));
  };

  const hasFilters = searchParams.get("sponsorId") || searchParams.get("year");

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div>
        <label htmlFor="filter-sponsor" className="mb-1 block text-xs font-medium text-slate-600">
          Sponsor
        </label>
        <Select
          id="filter-sponsor"
          value={searchParams.get("sponsorId") ?? ""}
          onChange={(e) => setParam("sponsorId", e.target.value)}
          className="w-52"
          disabled={pending}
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
          value={searchParams.get("year") ?? ""}
          onChange={(e) => setParam("year", e.target.value)}
          className="w-40"
          disabled={pending}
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
        <Button
          variant="secondary"
          onClick={() => startTransition(() => router.push("/"))}
          disabled={pending}
        >
          Clear Filters
        </Button>
      ) : null}
    </div>
  );
}
