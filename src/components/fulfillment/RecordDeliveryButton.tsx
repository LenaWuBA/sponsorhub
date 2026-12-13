"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { RecordDeliveryModal, type DeliverableBenefit } from "@/components/fulfillment/RecordDeliveryModal";

/** Button + modal launcher for recording a delivery against a benefit set. */
export function RecordDeliveryButton({
  benefits,
  initialBenefitId,
  label = "Record Delivery",
  variant = "primary",
  disabled = false,
  disabledReason,
}: {
  benefits: DeliverableBenefit[];
  initialBenefitId?: string;
  label?: string;
  variant?: "primary" | "secondary";
  disabled?: boolean;
  disabledReason?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <span title={disabled ? disabledReason : undefined}>
        <Button variant={variant} onClick={() => setOpen(true)} disabled={disabled || benefits.length === 0}>
          {label}
        </Button>
      </span>
      <RecordDeliveryModal
        open={open}
        onClose={() => setOpen(false)}
        benefits={benefits}
        initialBenefitId={initialBenefitId}
      />
    </>
  );
}
