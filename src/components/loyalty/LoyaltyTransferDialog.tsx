"use client";

import { Sheet } from "@/components/ui/sheet";
import { LoyaltyTransferForm } from "./LoyaltyTransferForm";

type Program = { id: string; name: string; type: string; color?: string };

type Props = {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  programs: Program[];
  personId?: string;
  balances?: Record<string, number>;
};

/** Side panel to register a transfer between programs. */
export function LoyaltyTransferDialog({
  open,
  onClose,
  onSuccess,
  programs,
  personId,
  balances,
}: Props) {
  return (
    <Sheet open={open} onClose={onClose} title="Transferir pontos">
      <LoyaltyTransferForm
        programs={programs}
        onSuccess={onSuccess}
        personId={personId}
        balances={balances}
      />
    </Sheet>
  );
}
