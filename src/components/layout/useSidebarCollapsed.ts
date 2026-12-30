"use client";

import { useCallback, useEffect, useState } from "react";

export const SIDEBAR_STORAGE_KEY = "homeledger:sidebar-collapsed";

/** Desktop widths where a full sidebar squeezes the page (lg up to, not including, xl). */
const NARROW_DESKTOP = "(min-width: 1024px) and (max-width: 1279px)";

/** The user's saved choice wins; with none, the sidebar starts collapsed on narrow desktops. */
export function resolveCollapsed(saved: boolean | null, narrow: boolean): boolean {
  return saved ?? narrow;
}

function readSaved(): boolean | null {
  const value = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
  if (value === null) return null;
  return value === "1";
}

function useNarrowDesktop(): boolean {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const query = window.matchMedia(NARROW_DESKTOP);
    setNarrow(query.matches);
    const onChange = (e: MediaQueryListEvent) => setNarrow(e.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);
  return narrow;
}

/**
 * Whether the desktop sidebar shows icons only. Saved in localStorage; ⌘B / Ctrl+B toggles it.
 * Starts expanded on the server and settles after mount (the sidebar is hidden below lg anyway).
 */
export function useSidebarCollapsed() {
  const narrow = useNarrowDesktop();
  const [saved, setSaved] = useState<boolean | null>(null);
  useEffect(() => setSaved(readSaved()), []);

  const collapsed = resolveCollapsed(saved, narrow);

  const toggle = useCallback(() => {
    const next = !collapsed;
    setSaved(next);
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
  }, [collapsed]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "b" || !(e.metaKey || e.ctrlKey)) return;
      e.preventDefault();
      toggle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle]);

  return { collapsed, toggle };
}
