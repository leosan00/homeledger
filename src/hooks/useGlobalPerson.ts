"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

export type Person = { id: string; name: string };

const COOKIE = "global-person-id";

function readCookie(): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(new RegExp(`(?:^|; )${COOKIE}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : "";
}

function writeCookie(value: string) {
  // biome-ignore lint/suspicious/noDocumentCookie: CookieStore API lacks Safari/Firefox support
  document.cookie = `${COOKIE}=${encodeURIComponent(value)}; path=/; max-age=31536000; SameSite=Lax`;
}

/**
 * The household member whose data every page shows ("" = the whole household). Kept in a
 * cookie so server components read the same choice; changing it refreshes the route.
 */
export function useGlobalPerson() {
  const router = useRouter();
  const [people, setPeople] = useState<Person[]>([]);
  const [personId, setPersonIdState] = useState("");

  useEffect(() => {
    setPersonIdState(readCookie());
    fetch("/api/people")
      .then((r) => (r.ok ? r.json() : { people: [] }))
      .then((d) => setPeople(d.people ?? []))
      .catch(() => {});
  }, []);

  const setPersonId = useCallback(
    (value: string) => {
      setPersonIdState(value);
      writeCookie(value);
      router.refresh();
    },
    [router],
  );

  return { people, personId, setPersonId };
}
