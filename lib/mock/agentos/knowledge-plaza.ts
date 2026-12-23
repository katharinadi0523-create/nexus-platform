"use client";

import { createBrowserStore } from "@/lib/agentos/browser-store";
import { KNOWLEDGE_PLAZA_ITEMS } from "./knowledge-plaza-items";

export type KnowledgeResourceType = "knowledge" | "database" | "memory";
export type KnowledgePublisherType = "platform" | "org";
/** open：直接添加；apply：发布方同意后才能用 */
export type KnowledgeAccess = "open" | "apply";
export type KnowledgeUsage = "none" | "pending" | "added";

export interface PlazaDocument {
  name: string;
  size: string;
  updatedAt: string;
}

export interface PlazaDatabaseField {
  name: string;
  type: string;
  description: string;
}

export interface PlazaDatabaseTable {
  name: string;
  description: string;
  fields: PlazaDatabaseField[];
}

export interface PlazaMemory {
  path: string;
  content: string;
}

interface PlazaItemBase {
  id: string;
  name: string;
  description: string;
  category: string;
  publisherType: KnowledgePublisherType;
  publisher: string;
  updatedAt: string;
  access: KnowledgeAccess;
  /** 正在使用它的智能体数 */
  agentCount: number;
  /** 适合问什么 */
  questions: string[];
}

export type KnowledgePlazaItem = PlazaItemBase &
  (
    | { type: "knowledge"; documentCount: number; documents: PlazaDocument[] }
    | { type: "database"; databaseType: string; tables: PlazaDatabaseTable[] }
    | { type: "memory"; memories: PlazaMemory[] }
  );

export const KNOWLEDGE_RESOURCE_TYPES: { value: KnowledgeResourceType; label: string }[] = [
  { value: "knowledge", label: "知识库" },
  { value: "database", label: "数据库" },
  { value: "memory", label: "记忆库" },
];

export const knowledgePlazaItems = KNOWLEDGE_PLAZA_ITEMS;

interface UsageRecord {
  usage: Exclude<KnowledgeUsage, "none">;
  /** 申请时写的用途 */
  purpose?: string;
}

const store = createBrowserStore<Record<string, UsageRecord>>("agentos.knowledge-plaza.v1", {
  "kb-policy": { usage: "added" },
  "db-supplier": { usage: "pending", purpose: "供应商询价 Agent 需要核对准入状态。" },
});
export const useKnowledgeUsage = store.use;

export function addKnowledgeToSpace(id: string) {
  store.set((records) => ({ ...records, [id]: { usage: "added" } }));
}

export function applyForKnowledge(id: string, purpose: string) {
  store.set((records) => ({ ...records, [id]: { usage: "pending", purpose } }));
}

/** 移出空间或撤回申请。 */
export function clearKnowledgeUsage(id: string) {
  store.set((records) => Object.fromEntries(Object.entries(records).filter(([key]) => key !== id)));
}
