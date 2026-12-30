"use client";

import { Sheet } from "@/components/ui/sheet";
import { LoyaltyProgramForm } from "./LoyaltyProgramForm";

type Props = {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
};

/** Side panel to add a loyalty program. */
export function LoyaltyProgramCreateDialog({ open, onClose, onSuccess }: Props) {
  return (
    <Sheet open={open} onClose={onClose} title="Novo programa">
      <LoyaltyProgramForm onSuccess={onSuccess} />
    </Sheet>
  );
}
