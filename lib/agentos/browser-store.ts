"use client";

import { useSyncExternalStore } from "react";

/** 存在浏览器里的一份数据：刷新后还在，多处同时更新。 */
export function createBrowserStore<T>(key: string, initial: T, revive: (stored: T) => T = (stored) => stored) {
  let loaded = false;
  let state = initial;
  const listeners = new Set<() => void>();

  const get = () => {
    if (!loaded && typeof window !== "undefined") {
      loaded = true;
      try {
        const raw = window.localStorage.getItem(key);
        if (raw) state = revive(JSON.parse(raw) as T);
      } catch {
        state = initial;
      }
    }
    return state;
  };

  const set = (update: (current: T) => T) => {
    const next = update(get());
    if (next === state) return;
    state = next;
    try {
      window.localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // 无痕窗口写不进去时，只在本次页面里生效。
    }
    listeners.forEach((listener) => listener());
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  const use = () => useSyncExternalStore(subscribe, get, () => initial);

  return { get, set, use };
}
