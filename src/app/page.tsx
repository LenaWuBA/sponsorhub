import { getDashboard } from "@/lib/services/dashboard";
import { listAgreementStartYears } from "@/lib/services/agreements";
import { listSponsors } from "@/lib/services/sponsors";
import { DashboardView } from "@/components/dashboard/DashboardView";

interface DashboardProps {
  searchParams: Promise<{ sponsorId?: string; year?: string }>;
}

/**
 * Server wrapper: renders the dashboard once with initial data and filter
 * options. Filter changes are handled client-side by DashboardView (direct
 * /api/dashboard fetches with cancellation) — this component does not
 * re-render on filter changes.
 */
export default async function DashboardPage({ searchParams }: DashboardProps) {
  const params = await searchParams;
  const filters = {
    ...(params.sponsorId ? { sponsorId: params.sponsorId } : {}),
    ...(params.year ? { year: Number(params.year) } : {}),
  };

  const [dash, sponsors, years] = await Promise.all([
    getDashboard(filters),
    listSponsors({}),
    listAgreementStartYears(),
  ]);

  return (
    <DashboardView
      initialData={dash}
      sponsors={sponsors.map((s) => ({ id: s.id, name: s.name }))}
      years={years}
    />
  );
}
