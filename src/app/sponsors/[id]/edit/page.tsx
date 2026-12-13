import { notFound } from "next/navigation";
import { getSponsorDetail } from "@/lib/services/sponsors";
import { SponsorForm } from "@/components/sponsors/SponsorForm";
import { Card, PageHeader } from "@/components/ui";

export default async function EditSponsorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let sponsor;
  try {
    sponsor = await getSponsorDetail(id);
  } catch {
    notFound();
  }

  return (
    <div>
      <PageHeader
        title="Edit Sponsor"
        description={`Update the record for ${sponsor.name}.`}
      />
      <Card className="p-6">
        <SponsorForm
          initial={{
            id: sponsor.id,
            name: sponsor.name,
            industry: sponsor.industry,
            website: sponsor.website ?? "",
            contactName: sponsor.contactName ?? "",
            contactEmail: sponsor.contactEmail ?? "",
          }}
        />
      </Card>
    </div>
  );
}
