"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CategoryCombobox } from "@/components/ui/category-combobox";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Select } from "@/components/ui/select";
import { SheetFooter } from "@/components/ui/sheet";
import { parseCurrencyBR } from "@/lib/utils";
import { AmountField } from "./unifiedTransactionForm/fields";

type Person = { id: string; name: string };
type Category = { id: string; name: string; parentId: string | null };

const PAYMENT_METHODS = [
  { value: "CASH", label: "Dinheiro" },
  { value: "DEBIT_CARD", label: "Cartão de Débito" },
  { value: "ACCOUNT_DEBIT", label: "Débito em conta" },
  { value: "CREDIT_CARD", label: "Cartão de Crédito" },
  { value: "PIX", label: "PIX" },
  { value: "BANK_TRANSFER", label: "Transferência Bancária" },
  { value: "BOLETO", label: "Boleto" },
];

type Props = {
  people: Person[];
  categories: Category[];
  defaultPersonId?: string;
  onSuccess?: () => void;
  /** Shown as "Cancelar" in the sheet footer. */
  onCancel?: () => void;
};

const TYPE_OPTIONS = [
  { value: "EXPENSE" as const, label: "Despesa" },
  { value: "INCOME" as const, label: "Receita" },
];

function FormFooter({ loading, onCancel }: { loading: boolean; onCancel?: () => void }) {
  return (
    <SheetFooter>
      <Button type="button" variant="outline" onClick={onCancel} className="hidden sm:inline-flex">
        Cancelar
      </Button>
      <span className="hidden flex-1 sm:block" />
      <Button type="submit" disabled={loading} className="h-11 flex-1 sm:h-9 sm:flex-none">
        {loading ? "Salvando…" : "Salvar"}
      </Button>
    </SheetFooter>
  );
}

export function RecurringTransactionForm({
  people,
  categories,
  defaultPersonId = "",
  onSuccess,
  onCancel,
}: Props) {
  const router = useRouter();
  const today = new Date().toISOString().split("T")[0];

  const [personId, setPersonId] = useState(defaultPersonId);
  const [type, setType] = useState<"EXPENSE" | "INCOME">("EXPENSE");
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("ACCOUNT_DEBIT");
  const [startDate, setStartDate] = useState(today);
  const [numberOfMonths, setNumberOfMonths] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [loading, setLoading] = useState(false);

  function computeEndDate(start: string, months: number): string {
    const d = new Date(start);
    d.setUTCMonth(d.getUTCMonth() + months);
    return d.toISOString().split("T")[0];
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    const months = numberOfMonths ? parseInt(numberOfMonths, 10) : null;
    const endDate = months && months > 0 ? computeEndDate(startDate, months) : null;

    const body = {
      personId,
      type,
      amount: parseCurrencyBR(amount),
      paymentMethod,
      startDate,
      endDate,
      description: description || "",
      categoryId: categoryId || null,
      frequency: "MONTHLY",
    };

    const res = await fetch("/api/recurring-transactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    setLoading(false);

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      toast.error(data.error ?? "Falha ao salvar.");
      return;
    }

    setPersonId("");
    setAmount("");
    setPaymentMethod("ACCOUNT_DEBIT");
    setStartDate(today);
    setNumberOfMonths("");
    setDescription("");
    setCategoryId("");
    router.refresh();
    toast.success("Transação recorrente salva.");
    onSuccess?.();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-4">
      <SegmentedControl label="Tipo" value={type} onChange={setType} options={TYPE_OPTIONS} />

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="rt-person">Pessoa</Label>
        <Select
          id="rt-person"
          value={personId}
          onChange={(e) => setPersonId(e.target.value)}
          required
        >
          <option value="">Selecione a pessoa</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
      </div>

      <AmountField label="Valor mensal" amount={amount} onAmountChange={setAmount} />

      <div className="flex flex-col gap-1.5">
        <Label>Data de início</Label>
        <DatePicker value={startDate} onChange={setStartDate} required />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="rt-months">Número de meses</Label>
        <Input
          id="rt-months"
          type="number"
          min={1}
          value={numberOfMonths}
          onChange={(e) => setNumberOfMonths(e.target.value)}
          placeholder="Ex: 12"
          required
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="rt-payment">Forma de Pagamento</Label>
        <Select
          id="rt-payment"
          value={paymentMethod}
          onChange={(e) => setPaymentMethod(e.target.value)}
          required
        >
          {PAYMENT_METHODS.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>Categoria</Label>
        <CategoryCombobox categories={categories} value={categoryId} onChange={setCategoryId} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="rt-description">Descrição</Label>
        <Input
          id="rt-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Ex: Seguro do carro"
        />
      </div>

      <FormFooter loading={loading} onCancel={onCancel} />
    </form>
  );
}
