"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { apiFetch, ClientApiError } from "@/lib/client";
import { bumpDataVersion } from "@/lib/data-version";
import { Button, Field, FormError, Input } from "@/components/ui";
import { useToast } from "@/components/Toasts";

export interface SponsorFormValues {
  id?: string;
  name?: string;
  industry?: string;
  website?: string;
  contactName?: string;
  contactEmail?: string;
}

/** Create/edit form for sponsors; talks to the REST API and shows field errors. */
export function SponsorForm({ initial }: { initial?: SponsorFormValues }) {
  const router = useRouter();
  const toast = useToast();
  const editing = Boolean(initial?.id);

  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [createdId, setCreatedId] = useState<string>();

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPending(true);
    setFormError(undefined);
    setFieldErrors({});
    const form = new FormData(e.currentTarget);
    const body = {
      name: String(form.get("name") ?? ""),
      industry: String(form.get("industry") ?? ""),
      website: String(form.get("website") ?? ""),
      contactName: String(form.get("contactName") ?? ""),
      contactEmail: String(form.get("contactEmail") ?? ""),
    };
    try {
      const saved = await apiFetch<{ id: string }>(
        editing ? `/api/sponsors/${initial!.id}` : "/api/sponsors",
        { method: editing ? "PATCH" : "POST", body }
      );
      toast("success", editing ? "Sponsor updated." : "Sponsor created.");
      if (editing) {
        router.push(`/sponsors/${initial!.id}`);
      } else {
        setCreatedId(saved.id);
      }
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

  // After creation: clear success state with a shortcut to add an agreement.
  if (createdId) {
    return (
      <div className="rounded-lg border border-green-200 bg-green-50 p-6 text-center">
        <p className="text-sm font-semibold text-green-900">Sponsor created successfully.</p>
        <p className="mt-1 text-sm text-green-800">
          Next step: create a sponsorship agreement for this sponsor.
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <a
            href={`/agreements/new?sponsorId=${createdId}`}
            className="rounded-md bg-blue-700 px-3 py-2 text-sm font-medium text-white hover:bg-blue-800"
          >
            Create Agreement for this Sponsor 鈫?          </a>
          <a
            href={`/sponsors/${createdId}`}
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            View Profile
          </a>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="max-w-xl space-y-4" noValidate>
      <FormError message={formError} />
      <Field label="Sponsor name" required error={fieldErrors.name}>
        <Input name="name" defaultValue={initial?.name} required maxLength={120} placeholder="e.g. Noventra Dynamics" />
      </Field>
      <Field label="Industry" required error={fieldErrors.industry}>
        <Input name="industry" defaultValue={initial?.industry} required maxLength={80} placeholder="e.g. Artificial Intelligence" />
      </Field>
      <Field label="Website" error={fieldErrors.website} hint="Optional, must start with http:// or https://">
        <Input name="website" defaultValue={initial?.website} maxLength={200} placeholder="https://www.company.example.com" />
      </Field>
      <Field label="Contact name" error={fieldErrors.contactName}>
        <Input name="contactName" defaultValue={initial?.contactName} maxLength={120} placeholder="Optional" />
      </Field>
      <Field label="Contact email" error={fieldErrors.contactEmail}>
        <Input name="contactEmail" type="email" defaultValue={initial?.contactEmail} maxLength={254} placeholder="Optional" />
      </Field>
      <div className="flex gap-2 pt-2">
        <Button type="submit" pending={pending}>
          {editing ? "Save Changes" : "Create Sponsor"}
        </Button>
        <Button type="button" variant="secondary" onClick={() => router.back()} disabled={pending}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
