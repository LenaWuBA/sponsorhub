import { notFound } from "next/navigation";
import { getAgreementDetail } from "@/lib/services/agreements";
import { listSponsors } from "@/lib/services/sponsors";
import { AgreementForm } from "@/components/agreements/AgreementForm";
import { Card, PageHeader } from "@/components/ui";

export default async function EditAgreementPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let agreement;
  try {
    agreement = await getAgreementDetail(id);
  } catch {
    notFound();
  }
  const sponsors = await listSponsors({});

  return (
    <div>
      <PageHeader title="Edit Agreement" description={`Update ${agreement.title}.`} />
      <Card className="p-6">
        <AgreementForm
          sponsors={sponsors.map((s) => ({ id: s.id, name: s.name }))}
          initial={{
            id: agreement.id,
            sponsorId: agreement.sponsorId,
            title: agreement.title,
            level: agreement.level,
            amount: agreement.amount,
            startDate: agreement.startDate,
            endDate: agreement.endDate,
            status: agreement.status,
            notes: agreement.notes ?? "",
          }}
        />
      </Card>
    </div>
  );
}
