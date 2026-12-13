"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { Button, Field, FormError, Input, Select, Textarea } from "@/components/ui";
import { Modal } from "@/components/Modal";
import { useToast } from "@/components/Toasts";
import { apiFetch, ClientApiError } from "@/lib/client";
import { bumpDataVersion } from "@/lib/data-version";
import { formatQuantity, UNIT_TYPE_LABELS, todayDateString } from "@/lib/format";

export interface DeliverableBenefit {
  id: string;
  name: string;
  committedUnits: number;
  deliveredUnits: number;
  remainingUnits: number;
  unitType: string;
  /** Optional grouping label, e.g. "Sponsor 鈥?Agreement" (used on the Fulfillment page). */
  group?: string;
}

/**
 * Record Delivery modal. Shows the selected benefit's commitment and
 * remaining capacity; over-delivery is enforced by the server and the
 * server's message is displayed inline with the form left open.
 */
export function RecordDeliveryModal({
  open,
  onClose,
  benefits,
  initialBenefitId,
}: {
  open: boolean;
  onClose: () => void;
  benefits: DeliverableBenefit[];
  initialBenefitId?: string;
}) {
  const router = useRouter();
  const toast = useToast();

  const [benefitId, setBenefitId] = useState(initialBenefitId ?? benefits[0]?.id ?? "");
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const selected = useMemo(
    () => benefits.find((b) => b.id === benefitId),
    [benefits, benefitId]
  );

  const grouped = useMemo(() => {
    const map = new Map<string, DeliverableBenefit[]>();
    for (const b of benefits) {
      if (!b.group) continue;
      const list = map.get(b.group) ?? [];
      list.push(b);
      map.set(b.group, list);
    }
    return map;
  }, [benefits]);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPending(true);
    setFormError(undefined);
    setFieldErrors({});
    const form = new FormData(e.currentTarget);
    try {
      await apiFetch("/api/fulfillments", {
        method: "POST",
        body: {
          benefitId,
          deliveredUnits: Number(form.get("deliveredUnits")),
          deliveryDate: String(form.get("deliveryDate") ?? ""),
          notes: String(form.get("notes") ?? ""),
        },
      });
      toast("success", "Delivery recorded.");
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
    <Modal open={open} onClose={onClose} title="Record Delivery">
      {benefits.length === 0 ? (
        <p className="text-sm text-slate-600">
          This agreement has no benefits that can accept deliveries.
        </p>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4" noValidate key={benefitId}>
          <FormError message={formError} />
          <Field label="Benefit" required>
            <Select
              value={benefitId}
              onChange={(e) => {
                setBenefitId(e.target.value);
                setFormError(undefined);
                setFieldErrors({});
              }}
              required
            >
              {grouped.size > 0
                ? [...grouped.entries()].map(([group, items]) => (
                    <optgroup key={group} label={group}>
                      {items.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} ({b.remainingUnits} of {b.committedUnits} {UNIT_TYPE_LABELS[b.unitType] ?? "units"} remaining)
                        </option>
                      ))}
                    </optgroup>
                  ))
                : benefits.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.remainingUnits} of {b.committedUnits} {UNIT_TYPE_LABELS[b.unitType] ?? "units"} remaining)
                    </option>
                  ))}
            </Select>
          </Field>

          {selected ? (
            <div className="grid grid-cols-3 gap-2 rounded-md bg-slate-50 p-3 text-center text-xs">
              <div>
                <p className="text-base font-bold text-slate-900">{formatQuantity(selected.committedUnits)}</p>
                <p className="text-slate-500">Committed</p>
              </div>
              <div>
                <p className="text-base font-bold text-blue-700">{formatQuantity(selected.deliveredUnits)}</p>
                <p className="text-slate-500">Already delivered</p>
              </div>
              <div>
                <p className="text-base font-bold text-green-700">{formatQuantity(selected.remainingUnits)}</p>
                <p className="text-slate-500">Remaining capacity</p>
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-4">
            <Field label="Delivered quantity" required error={fieldErrors.deliveredUnits}>
              <Input
                name="deliveredUnits"
                type="number"
                min={1}
                max={selected?.remainingUnits || undefined}
                step={1}
                defaultValue={Math.min(1, selected?.remainingUnits ?? 1)}
                required
              />
            </Field>
            <Field label="Delivery date" required error={fieldErrors.deliveryDate} hint="Cannot be in the future">
              <Input name="deliveryDate" type="date" defaultValue={todayDateString()} max={todayDateString()} required />
            </Field>
          </div>
          <Field label="Notes" error={fieldErrors.notes}>
            <Textarea name="notes" rows={2} maxLength={500} placeholder="Optional" />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={onClose} disabled={pending}>Cancel</Button>
            <Button type="submit" pending={pending} disabled={!selected || (selected?.remainingUnits ?? 0) <= 0}>
              Record Delivery
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
