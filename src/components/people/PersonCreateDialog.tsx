"use client";

import { Dialog } from "@/components/ui/dialog";
import { PersonForm } from "./PersonForm";

type Props = { open: boolean; onClose: () => void };

export function PersonCreateDialog({ open, onClose }: Props) {
  return (
    <Dialog open={open} onClose={onClose} title="Nova pessoa">
      <PersonForm onCreated={onClose} />
    </Dialog>
  );
}
