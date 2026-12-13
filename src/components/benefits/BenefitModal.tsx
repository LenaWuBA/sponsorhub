"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Field, FormError, Input, Select } from "@/components/ui";
import { Modal } from "@/components/Modal";
import { useToast } from "@/components/Toasts";
import { apiFetch, ClientApiError } from "@/lib/client";
import { bumpDataVersion } from "@/lib/data-version";
import { CATEGORY_LABELS, UNIT_TYPE_LABELS } from "@/lib/format";

export interface BenefitModalData {
  id?: string;
  name?: string;
  category?: string;
  unitType?: string;
  committedUnits?: number;
  dueDate?: string;
}

/**
 * Add/Edit Benefit modal. The parent agreement is fixed (passed in); the
 * benefit relationship is immutable after creation. Server errors (invalid
 * quantity, due date outside the agreement period, commitment below
 * delivered) are shown inline; the form stays open for correction.
 */
export function BenefitModal({
  open,
  onClose,
  agreement,
  benefit,
}: {
  open: boolean;
  onClose: () => void;
  agreement: { id: string; startDate: string; endDate: string; deliveredForBenefit?: never };
  benefit?: BenefitModalData & { deliveredUnits?: number };
}) {
  const router = useRouter();
  const toast = useToast();
  const editing = Boolean(benefit?.id);

  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPending(true);
    setFormError(undefined);
    setFieldErrors({});
    const form = new FormData(e.currentTarget);
    const body = {
      name: String(form.get("name") ?? ""),
      category: String(form.get("category") ?? ""),
      unitType: String(form.get("unitType") ?? ""),
      committedUnits: Number(form.get("committedUnits")),
      dueDate: String(form.get("dueDate") ?? ""),
    };
    try {
      if (editing) {
        await apiFetch(`/api/benefits/${benefit!.id}`, { method: "PATCH", body });
        toast("success", "Benefit updated.");
      } else {
        await apiFetch(`/api/agreements/${agreement.id}/benefits`, { method: "POST", body });
        toast("success", "Benefit committed.");
      }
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
    <Modal open={open} onClose={onClose} title={editing ? "Edit Benefit" : "Add Committed Benefit"}>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <FormError message={formError} />
        <Field label="Benefit name" required error={fieldErrors.name}>
          <Input name="name" defaultValue={benefit?.name} required maxLength={150} placeholder="e.g. Annual Summit Passes" />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Category" required error={fieldErrors.category}>
            <Select name="category" defaultValue={benefit?.category ?? "EVENT_ACCESS"} required>
              {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </Select>
          </Field>
          <Field label="Unit type" required error={fieldErrors.unitType}>
            <Select name="unitType" defaultValue={benefit?.unitType ?? "TICKET"} required>
              {Object.entries(UNIT_TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </Select>
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field
            label="Committed units"
            required
            error={fieldErrors.committedUnits}
            hint={editing && benefit?.deliveredUnits ? `Already delivered: ${benefit.deliveredUnits} unit(s)` : "Whole number, at least 1"}
          >
            <Input name="committedUnits" type="number" min={1} step={1} defaultValue={benefit?.committedUnits ?? 1} required />
          </Field>
          <Field label="Due date" required error={fieldErrors.dueDate} hint={`Within ${agreement.startDate} 鈥?${agreement.endDate}`}>
            <Input name="dueDate" type="date" min={agreement.startDate} max={agreement.endDate} defaultValue={benefit?.dueDate} required />
          </Field>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={pending}>Cancel</Button>
          <Button type="submit" pending={pending}>{editing ? "Save Changes" : "Add Benefit"}</Button>
        </div>
      </form>
    </Modal>
  );
}
