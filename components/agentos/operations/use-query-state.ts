"use client";

import { useCallback } from "react";
import { useSearchParams } from "next/navigation";

/**
 * 筛选和下钻位置放在地址里，刷新、后退和分享链接都能回到同一处。
 * 直接改浏览器地址，不请求服务端，连续点击时也不会丢掉前一次的改动。
 */
export function useQueryState() {
  const params = useSearchParams();

  const setQuery = useCallback(
    (patch: Record<string, string | string[] | undefined>, mode: "push" | "replace" = "replace") => {
      const next = new URLSearchParams(window.location.search);
      Object.entries(patch).forEach(([key, value]) => {
        const text = Array.isArray(value) ? value.join(",") : value;
        if (text) next.set(key, text);
        else next.delete(key);
      });
      const query = next.toString();
      const url = query ? `${window.location.pathname}?${query}` : window.location.pathname;
      if (mode === "push") window.history.pushState(null, "", url);
      else window.history.replaceState(null, "", url);
    },
    []
  );

  return { params, setQuery };
}

export function readList(value: string | null): string[] {
  return value ? value.split(",").filter(Boolean) : [];
}
