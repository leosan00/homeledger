"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { lockBodyScroll } from "@/lib/scroll-lock";
import { NAV_GROUPS, NEW_TRANSACTION_HREF } from "./navigation";

type Props = { open: boolean; onOpenChange: (open: boolean) => void };

/** ⌘K / Ctrl+K: jump to any section or start a new transaction. */
export function CommandPalette({ open, onOpenChange }: Props) {
  const router = useRouter();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onOpenChange(!open);
      } else if (e.key === "Escape" && open) {
        onOpenChange(false);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) return;
    return lockBodyScroll();
  }, [open]);

  if (!open) return null;

  const go = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[12vh]">
      <button
        type="button"
        aria-label="Fechar busca"
        onClick={() => onOpenChange(false)}
        className="absolute inset-0 bg-black/40"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Buscar ou ir para"
        className="relative w-full max-w-lg overflow-hidden rounded-xl border border-border bg-popover shadow-xl animate-fade-in"
      >
        <Command>
          <CommandInput autoFocus placeholder="Buscar seção ou ação…" className="h-12" />
          <CommandList className="max-h-[60vh]">
            <CommandEmpty>Nada encontrado.</CommandEmpty>
            <CommandGroup heading="Ações">
              <CommandItem value="Nova transação" onSelect={() => go(NEW_TRANSACTION_HREF)}>
                <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
                Nova transação
              </CommandItem>
            </CommandGroup>
            {NAV_GROUPS.map((group) => (
              <CommandGroup key={group.label ?? "home"} heading={group.label ?? "Início"}>
                {group.items.map(({ href, label, icon: Icon }) => (
                  <CommandItem key={href} value={label} onSelect={() => go(href)}>
                    <Icon className="mr-2 h-4 w-4" aria-hidden="true" />
                    {label}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </div>
    </div>
  );
}
