"use client";

import { useSyncExternalStore } from "react";

export interface Workspace {
  id: string;
  name: string;
  /** 刚创建、还没有任何 Agent 的空间 */
  isNew?: boolean;
}

export const WORKSPACES: Workspace[] = [
  { id: "agent", name: "中国电子云/研发中心/Agent空间" },
  { id: "delivery", name: "中国电子云/业务交付/生产空间" },
  { id: "new", name: "中国电子云/业务交付/新建空间", isNew: true },
];

let currentId = WORKSPACES[0].id;
const listeners = new Set<() => void>();

export function selectWorkspace(id: string) {
  currentId = id;
  listeners.forEach((listener) => listener());
}

export function useCurrentWorkspace(): Workspace {
  const id = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => currentId,
    () => WORKSPACES[0].id
  );
  return WORKSPACES.find((item) => item.id === id) ?? WORKSPACES[0];
}
