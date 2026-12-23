"use client";

import { createBrowserStore } from "@/lib/agentos/browser-store";
import { formatDateTime } from "@/lib/agentos/format";
import { MEMORY_STORE_SEEDS } from "./memory-store-seeds";

export type MemoryStoreKind = "shared" | "builtin";
export type MemoryAccess = "read_only" | "read_write";
export type MemoryOperation = "created" | "modified" | "deleted";
export type MemoryActorType = "user" | "agent" | "dream";

export interface MemoryActor {
  type: MemoryActorType;
  name: string;
  /** 智能体写入时所在的会话 */
  session?: string;
}

export interface MemoryItem {
  id: string;
  /** 以 / 开头的完整路径 */
  path: string;
  content: string;
}

/** 一次写入留下的记录。写入后不再变，擦除只清空内容。 */
export interface MemoryVersion {
  id: string;
  memoryId: string;
  operation: MemoryOperation;
  path: string;
  /** 删除记录和已擦除的版本没有内容 */
  content: string | null;
  actor: MemoryActor;
  createdAt: string;
  redacted?: { by: string; at: string };
}

export interface MemoryMount {
  agentId: string;
  access: MemoryAccess;
  instructions: string;
  updatedAt: string;
}

export interface MemoryStore {
  id: string;
  name: string;
  description: string;
  kind: MemoryStoreKind;
  creator: string;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
  memories: MemoryItem[];
  /** 新的在前 */
  versions: MemoryVersion[];
  mounts: MemoryMount[];
}

export interface MemoryStoreInput {
  name: string;
  description: string;
}

export type MemoryDraft = Pick<MemoryItem, "path" | "content">;

export interface MemoryChange {
  path: string;
  /** null 表示删除这条记忆 */
  content: string | null;
}

export const MEMORY_CONTENT_MAX_BYTES = 100_000;
export const MEMORY_INSTRUCTIONS_MAX_LENGTH = 4096;
export const MOUNTS_PER_AGENT = 8;
export const CURRENT_USER = "邸若楠";

const store = createBrowserStore<MemoryStore[]>("agentos.memory-stores.v1", MEMORY_STORE_SEEDS);
export const useMemoryStores = store.use;

export function useMemoryStore(id: string) {
  return useMemoryStores().find((item) => item.id === id);
}

let sequence = 0;
function createId(prefix: string) {
  sequence += 1;
  return `${prefix}-${Date.now().toString(36)}${sequence.toString(36)}`;
}

const now = () => formatDateTime(Date.now());
const currentUser = (): MemoryActor => ({ type: "user", name: CURRENT_USER });

function patchStore(id: string, update: (current: MemoryStore) => MemoryStore) {
  store.set((stores) => stores.map((item) => (item.id === id && !item.archivedAt ? update(item) : item)));
}

function createVersion(
  memory: MemoryItem,
  operation: MemoryOperation,
  actor: MemoryActor,
  createdAt: string
): MemoryVersion {
  return {
    id: createId("memver"),
    memoryId: memory.id,
    operation,
    path: memory.path,
    content: operation === "deleted" ? null : memory.content,
    actor,
    createdAt,
  };
}

/** 按路径新增、覆盖或删除一批记忆，每处变化各留一条版本。 */
function withChanges(current: MemoryStore, changes: MemoryChange[], actor: MemoryActor): MemoryStore {
  const at = now();
  const memories = [...current.memories];
  const versions: MemoryVersion[] = [];

  for (const { path, content } of changes) {
    const index = memories.findIndex((item) => item.path === path);
    const existing = memories[index];
    if (content === null) {
      if (!existing) continue;
      memories.splice(index, 1);
      versions.unshift(createVersion(existing, "deleted", actor, at));
    } else if (!existing) {
      const memory = { id: createId("mem"), path, content };
      memories.push(memory);
      versions.unshift(createVersion(memory, "created", actor, at));
    } else if (existing.content !== content) {
      const memory = { ...existing, content };
      memories[index] = memory;
      versions.unshift(createVersion(memory, "modified", actor, at));
    }
  }

  if (versions.length === 0) return current;
  return { ...current, memories, versions: [...versions, ...current.versions], updatedAt: at };
}

export function addMemoryStore(input: MemoryStoreInput, drafts: MemoryDraft[]) {
  const at = now();
  const empty: MemoryStore = {
    id: createId("store"),
    ...input,
    kind: "shared",
    creator: CURRENT_USER,
    createdAt: at,
    updatedAt: at,
    memories: [],
    versions: [],
    mounts: [],
  };
  const created = withChanges(empty, drafts, currentUser());
  store.set((stores) => [created, ...stores]);
  return created;
}

