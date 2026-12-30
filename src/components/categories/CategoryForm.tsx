"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CategoryCombobox } from "@/components/ui/category-combobox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SheetFooter } from "@/components/ui/sheet";

type Category = {
  id: string;
  name: string;
  parentId: string | null;
};

type Props = {
  categories: Category[];
  defaultParentId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
};

export function CategoryForm({ categories, defaultParentId, onSuccess, onCancel }: Props) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState(defaultParentId ?? "");
  const [loading, setLoading] = useState(false);

  const sorted = [...categories]
    .filter((c) => c.parentId === null)
    .sort((a, b) => a.name.localeCompare(b.name));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    const res = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, parentId: parentId || null }),
    });

    setLoading(false);

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      toast.error(data.error ?? "Falha ao criar categoria.");
      return;
    }

    setName("");
    setParentId(defaultParentId ?? "");
    onSuccess?.();
    router.refresh();
    toast.success("Categoria criada com sucesso.");
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="category-name">Nome</Label>
        <Input
          id="category-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="ex: Alimentação"
          required
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>Grupo</Label>
        <CategoryCombobox
          categories={sorted}
          value={parentId}
          onChange={setParentId}
          placeholder="Nenhum (novo grupo)"
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Sem grupo, ela vira um grupo novo. Lançamentos só usam subcategorias.
      </p>
      <SheetFooter>
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={loading}
            className="hidden sm:ml-auto sm:inline-flex"
          >
            Cancelar
          </Button>
        )}
        <Button
          type="submit"
          disabled={loading}
          className={onCancel ? "flex-1 sm:flex-none" : "flex-1 sm:ml-auto sm:flex-none"}
        >
          {loading ? "Adicionando…" : "Adicionar categoria"}
        </Button>
      </SheetFooter>
    </form>
  );
}
