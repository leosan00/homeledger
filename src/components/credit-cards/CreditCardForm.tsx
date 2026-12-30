"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { SheetFooter } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { CARD_COLORS, type CreditCardItem, type LoyaltyProgramOption } from "./creditCard.types";

type Props = {
  card?: CreditCardItem;
  loyaltyPrograms: LoyaltyProgramOption[];
  onSaved: () => void;
  onCancel: () => void;
};

type Fields = {
  name: string;
  closureDay: string;
  dueDayOfMonth: string;
  color: string;
  loyaltyProgramId: string;
  pointsPerDollar: string;
};

function initialFields(card: CreditCardItem | undefined): Fields {
  return {
    name: card?.name ?? "",
    closureDay: String(card?.closureDay ?? ""),
    dueDayOfMonth: String(card?.dueDayOfMonth ?? ""),
    color: card?.color ?? CARD_COLORS[0].value,
    loyaltyProgramId: card?.loyaltyProgramId ?? "",
    pointsPerDollar:
      card?.pointsPerDollar == null ? "" : String(card.pointsPerDollar).replace(".", ","),
  };
}

function parsePoints(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  return Number(trimmed.replace(",", "."));
}

function parseDay(value: string): number | null {
  const day = parseInt(value, 10);
  return Number.isFinite(day) ? day : null;
}

function buildCreditCardPayload(fields: Fields) {
  const loyaltyProgramId = fields.loyaltyProgramId || null;
  return {
    name: fields.name,
    closureDay: parseDay(fields.closureDay),
    dueDayOfMonth: parseDay(fields.dueDayOfMonth),
    color: fields.color,
    loyaltyProgramId,
    pointsPerDollar: loyaltyProgramId ? parsePoints(fields.pointsPerDollar) : null,
  };
}

/** Create or edit a credit card inside a Sheet: its days, card color and loyalty program. */
export function CreditCardForm({ card, loyaltyPrograms, onSaved, onCancel }: Props) {
  const [fields, setFields] = useState(() => initialFields(card));
  const [loading, setLoading] = useState(false);
  const set = <K extends keyof Fields>(key: K, value: Fields[K]) =>
    setFields((f) => ({ ...f, [key]: value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await fetch(card ? `/api/credit-cards/${card.id}` : "/api/credit-cards", {
      method: card ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildCreditCardPayload(fields)),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      toast.error(data.error ?? "Falha ao salvar cartão.");
      return;
    }
    toast.success(card ? "Cartão atualizado." : "Cartão criado com sucesso.");
    onSaved();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="cc-name">Nome do cartão</Label>
        <Input
          id="cc-name"
          value={fields.name}
          onChange={(e) => set("name", e.target.value)}
          placeholder="ex: Nubank"
          required
        />
      </div>
      <DaysFields fields={fields} set={set} />
      <ColorField name={fields.name} color={fields.color} onChange={(c) => set("color", c)} />
      <LoyaltyFields fields={fields} set={set} programs={loyaltyPrograms} />
      <SheetFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="hidden sm:inline-flex"
        >
          Cancelar
        </Button>
        <span className="hidden flex-1 sm:block" />
        <Button type="submit" disabled={loading} className="h-11 flex-1 sm:h-9 sm:flex-none">
          {loading ? "Salvando…" : "Salvar"}
        </Button>
      </SheetFooter>
    </form>
  );
}

type FieldSetter = <K extends keyof Fields>(key: K, value: Fields[K]) => void;

function DaysFields({ fields, set }: { fields: Fields; set: FieldSetter }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="grid grid-cols-2 gap-3">
        <DayInput
          id="cc-closure-day"
          label="Dia de fechamento"
          value={fields.closureDay}
          onChange={(v) => set("closureDay", v)}
        />
        <DayInput
          id="cc-due-day"
          label="Dia de vencimento"
          value={fields.dueDayOfMonth}
          onChange={(v) => set("dueDayOfMonth", v)}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Opcionais. Com o dia de fechamento, a fatura de cada compra vem sugerida ao lançar; o
        vencimento é só informativo.
      </p>
    </div>
  );
}

function DayInput({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="number"
        min="1"
        max="31"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="tabular-nums"
      />
    </div>
  );
}

function ColorField({
  name,
  color,
  onChange,
}: {
  name: string;
  color: string;
  onChange: (color: string) => void;
}) {
  return (
    <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
      <legend className="mb-1.5 text-sm font-medium">Cor</legend>
      <div
        aria-hidden="true"
        className="flex h-12 items-center rounded-lg px-4 text-sm font-semibold text-white"
        style={{ backgroundColor: color }}
      >
        <span className="truncate">{name || "Nome do cartão"}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {CARD_COLORS.map((c) => (
          <label key={c.value} title={c.label} className="cursor-pointer">
            <input
              type="radio"
              name="cc-color"
              value={c.value}
              checked={color === c.value}
              onChange={() => onChange(c.value)}
              aria-label={c.label}
              className="peer sr-only"
            />
            <span
              className={cn(
                "block h-8 w-8 rounded-full ring-offset-2 ring-offset-background transition-shadow",
                "peer-checked:ring-2 peer-checked:ring-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring",
              )}
              style={{ backgroundColor: c.value }}
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function LoyaltyFields({
  fields,
  set,
  programs,
}: {
  fields: Fields;
  set: FieldSetter;
  programs: LoyaltyProgramOption[];
}) {
  const hasProgram = fields.loyaltyProgramId !== "";
  return (
    <div className="grid grid-cols-[1fr_8rem] gap-3">
      <div className="flex min-w-0 flex-col gap-1.5">
        <Label htmlFor="cc-loyalty">Programa de milhas</Label>
        <Select
          id="cc-loyalty"
          value={fields.loyaltyProgramId}
          onChange={(e) => set("loyaltyProgramId", e.target.value)}
        >
          <option value="">Nenhum</option>
          {programs.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="cc-points">Pontos por US$</Label>
        <Input
          id="cc-points"
          inputMode="decimal"
          value={hasProgram ? fields.pointsPerDollar : ""}
          onChange={(e) => set("pointsPerDollar", e.target.value)}
          disabled={!hasProgram}
          placeholder="ex: 2,2"
          pattern="[0-9]+([,.][0-9]{1,2})?"
          className="tabular-nums"
        />
      </div>
    </div>
  );
}
