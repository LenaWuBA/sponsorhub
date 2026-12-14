"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Field, FormError, Input, Textarea } from "@/components/ui";
import { Modal } from "@/components/Modal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toasts";
import { apiFetch, ClientApiError } from "@/lib/client";
import { bumpDataVersion } from "@/lib/data-version";
import { formatQuantity, todayDateString } from "@/lib/format";

export interface EditableDelivery {
  id: string;
  benefitId: string;
  benefitName: string;
  deliveredUnits: number;
  deliveryDate: string;
  notes: string | null;
  committedUnits: number;
  benefitDeliveredTotal: number;
}

/** Edit delivery modal: shows existing quantity and available capacity; benefit link is immutable. */
export function DeliveryEditModal({
  open,
  onClose,
  delivery,
}: {
  open: boolean;
  onClose: () => void;
  delivery: EditableDelivery;
}) {
  const router = useRouter();
  const toast = useToast();
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const deliveredByOthers = delivery.benefitDeliveredTotal - delivery.deliveredUnits;
  const maxForRecord = delivery.committedUnits - deliveredByOthers;

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPending(true);
    setFormError(undefined);
    setFieldErrors({});
    const form = new FormData(e.currentTarget);
    try {
      await apiFetch(`/api/fulfillments/${delivery.id}`, {
        method: "PATCH",
        body: {
          deliveredUnits: Number(form.get("deliveredUnits")),
          deliveryDate: String(form.get("deliveryDate") ?? ""),
          notes: String(form.get("notes") ?? ""),
        },
      });
      toast("success", "Delivery record updated.");
      onClose();
      bumpDataVersion();
      router.refresh();
    } catch (err) {
      if (err instanceof ClientApiError) {
        setFormError(err.message);
        setFieldErrors(err.fieldErrors ?? {});
      } else {
        setFormError("Something went wrong. Please try again.");
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Edit Delivery Record">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <FormError message={formError} />
        <div className="rounded-md bg-slate-50 p-3 text-xs text-slate-600">
          <p className="font-medium text-slate-900">{delivery.benefitName}</p>
          <p className="mt-1">
            Committed: {formatQuantity(delivery.committedUnits)} · Delivered by other records:{" "}
            {formatQuantity(deliveredByOthers)} · Maximum allowed for this record:{" "}
            <span className="font-semibold text-slate-900">{formatQuantity(maxForRecord)}</span>
          </p>
          <p className="mt-1 text-slate-400">The related benefit cannot be changed on an existing delivery record.</p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Delivered quantity" required error={fieldErrors.deliveredUnits}>
            <Input
              name="deliveredUnits"
              type="number"
              min={1}
              max={maxForRecord}
              step={1}
              defaultValue={delivery.deliveredUnits}
              required
            />
          </Field>
          <Field label="Delivery date" required error={fieldErrors.deliveryDate} hint="Cannot be in the future">
            <Input
              name="deliveryDate"
              type="date"
              defaultValue={delivery.deliveryDate}
              max={todayDateString()}
              required
            />
          </Field>
        </div>
        <Field label="Notes" error={fieldErrors.notes}>
          <Textarea name="notes" rows={2} maxLength={500} defaultValue={delivery.notes ?? ""} placeholder="Optional" />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={pending}>Cancel</Button>
          <Button type="submit" pending={pending}>Save Changes</Button>
        </div>
      </form>
    </Modal>
  );
}

/** Edit/Delete actions for a delivery record row. */
export function DeliveryRowActions({
  delivery,
}: {
  delivery: Omit<EditableDelivery, "committedUnits" | "benefitDeliveredTotal"> & {
    committedUnits: number;
    benefitDeliveredTotal: number;
  };
}) {
  const router = useRouter();
  const toast = useToast();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const confirmDelete = async () => {
    await apiFetch(`/api/fulfillments/${delivery.id}`, { method: "DELETE" });
    toast("success", "Delivery record deleted. Fulfillment progress updated.");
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

      <DeliveryEditModal open={editOpen} onClose={() => setEditOpen(false)} delivery={delivery} />
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={confirmDelete}
        title="Delete delivery record"
        message={`This permanently removes the delivery of ${delivery.deliveredUnits} unit(s) for "${delivery.benefitName}". The related fulfillment progress will decrease accordingly.`}
        confirmLabel="Delete Record"
      />
    </div>
  );
}
