"use client";

import { createBrowserStore } from "@/lib/agentos/browser-store";
import type { PublishScope } from "@/lib/agentos/publish-scope";
import type { CapabilityFile, ConnectorTool } from "@/lib/agentos/api-capability";

interface GeneratedBase {
  id: string;
  name: string;
  displayName: string;
  description: string;
  host: string;
  credentialId?: string;
  createdAt: string;
}

export interface GeneratedSkill extends GeneratedBase {
  envKey?: string;
  files: CapabilityFile[];
}

export interface GeneratedConnector extends GeneratedBase {
  tools: ConnectorTool[];
  published: boolean;
  /** 上架后谁能看到 */
  scope?: PublishScope;
}

/** 从 API 创建出来的技能和连接器。技能、连接器页和 Agent 配置都从这里取。 */
const store = createBrowserStore<{ skills: GeneratedSkill[]; connectors: GeneratedConnector[] }>("agentos.generated.v1", { skills: [], connectors: [] });

export const useGeneratedCapabilities = store.use;

export function getGeneratedSkill(name: string) {
  return store.get().skills.find((skill) => skill.name === name.trim());
}

const upsert = <T extends { name: string }>(list: T[], item: T) => [item, ...list.filter((other) => other.name !== item.name)];

export function saveGeneratedSkill(skill: GeneratedSkill) {
  store.set((current) => ({ ...current, skills: upsert(current.skills, skill) }));
}

export function saveGeneratedConnector(connector: GeneratedConnector) {
  store.set((current) => ({ ...current, connectors: upsert(current.connectors, connector) }));
}

export function publishGeneratedConnector(id: string, published: boolean, scope?: PublishScope) {
  store.set((current) => ({ ...current, connectors: current.connectors.map((item) => (item.id === id ? { ...item, published, scope } : item)) }));
}