export function updateMemoryStore(id: string, input: MemoryStoreInput) {
  patchStore(id, (current) => ({ ...current, ...input, updatedAt: now() }));
}

export function archiveMemoryStore(id: string) {
  patchStore(id, (current) => ({ ...current, archivedAt: now() }));
}

export function removeMemoryStore(id: string) {
  store.set((stores) => stores.filter((item) => item.id !== id));
}

export function applyMemoryChanges(storeId: string, changes: MemoryChange[], actor: MemoryActor = currentUser()) {
  patchStore(storeId, (current) => withChanges(current, changes, actor));
}

/** 修改内容或路径；都没变就不留版本。 */
export function updateMemory(storeId: string, memoryId: string, draft: MemoryDraft) {
  patchStore(storeId, (current) => {
    const existing = current.memories.find((item) => item.id === memoryId);
    if (!existing || (existing.path === draft.path && existing.content === draft.content)) return current;
    const at = now();
    const memory = { ...existing, ...draft };
    return {
      ...current,
      memories: current.memories.map((item) => (item.id === memoryId ? memory : item)),
      versions: [createVersion(memory, "modified", currentUser(), at), ...current.versions],
      updatedAt: at,
    };
  });
}

/** 把某个版本的内容写回去。记忆已被删除时重新创建。 */
export function restoreMemoryVersion(storeId: string, version: MemoryVersion) {
  const { content, memoryId, path } = version;
  if (content === null) return;
  const alive = store.get().find((item) => item.id === storeId)?.memories.some((item) => item.id === memoryId);
  if (alive) {
    updateMemory(storeId, memoryId, { path, content });
    return;
  }
  patchStore(storeId, (current) => {
    const at = now();
    const memory: MemoryItem = { id: memoryId, path, content };
    return {
      ...current,
      memories: [...current.memories, memory],
      versions: [createVersion(memory, "created", currentUser(), at), ...current.versions],
      updatedAt: at,
    };
  });
}

/** 清空一个历史版本的内容，保留谁在什么时候改过。归档的库也允许擦除。 */
export function redactMemoryVersion(storeId: string, versionId: string) {
  const redacted = { by: CURRENT_USER, at: now() };
  store.set((stores) =>
    stores.map((item) =>
      item.id === storeId
        ? {
            ...item,
            versions: item.versions.map((version) =>
              version.id === versionId ? { ...version, content: null, redacted } : version
            ),
          }
        : item
    )
  );
}

export function saveMemoryMount(storeId: string, mount: Omit<MemoryMount, "updatedAt">) {
  patchStore(storeId, (current) => {
    const next = { ...mount, updatedAt: now() };
    const exists = current.mounts.some((item) => item.agentId === mount.agentId);
    return {
      ...current,
      mounts: exists
        ? current.mounts.map((item) => (item.agentId === mount.agentId ? next : item))
        : [next, ...current.mounts],
    };
  });
}

export function removeMemoryMount(storeId: string, agentId: string) {
  patchStore(storeId, (current) => ({
    ...current,
    mounts: current.mounts.filter((item) => item.agentId !== agentId),
  }));
}

/** 一条记忆的全部版本，新的在前。 */
export function memoryVersions(current: MemoryStore, memoryId: string) {
  return current.versions.filter((version) => version.memoryId === memoryId);
}

/** 同一条记忆的上一个版本，用来对比。 */
export function previousVersion(current: MemoryStore, version: MemoryVersion) {
  const versions = memoryVersions(current, version.memoryId);
  return versions[versions.findIndex((item) => item.id === version.id) + 1];
}

/** 是不是某条现存记忆的当前内容。当前内容不能擦除，也不用恢复。 */
export function isCurrentVersion(current: MemoryStore, version: MemoryVersion) {
  return (
    current.memories.some((item) => item.id === version.memoryId) &&
    memoryVersions(current, version.memoryId)[0]?.id === version.id
  );
}

/** 路径统一成 /目录/名称.md；不合法时返回 error。 */
export function normalizeMemoryPath(input: string): { path: string; error?: string } {
  const segments = input.trim().split("/").map((segment) => segment.trim()).filter(Boolean);
  if (segments.length === 0) return { path: "", error: "请输入路径" };
  if (segments.some((segment) => segment === "." || segment === "..")) return { path: "", error: "路径不能包含 . 或 .." };
  const joined = `/${segments.join("/")}`;
  return { path: /\.md$/i.test(joined) ? joined : `${joined}.md` };
}

export function memoryContentError(content: string) {
  if (!content.trim()) return "请输入内容";
  return new TextEncoder().encode(content).length > MEMORY_CONTENT_MAX_BYTES ? "单条记忆不能超过 100 KB" : undefined;
}
