"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toasts";
import { apiFetch } from "@/lib/client";
import { bumpDataVersion } from "@/lib/data-version"

/** Row actions for an agreement: Details, Edit, Delete (restricted by benefits). */
export function AgreementRowActions({
  agreement,
}: {
  agreement: { id: string; title: string; benefitCount: number };
}) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);

  const confirmDelete = async () => {
    await apiFetch(`/api/agreements/${agreement.id}`, { method: "DELETE" });
    toast("success", `Agreement "${agreement.title}" deleted.`);
    bumpDataVersion();
    router.refresh();
  };

  return (
    <div className="flex items-center justify-end gap-1">
      <Link
        href={`/agreements/${agreement.id}`}
        className="rounded px-2 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50"
      >
        Details
      </Link>
      <Link
        href={`/agreements/${agreement.id}/edit`}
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
        title="Delete agreement"
        message={
          agreement.benefitCount > 0
            ? `You are about to delete "${agreement.title}". This agreement has ${agreement.benefitCount} committed benefit(s); deletion will be rejected by the server until those benefits are removed.`
            : `You are about to permanently delete "${agreement.title}". This cannot be undone.`
        }
      />
    </div>
  );
}
