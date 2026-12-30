"use client";

import { Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { RetryButton } from "@/components/dashboard/RetryButton";
import { YearNav } from "@/components/dashboard/YearNav";
import { MonthNav } from "@/components/monthly-view/MonthNav";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { PersonCreateDialog } from "./PersonCreateDialog";
import { PersonSummaryCard } from "./PersonSummaryCard";
import type { PersonSummary, SpendingSummary } from "./personSummaries";
import { WebhookTokenDialog } from "./WebhookTokenDialog";

export type PeoplePeriod = "month" | "year";

type Props = {
  period: PeoplePeriod;
  year: number;
  month: number;
  household: SpendingSummary;
  people: PersonSummary[];
  /** A read failed: the cards show no figures rather than a partial sum. */
  spendingUnavailable?: boolean;
};

const monthLong = new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" });
const monthShort = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" });

function sinceLabel(createdAt: string): string {
  const date = new Date(createdAt);
  return `Desde ${monthShort.format(date)} ${date.getUTCFullYear()}`;
}

const PERIOD_OPTIONS: { value: PeoplePeriod; label: string }[] = [
  { value: "month", label: "Mês" },
  { value: "year", label: "Ano" },
];

/**
 * The Pessoas screen: header with the period (a month or a whole year) and its nav, the
 * household card, then one card per person.
 */
export function PeopleGrid({
  period,
  year,
  month,
  household,
  people,
  spendingUnavailable = false,
}: Props) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [issued, setIssued] = useState<{ personName: string; token: string } | null>(null);
  const monthName = monthLong.format(new Date(Date.UTC(year, month - 1, 1)));
  const periodLabel = period === "year" ? String(year) : monthName;
  const periodName = period === "year" ? String(year) : `${monthName} de ${year}`;

  function changePeriod(next: PeoplePeriod) {
    if (next === period) return;
    const params = new URLSearchParams(window.location.search);
    if (next === "year") params.set("period", "year");
    else params.delete("period");
    const query = params.toString();
    router.push(query ? `/people?${query}` : "/people", { scroll: false });
  }

  async function handleIssueToken(person: PersonSummary) {
    const res = await fetch(`/api/people/${person.id}/webhook-token`, { method: "POST" });
    if (!res.ok) {
      toast.error("Não foi possível gerar o token.");
      return;
    }
    const { token } = (await res.json()) as { token: string };
    setIssued({ personName: person.name, token });
  }

  async function handleRevokeToken(person: PersonSummary) {
    const res = await fetch(`/api/people/${person.id}/webhook-token`, { method: "DELETE" });
    if (res.ok) toast.success(`Token de ${person.name} revogado.`);
    else toast.error("Não foi possível revogar o token.");
  }

  async function handleDelete(person: PersonSummary) {
    const res = await fetch(`/api/people/${person.id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Não foi possível excluir a pessoa.");
      return;
    }
    toast.success("Pessoa excluída.");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h1 className="text-[22px] font-semibold tracking-tight lg:text-2xl">Pessoas</h1>
          <p className="text-xs text-muted-foreground tabular-nums lg:text-[13px]">
            Casa · {people.length} {people.length === 1 ? "pessoa" : "pessoas"}
          </p>
        </div>
        <div className="order-last flex w-full flex-wrap items-center gap-3 sm:order-none sm:w-auto">
          <SegmentedControl
            label="Período"
            options={PERIOD_OPTIONS}
            value={period}
            onChange={changePeriod}
            className="w-[136px]"
          />
          {period === "year" ? (
            <YearNav year={year} basePath="/people" yearParams={["year"]} />
          ) : (
            <MonthNav year={year} month={month} basePath="/people" />
          )}
        </div>
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="inline-flex h-11 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 lg:h-9 lg:rounded-lg lg:px-3.5"
        >
          + Nova pessoa
        </button>
      </header>

      {spendingUnavailable && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-5 py-4"
        >
          <p className="text-sm text-muted-foreground">
            Não foi possível carregar os gastos de {periodName}.
          </p>
          <RetryButton />
        </div>
      )}

      {people.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 py-10 text-muted-foreground">
          <Users className="h-8 w-8 opacity-30" aria-hidden="true" />
          <p className="text-sm">Nenhuma pessoa cadastrada</p>
        </div>
      ) : (
        <div className="flex flex-wrap gap-5">
          <PersonSummaryCard
            name="Casa"
            subtitle="Despesas da casa"
            periodLabel={periodLabel}
            summary={spendingUnavailable ? null : household}
            showShare={false}
          />
          {people.map((person) => (
            <PersonSummaryCard
              key={person.id}
              name={person.name}
              subtitle={sinceLabel(person.createdAt)}
              periodLabel={periodLabel}
              summary={spendingUnavailable ? null : person}
              showShare
              actions={[
                { label: "Gerar token do Atalho", onClick: () => handleIssueToken(person) },
                { label: "Revogar token do Atalho", onClick: () => handleRevokeToken(person) },
                { label: "Excluir", onClick: () => handleDelete(person), variant: "destructive" },
              ]}
            />
          ))}
        </div>
      )}

      <PersonCreateDialog open={creating} onClose={() => setCreating(false)} />
      <WebhookTokenDialog
        personName={issued?.personName ?? ""}
        token={issued?.token ?? null}
        onClose={() => setIssued(null)}
      />
    </div>
  );
}
