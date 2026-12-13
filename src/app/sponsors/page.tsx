import { listSponsors } from "@/lib/services/sponsors";
import { SponsorRowActions } from "@/components/sponsors/SponsorRowActions";
import {
  Avatar,
  Card,
  EmptyState,
  LinkButton,
  PageHeader,
  Table,
  Td,
  Th,
} from "@/components/ui";
import { SearchInput } from "@/components/SearchInput";

export const dynamic = "force-dynamic";

export default async function SponsorsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const sponsors = await listSponsors(q ? { q } : {});

  return (
    <div>
      <PageHeader
        title="Sponsors"
        description="Organizations that sponsor your program, with their agreements and fulfillment overview."
        actions={<LinkButton href="/sponsors/new">New Sponsor</LinkButton>}
      />

      <Card>
        <div className="border-b border-slate-200 p-4">
          <SearchInput
            placeholder="Search by sponsor name or industry…"
            paramName="q"
            defaultValue={q ?? ""}
          />
        </div>

        {sponsors.length === 0 ? (
          <EmptyState
            title={q ? "No sponsors match your search" : "No sponsors yet"}
            description={
              q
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
      </Card>
    </div>
  );
}
