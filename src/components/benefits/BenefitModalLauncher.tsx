"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { BenefitModal } from "@/components/benefits/BenefitModal";

/** Client wrapper that owns the Add Benefit modal state. */
export function BenefitModalLauncher({
  agreement,
}: {
  agreement: { id: string; startDate: string; endDate: string };
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Add Benefit</Button>
      <BenefitModal open={open} onClose={() => setOpen(false)} agreement={agreement} />
    </>
  );
}
