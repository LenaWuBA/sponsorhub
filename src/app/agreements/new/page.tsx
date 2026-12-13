import { listSponsors } from "@/lib/services/sponsors";
import { AgreementForm } from "@/components/agreements/AgreementForm";
import { Card, PageHeader } from "@/components/ui";

export default async function NewAgreementPage({
  searchParams,
}: {
  searchParams: Promise<{ sponsorId?: string }>;
}) {
  const { sponsorId } = await searchParams;
  const sponsors = await listSponsors({});

  return (
    <div>
      <PageHeader
        title="New Agreement"
        description="After creating the agreement, you can add committed benefits on the details page."
      />
      <Card className="p-6">
        <AgreementForm sponsors={sponsors.map((s) => ({ id: s.id, name: s.name }))} initial={sponsorId ? { sponsorId } : undefined} />
      </Card>
    </div>
  );
}
