"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { notifyPendingChanged } from "@/hooks/usePendingCount";
import {
  type BatchItemResult,
  batchMessages,
  confirmPayload,
  type Draft,
  type Drafts,
  initialDraft,
  tallyResults,
} from "./inboxModel";
import type { PendingItem, ReviewCard } from "./pendingTransactionForm";

export type InboxCategory = { id: string; name: string; parentId: string | null };
export type InboxPerson = { id: string; name: string };

type Loaded = {
  items: PendingItem[];
  cards: ReviewCard[];
  categories: InboxCategory[];
  people: InboxPerson[];
};

async function fetchJson(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(url);
  return response.json();
}

async function postBatch(body: unknown): Promise<BatchItemResult[]> {
  const response = await fetch("/api/pending-transactions/batch", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => {
    throw new Error("Sem conexão com o servidor");
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "Não foi possível registrar as compras");
  return data.results ?? [];
}

function showMessages(results: BatchItemResult[]) {
  const tally = tallyResults(results);
  const messages = batchMessages(tally);
  if (messages.success) toast.success(messages.success);
  if (messages.warning) toast.warning(messages.warning);
  if (messages.error) toast.error(messages.error);
  return tally;
}

/** Loads the inbox and resolves purchases in batches, keeping one draft per purchase. */
export function useInbox() {
  const [data, setData] = useState<Loaded | null>(null);
  const [drafts, setDrafts] = useState<Drafts>({});
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([
      fetchJson("/api/pending-transactions"),
      fetchJson("/api/credit-cards"),
      fetchJson("/api/categories"),
      fetchJson("/api/people"),
    ])
      .then(([pending, creditCards, categoryList, peopleList]) => {
        const items: PendingItem[] = pending.pending ?? [];
        setDrafts(Object.fromEntries(items.map((item) => [item.id, initialDraft(item)])));
        setData({
          items,
          cards: creditCards.cards ?? [],
          categories: categoryList.categories ?? [],
          people: peopleList.people ?? [],
        });
      })
      .catch(() => setFailed(true));
  }, []);

  const updateDraft = useCallback((ids: string[], patch: Partial<Draft>) => {
    setDrafts((current) => {
      const next = { ...current };
      for (const id of ids) next[id] = { ...next[id], ...patch };
      return next;
    });
  }, []);

  /**
   * Confirms and discards the given purchases; those that fail stay in the inbox. `overrides` are
   * choices made in the same click, before the draft state has caught up.
   */
  async function resolve(
    confirmIds: string[],
    discardIds: string[],
    overrides: Drafts = {},
  ): Promise<boolean> {
    if (!data || busy || confirmIds.length + discardIds.length === 0) return false;
    const byId = new Map(data.items.map((item) => [item.id, item]));
    const confirm = confirmIds.flatMap((id) => {
      const item = byId.get(id);
      return item ? [confirmPayload(item, overrides[id] ?? drafts[id], data.cards)] : [];
    });

    setBusy(true);
    try {
      const tally = showMessages(await postBatch({ confirm, discard: discardIds }));
      const removed = new Set(tally.removed);
      setData((current) =>
        current ? { ...current, items: current.items.filter((i) => !removed.has(i.id)) } : current,
      );
      if (removed.size > 0) notifyPendingChanged();
      return tally.failed.length === 0;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Sem conexão com o servidor");
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { data, drafts, failed, busy, updateDraft, resolve };
}
