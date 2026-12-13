"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SponsorRowActions } from "@/components/sponsors/SponsorRowActions";
import {
  Avatar,
  Card,
  EmptyState,
  LinkButton,
  PageHeader,
  Input,
  Table,
  Td,
  Th,
} from "@/components/ui";
import { useClientFetch } from "@/lib/use-client-fetch";
import type { SponsorListItem } from "@/lib/services/sponsors";
import { useDataVersion } from "@/lib/data-version";

/**
 * Client-owned sponsors list with debounced search. Keystrokes update local
 * state instantly; after a 350 ms pause a single /api/sponsors?q= fetch runs
 * (abort-protected, superseded responses discarded). No navigation, no
 * server re-render, no filter-option refetching; URL state preserved via
 * history.replaceState. Refetches after CRUD mutations via the data-version
 * signal.
 */
export function SponsorsView({
  initialSponsors,
  initialQuery,
}: {
  initialSponsors: SponsorListItem[];
  initialQuery: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const buildUrl = useCallback((f: { [k: string]: string | number }) => {
    const qs = f.q ? `?q=${encodeURIComponent(String(f.q))}` : "";
    return `/api/sponsors${qs}`;
  }, []);
  const { data, updating, run } = useClientFetch<SponsorListItem[]>(buildUrl);
  const sponsors = data ?? initialSponsors;
  const dataVersion = useDataVersion();

  const onSearch = (next: string) => {
    setQuery(next);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      window.history.replaceState(null, "", next ? `/sponsors?q=${encodeURIComponent(next)}` : "/sponsors");
      run({ q: next });
    }, 350);
  };

  // Refetch immediately (no debounce) when business data changes.
  useEffect(() => {
    if (dataVersion > 0) run({ q: query });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataVersion]);

  const searching = updating;
  const dimClass = updating ? "opacity-60 transition-opacity duration-150" : "";

  return (
    <div>
      <PageHeader
        title="Sponsors"
        description="Organizations that sponsor your program, with their agreements and fulfillment overview."
        actions={<LinkButton href="/sponsors/new">New Sponsor</LinkButton>}
      />

      <Card>
        <div className="border-b border-slate-200 p-4">
          <div className="relative max-w-md">
            <svg
              className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 10a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <Input
              type="search"
              aria-label="Search sponsors"
              placeholder="Search by sponsor name or industry…"
              value={query}
              onChange={(e) => onSearch(e.target.value)}
              className="pl-9"
            />
            {searching ? (
              <span aria-live="polite" className="absolute right-3 top-2.5 text-xs text-slate-400">
                Searching…
              </span>
            ) : null}
          </div>
        </div>

        <div className={dimClass}>
          {sponsors.length === 0 ? (
            <EmptyState
              title={query ? "No sponsors match your search" : "No sponsors yet"}
              description={
                query
                  ? "Try a different name or industry term, or clear the search."
                  : "Create your first sponsor to start tracking agreements and benefits."
              }
              action={<LinkButton href="/sponsors/new">New Sponsor</LinkButton>}
            />
          ) : (
            <Table
              head={
                <>
                  <Th>Sponsor</Th>
                  <Th>Industry</Th>
                  <Th>Contact</Th>
                  <Th className="text-right">Agreements</Th>
                  <Th className="text-right">Actions</Th>
                </>
              }
            >
              {sponsors.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <Td>
                    <div className="flex items-center gap-3">
                      <Avatar name={s.name} />
                      <div>
                        <LinkButton href={`/sponsors/${s.id}`} variant="ghost" className="p-0 font-semibold text-slate-900">
                          {s.name}
                        </LinkButton>
                        {s.website ? (
                          <span className="block text-xs text-slate-500">{s.website}</span>
                        ) : null}
                      </div>
                    </div>
                  </Td>
                  <Td>{s.industry}</Td>
                  <Td>
                    {s.contactName ? (
                      <>
                        <span className="text-slate-900">{s.contactName}</span>
                        {s.contactEmail ? (
                          <span className="block text-xs text-slate-500">{s.contactEmail}</span>
                        ) : null}
                      </>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </Td>
                  <Td className="text-right">{s.agreementCount}</Td>
                  <Td>
                    <SponsorRowActions
                      sponsor={{ id: s.id, name: s.name, agreementCount: s.agreementCount }}
                    />
                  </Td>
                </tr>
              ))}
            </Table>
          )}
        </div>
      </Card>
    </div>
  );
}
