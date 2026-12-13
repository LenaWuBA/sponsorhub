import { listSponsors } from "@/lib/services/sponsors";
import { SponsorsView } from "@/components/sponsors/SponsorsView";

export const dynamic = "force-dynamic";

/**
 * Server wrapper: renders the sponsors list once with initial data. Search
 * is handled client-side by SponsorsView (debounced /api/sponsors?q=
 * fetches with cancellation); fresh options/data come from server renders
 * on navigation and data-version refetches after mutations.
 */
export default async function SponsorsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const sponsors = await listSponsors(q ? { q } : {});

  return <SponsorsView key={q ?? ""} initialSponsors={sponsors} initialQuery={q ?? ""} />;
}
