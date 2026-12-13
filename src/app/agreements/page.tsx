import { listAgreements, listAgreementStartYears } from "@/lib/services/agreements";
import { listSponsors } from "@/lib/services/sponsors";
import { AgreementsView } from "@/components/agreements/AgreementsView";

export const dynamic = "force-dynamic";

/**
 * Server wrapper: renders the agreements list once with initial data and
 * filter options (sponsors, years). Filter changes are handled client-side
 * by AgreementsView (direct /api/agreements fetches with cancellation).
 */
export default async function AgreementsPage({
  searchParams,
}: {
  searchParams: Promise<{ sponsorId?: string; year?: string; status?: string; level?: string }>;
}) {
  const sp = await searchParams;
  const filters = {
    ...(sp.sponsorId ? { sponsorId: sp.sponsorId } : {}),
    ...(sp.year ? { year: Number(sp.year) } : {}),
    ...(sp.status ? { status: sp.status as "DRAFT" | "ACTIVE" | "COMPLETED" | "CANCELLED" } : {}),
    ...(sp.level ? { level: sp.level as "PLATINUM" | "GOLD" | "SILVER" | "BRONZE" } : {}),
  };

  const [agreements, sponsors, years] = await Promise.all([
    listAgreements(filters),
    listSponsors({}),
    listAgreementStartYears(),
  ]);

  return (
    <AgreementsView
      key={`${sp.sponsorId ?? ""}-${sp.year ?? ""}-${sp.status ?? ""}-${sp.level ?? ""}`}
      initialAgreements={agreements}
      sponsors={sponsors.map((s) => ({ id: s.id, name: s.name }))}
      years={years}
      initialFilters={{
        sponsorId: sp.sponsorId ?? "",
        year: sp.year ?? "",
        status: sp.status ?? "",
        level: sp.level ?? "",
      }}
    />
  );
}
