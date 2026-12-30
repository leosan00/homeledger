"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CategoryCombobox } from "@/components/ui/category-combobox";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SheetFooter } from "@/components/ui/sheet";
import { formatAmountBR, parseCurrencyBR } from "@/lib/utils";
import type { CategoryItem } from "./category.types";

type Merchant = { merchantKey: string; categoryId: string; usageCount: number };

type Props = {
  category: CategoryItem;
  categories: CategoryItem[];
  onClose: () => void;
  onAddChild: (parentId: string) => void;
  onSelect: (id: string) => void;
};

function useMerchants(categoryId: string) {
  const [merchants, setMerchants] = useState<Merchant[] | null>(null);
  useEffect(() => {
    let active = true;
    setMerchants(null);
    fetch(`/api/categories/${categoryId}/merchants`)
      .then((r) => (r.ok ? r.json() : { merchants: [] }))
      .then((d) => active && setMerchants(d.merchants ?? []))
      .catch(() => active && setMerchants([]));
    return () => {
      active = false;
    };
  }, [categoryId]);
  return [merchants, setMerchants] as const;
}

/**
 * Form, shown in a side sheet, to edit the selected category: name, the optional monthly budget (groups only),
 * subcategories, and the merchants the app has learned to file under it.
 */
export function CategoryEditForm({ category, categories, onClose, onAddChild, onSelect }: Props) {
  const router = useRouter();
  const isGroup = category.parentId === null;
  const [name, setName] = useState(category.name);
  const [parentId, setParentId] = useState(category.parentId ?? "");
  const [budget, setBudget] = useState(
    category.monthlyBudget == null ? "" : formatAmountBR(category.monthlyBudget),
  );
  const [saving, setSaving] = useState(false);
  const [merchants, setMerchants] = useMerchants(category.id);

  const children = categories
    .filter((c) => c.parentId === category.id)
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  const groups = categories
    .filter((c) => c.parentId === null && c.id !== category.id)
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const body: Record<string, unknown> = {
      name,
      parentId: isGroup ? null : parentId || null,
    };
    if (isGroup) body.monthlyBudget = budget.trim() ? parseCurrencyBR(budget) : null;

    setSaving(true);
    const res = await fetch(`/api/categories/${category.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      toast.error(data.error ?? "Falha ao atualizar categoria.");
      return;
    }
    toast.success("Categoria atualizada.");
    onClose();
    router.refresh();
  }

  async function handleDelete() {
    const res = await fetch(`/api/categories/${category.id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      toast.error(data.error ?? "Falha ao excluir.");
      return;
    }
    toast.success("Categoria excluída.");
    onClose();
    router.refresh();
  }

  async function handleForget(merchantKey: string) {
    const res = await fetch(
      `/api/categories/${category.id}/merchants?key=${encodeURIComponent(merchantKey)}`,
      { method: "DELETE" },
    );
    if (!res.ok) {
      toast.error("Não foi possível remover a regra.");
      return;
    }
    setMerchants((list) => (list ?? []).filter((m) => m.merchantKey !== merchantKey));
  }

  return (
    <form onSubmit={handleSave} className="flex flex-1 flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="category-panel-name" className="text-[13px] text-muted-foreground">
          Nome
        </Label>
        <Input
          id="category-panel-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>

      {isGroup ? (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="category-panel-budget" className="text-[13px] text-muted-foreground">
            Orçamento mensal <span className="font-normal">(opcional)</span>
          </Label>
          <CurrencyInput
            id="category-panel-budget"
            value={budget}
            onChange={setBudget}
            placeholder="Sem orçamento"
            className="tabular-nums"
          />
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          <Label className="text-[13px] text-muted-foreground">Grupo</Label>
          <CategoryCombobox
            categories={groups}
            value={parentId}
            onChange={setParentId}
            placeholder="Escolha o grupo"
          />
        </div>
      )}

      {isGroup && (
        <div className="flex flex-col gap-2 border-t border-border pt-4">
          <div className="flex items-center justify-between">
            <span className="text-[13px] text-muted-foreground">
              Subcategorias · {children.length}
            </span>
            <button
              type="button"
              onClick={() => onAddChild(category.id)}
              className="-my-3 min-h-11 text-sm font-medium text-primary hover:underline lg:my-0 lg:min-h-0 lg:text-[13px]"
            >
              + Subcategoria
            </button>
          </div>
          <div className="flex flex-wrap gap-2 lg:gap-1.5">
            {children.map((child) => (
              <button
                key={child.id}
                type="button"
                onClick={() => onSelect(child.id)}
                className="min-h-11 max-w-full truncate rounded-full bg-muted px-4 text-sm hover:bg-muted/70 lg:min-h-0 lg:px-2 lg:py-0.5 lg:text-xs"
              >
                {child.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2 border-t border-border pt-4">
        <span className="text-[13px] text-muted-foreground">
          Regras automáticas{merchants ? ` · ${merchants.length}` : ""}
        </span>
        {merchants === null ? (
          <span className="text-xs text-muted-foreground">Carregando…</span>
        ) : merchants.length === 0 ? (
          <span className="text-xs text-muted-foreground">
            Nenhum comerciante memorizado ainda.
          </span>
        ) : (
          <div className="flex flex-wrap gap-2 lg:gap-1.5">
            {merchants.map((m) => (
              <span
                key={m.merchantKey}
                className="inline-flex max-w-full items-center rounded-full bg-muted pl-4 text-sm lg:gap-1 lg:py-0.5 lg:pl-2 lg:pr-1 lg:text-xs"
              >
                <span className="truncate">{m.merchantKey}</span>
                <button
                  type="button"
                  onClick={() => handleForget(m.merchantKey)}
                  aria-label={`Remover regra ${m.merchantKey}`}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground lg:h-4 lg:w-4"
                >
                  <X className="h-4 w-4 lg:h-3 lg:w-3" aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <SheetFooter>
        <button
          type="button"
          onClick={handleDelete}
          disabled={children.length > 0}
          title={children.length > 0 ? "Exclua ou mova as subcategorias antes" : undefined}
          className="mr-auto min-h-11 pr-3 text-sm lg:min-h-0 lg:pr-0 lg:text-[13px] text-muted-foreground hover:text-destructive disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:text-muted-foreground"
        >
          Excluir
        </button>
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={saving}
          className="hidden sm:inline-flex"
        >
          Cancelar
        </Button>
        <Button type="submit" disabled={saving} className="flex-1 sm:flex-none">
          {saving ? "Salvando…" : "Salvar"}
        </Button>
      </SheetFooter>
    </form>
  );
}
