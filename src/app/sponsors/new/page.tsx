import { SponsorForm } from "@/components/sponsors/SponsorForm";
import { Card, PageHeader } from "@/components/ui";

export default function NewSponsorPage() {
  return (
    <div>
      <PageHeader
        title="New Sponsor"
        description="Add an organization that sponsors your program. Fields marked * are required."
      />
      <Card className="p-6">
        <SponsorForm />
      </Card>
    </div>
  );
}
