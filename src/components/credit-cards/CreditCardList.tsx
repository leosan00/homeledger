"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useMoney } from "@/components/dashboard/useMoney";
import { Sheet } from "@/components/ui/sheet";
import { CreditCardForm } from "./CreditCardForm";
import { AddCardTile, CreditCardTile } from "./CreditCardTile";
import { type BillSummary, summarizeBills } from "./cardTiles";
import type { CreditCardItem, LoyaltyProgramOption } from "./creditCard.types";

type Props = {
  initialCards: CreditCardItem[];
  loyaltyPrograms: LoyaltyProgramOption[];
  /** Household member chosen in the person switcher ("" = whole household). */
  personId: string;
};

/** This month's bill of every card, as Faturas shows it for the same person. */
function useCurrentBills(personId: string): BillSummary {
  const [summary, setSummary] = useState<BillSummary>(() => summarizeBills([]));
  useEffect(() => {
    const now = new Date();
    const params = new URLSearchParams({
      year: String(now.getFullYear()),
      month: String(now.getMonth() + 1),
    });
    if (personId) params.set("personId", personId);
    let active = true;
    fetch(`/api/credit-cards/bill?${params}`)
      .then((r) => (r.ok ? r.json() : { bill: [] }))
      .then((d) => active && setSummary(summarizeBills(d.bill ?? [])))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [personId]);
  return summary;
}

export function CreditCardList({ initialCards, loyaltyPrograms, personId }: Props) {
  const router = useRouter();
  const [cards, setCards] = useState(initialCards);
  const [formOpen, setFormOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<CreditCardItem | null>(null);
  const bills = useCurrentBills(personId);
  const programNames = useMemo(
    () => new Map(loyaltyPrograms.map((p) => [p.id, p.name])),
    [loyaltyPrograms],
  );

  async function refresh() {
    const res = await fetch("/api/credit-cards");
    if (res.ok) setCards((await res.json()).cards);
    router.refresh();
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/credit-cards/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      toast.error(data.error ?? "Falha ao excluir.");
      return;
    }
    toast.success("Cartão excluído.");
    setCards((list) => list.filter((c) => c.id !== id));
    refresh();
  }

  function closeForm() {
    setFormOpen(false);
    setEditingCard(null);
  }

  return (
    <div className="flex flex-col gap-5">
      <CardsHeader
        count={cards.length}
        openTotal={bills.openTotal}
        onNew={() => setFormOpen(true)}
      />
      {cards.length === 0 && (
        <p className="text-sm text-muted-foreground">Nenhum cartão cadastrado.</p>
      )}
      <div className="flex flex-wrap gap-5">
        {cards.map((card) => (
          <CreditCardTile
            key={card.id}
            card={card}
            programName={
              card.loyaltyProgramId ? (programNames.get(card.loyaltyProgramId) ?? null) : null
            }
            bill={bills.byCard.get(card.id)}
            onEdit={() => setEditingCard(card)}
            onDelete={() => handleDelete(card.id)}
          />
        ))}
        {cards.length === 0 && <AddCardTile onClick={() => setFormOpen(true)} />}
      </div>

      <Sheet
        open={formOpen || editingCard !== null}
        onClose={closeForm}
        title={editingCard ? "Editar cartão" : "Novo cartão"}
      >
        <CreditCardForm
          key={editingCard?.id ?? "new"}
          card={editingCard ?? undefined}
          loyaltyPrograms={loyaltyPrograms}
          onSaved={() => {
            closeForm();
            refresh();
          }}
          onCancel={closeForm}
        />
      </Sheet>
    </div>
  );
}

function CardsHeader({
  count,
  openTotal,
  onNew,
}: {
  count: number;
  openTotal: number;
  onNew: () => void;
}) {
  const { brl } = useMoney();
  const summary = [`${count} ${count === 1 ? "cartão" : "cartões"}`];
  if (openTotal > 0) summary.push(`${brl(openTotal)} em faturas abertas`);
  return (
    <header className="flex flex-wrap items-center gap-3">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h1 className="text-[22px] font-semibold tracking-tight lg:text-2xl">Cartões</h1>
        <p className="text-xs text-muted-foreground tabular-nums lg:text-[13px]">
          {summary.join(" · ")}
        </p>
      </div>
      <button
        type="button"
        onClick={onNew}
        className="inline-flex h-11 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 lg:h-9 lg:rounded-lg lg:px-3.5"
      >
        + Novo cartão
      </button>
    </header>
  );
}
