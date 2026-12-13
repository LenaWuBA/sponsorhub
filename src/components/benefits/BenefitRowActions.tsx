"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { BenefitModal, type BenefitModalData } from "@/components/benefits/BenefitModal";
import { useToast } from "@/components/Toasts";
import { apiFetch } from "@/lib/client";
import { bumpDataVersion } from "@/lib/data-version"

/**
 * Edit/Delete actions for a committed benefit. Deletion is blocked by the
 * server when fulfillment records exist; the conflict message is shown.
 */
export function BenefitRowActions({
  agreement,
  benefit,
}: {
  agreement: { id: string; startDate: string; endDate: string };
  benefit: BenefitModalData & { deliveredUnits: number; fulfillmentCount: number };
}) {
  const router = useRouter();
  const toast = useToast();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const confirmDelete = async () => {
    await apiFetch(`/api/benefits/${benefit.id}`, { method: "DELETE" });
    toast("success", "Benefit deleted.");
    bumpDataVersion();
    router.refresh();
  };

  return (
    <div className="flex items-center justify-end gap-1">
      <Button variant="ghost" className="px-2 py-1 text-xs" onClick={() => setEditOpen(true)}>
        Edit
      </Button>
      <Button variant="ghost" className="px-2 py-1 text-xs text-red-700" onClick={() => setDeleteOpen(true)}>
        Delete
      </Button>

      <BenefitModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        agreement={agreement}
        benefit={benefit}
      />
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={confirmDelete}
        title="Delete benefit"
        message={
          benefit.fulfillmentCount > 0
            ? `"${benefit.name}" has ${benefit.fulfillmentCount} fulfillment record(s); deletion will be rejected by the server until those records are removed.`
            : `You are about to permanently delete the committed benefit "${benefit.name}". This cannot be undone.`
        }
      />
    </div>
  );
}
