"use client";

import { useCallback } from "react";
import { useSearchParams } from "next/navigation";

export function useQueryState() {
  const params = useSearchParams();

  const setQuery = useCallback((patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams(window.location.search);
    Object.entries(patch).forEach(([key, value]) => {
      if (value) next.set(key, value);
      else next.delete(key);
    });
    const query = next.toString();
    const url = query ? `${window.location.pathname}?${query}` : window.location.pathname;
    window.history.replaceState(null, "", url);
  }, []);

  return { params, setQuery };
}

export function currentListHref() {
  return `${window.location.pathname}${window.location.search}`;
}

export function safeBackHref(from: string | null) {
  if (!from || from[0] !== "/" || from[1] === "/" || from[1] === "\\") return "/trace";
  return from;
}
