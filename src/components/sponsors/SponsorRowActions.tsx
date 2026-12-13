"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toasts";
import { apiFetch } from "@/lib/client";
import { bumpDataVersion } from "@/lib/data-version"

/** Row actions for a sponsor: View Profile, Edit, Delete (restrictive). */
export function SponsorRowActions({
  sponsor,
  hasAgreements,
}: {
  sponsor: { id: string; name: string; agreementCount: number };
  hasAgreements?: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);

  const confirmDelete = async () => {
    await apiFetch(`/api/sponsors/${sponsor.id}`, { method: "DELETE" });
    toast("success", `Sponsor "${sponsor.name}" deleted.`);
    bumpDataVersion();
    router.refresh();
  };

  return (
    <div className="flex items-center justify-end gap-1">
      <Link
        href={`/sponsors/${sponsor.id}`}
        className="rounded px-2 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50"
      >
        View Profile
      </Link>
      <Link
        href={`/sponsors/${sponsor.id}/edit`}
        className="rounded px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
      >
        Edit
      </Link>
      <Button variant="ghost" className="px-2 py-1 text-xs text-red-700" onClick={() => setOpen(true)}>
        Delete
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={confirmDelete}
        title="Delete sponsor"
        message={
          hasAgreements
            ? `You are about to delete "${sponsor.name}". This sponsor has ${sponsor.agreementCount} related agreement(s); deletion will be rejected by the server until those agreements are removed.`
            : `You are about to permanently delete "${sponsor.name}". This cannot be undone.`
        }
      />
    </div>
  );
}
