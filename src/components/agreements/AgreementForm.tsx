"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { apiFetch, ClientApiError } from "@/lib/client";
import { bumpDataVersion } from "@/lib/data-version";
import { Button, Field, FormError, Input, Select, Textarea } from "@/components/ui";
import { useToast } from "@/components/Toasts";

export interface AgreementFormValues {
  id?: string;
  sponsorId?: string;
  title?: string;
  level?: string;
  amount?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
  notes?: string;
}

export function AgreementForm({
  sponsors,
  initial,
}: {
  sponsors: { id: string; name: string }[];
  initial?: AgreementFormValues;
}) {
  const router = useRouter();
  const toast = useToast();
  const editing = Boolean(initial?.id);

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
      sponsorId: String(form.get("sponsorId") ?? ""),
      title: String(form.get("title") ?? ""),
      level: String(form.get("level") ?? ""),
      amount: String(form.get("amount") ?? ""),
      startDate: String(form.get("startDate") ?? ""),
      endDate: String(form.get("endDate") ?? ""),
      status: String(form.get("status") ?? "DRAFT"),
      notes: String(form.get("notes") ?? ""),
    };
    try {
      const saved = await apiFetch<{ id: string }>(
        editing ? `/api/agreements/${initial!.id}` : "/api/agreements",
        { method: editing ? "PATCH" : "POST", body }
      );
      toast("success", editing ? "Agreement updated." : "Agreement created.");
      router.push(`/agreements/${saved.id}`);
      bumpDataVersion();
      router.refresh();
    } catch (err) {
      if (err instanceof ClientApiError) {
        setFormError(err.message);
        setFieldErrors(err.fieldErrors ?? {});
      } else {
        setFormError("Something went wrong. Please try again.");
      }
      setPending(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="max-w-xl space-y-4" noValidate>
      <FormError message={formError} />
      <Field label="Sponsor" required error={fieldErrors.sponsorId}>
        <Select name="sponsorId" defaultValue={initial?.sponsorId ?? ""} required>
          <option value="" disabled>
            Select a sponsor鈥?          </option>
          {sponsors.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Agreement title" required error={fieldErrors.title}>
        <Input name="title" defaultValue={initial?.title} required maxLength={150} placeholder="e.g. Annual Innovation Summit 2026" />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Sponsorship level" required error={fieldErrors.level}>
          <Select name="level" defaultValue={initial?.level ?? "GOLD"} required>
            <option value="PLATINUM">Platinum</option>
            <option value="GOLD">Gold</option>
            <option value="SILVER">Silver</option>
            <option value="BRONZE">Bronze</option>
          </Select>
        </Field>
        <Field label="Amount (USD)" required error={fieldErrors.amount} hint="Committed contract value">
          <Input name="amount" type="number" step="0.01" min="0" defaultValue={initial?.amount} required placeholder="25000.00" />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Start date" required error={fieldErrors.startDate}>
          <Input name="startDate" type="date" defaultValue={initial?.startDate} required />
        </Field>
        <Field label="End date" required error={fieldErrors.endDate} hint="Must not be before the start date">
          <Input name="endDate" type="date" defaultValue={initial?.endDate} required />
        </Field>
      </div>
      <Field label="Status" error={fieldErrors.status} hint="Changing status never deletes benefits or delivery records">
        <Select name="status" defaultValue={initial?.status ?? "DRAFT"} required>
          <option value="DRAFT">Draft</option>
          <option value="ACTIVE">Active</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </Select>
      </Field>
      <Field label="Notes" error={fieldErrors.notes}>
        <Textarea name="notes" rows={3} maxLength={500} defaultValue={initial?.notes} placeholder="Optional context" />
      </Field>
      <div className="flex gap-2 pt-2">
        <Button type="submit" pending={pending}>
          {editing ? "Save Changes" : "Create Agreement"}
        </Button>
        <Button type="button" variant="secondary" onClick={() => router.back()} disabled={pending}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
