"use client";

import { useSyncExternalStore } from "react";
import { formatDateTime } from "@/lib/agentos/format";
import { agentDetails, type AgentDetail } from "@/lib/mock/agentos/agent-details";
import { agentRecords, type AgentRecord } from "@/lib/mock/agentos/agents";

interface AgentChanges {
  created: AgentRecord[];
  removed: string[];
  patches: Record<string, Partial<AgentRecord>>;
  details: Record<string, AgentDetail>;
}

interface AgentState {
  agents: AgentRecord[];
  details: Record<string, AgentDetail>;
}

const STORAGE_KEY = "agentos.agents.v1";
const EMPTY: AgentChanges = { created: [], removed: [], patches: {}, details: {} };
const INITIAL: AgentState = { agents: agentRecords, details: agentDetails };

let changes: AgentChanges | undefined;
let state = INITIAL;
const listeners = new Set<() => void>();

function build(next: AgentChanges): AgentState {
  return {
    agents: [...next.created, ...agentRecords]
      .filter((agent) => !next.removed.includes(agent.id))
      .map((agent) => ({ ...agent, ...next.patches[agent.id] })),
    details: { ...agentDetails, ...next.details },
  };
}

function load(): AgentChanges {
  if (changes) return changes;
  try {
    changes = { ...EMPTY, ...(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}") as Partial<AgentChanges>) };
  } catch {
    changes = EMPTY;
  }
  state = build(changes);
  return changes;
}

function commit(next: AgentChanges) {
  changes = next;
  state = build(next);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  load();
  return state;
}

/** 本空间的 Agent，包括刚新建和纳管的。 */
export function useAgents() {
  return useSyncExternalStore(subscribe, getSnapshot, () => INITIAL).agents;
}

/** 按 Agent id 取详情，列表页一次要用多个时用它。 */
export function useAgentDetails() {
  return useSyncExternalStore(subscribe, getSnapshot, () => INITIAL).details;
}

export function useAgent(id: string) {
  const { agents, details } = useSyncExternalStore(subscribe, getSnapshot, () => INITIAL);
  return { agent: agents.find((agent) => agent.id === id), detail: details[id] };
}

/** 在事件或 effect 里取一次，不订阅变化。 */
export function getAgent(id: string) {
  load();
  return state.agents.find((agent) => agent.id === id);
}

export function addAgent(agent: AgentRecord, detail?: AgentDetail) {
  const current = load();
  commit({
    ...current,
    created: [agent, ...current.created],
    details: detail ? { ...current.details, [agent.id]: detail } : current.details,
  });
}

export function updateAgent(id: string, patch: Partial<AgentRecord>) {
  const current = load();
  commit({ ...current, patches: { ...current.patches, [id]: { ...current.patches[id], ...patch } } });
}

export function updateAgentDetail(id: string, patch: Partial<AgentDetail>) {
  const current = load();
  const base = current.details[id] ?? agentDetails[id];
  if (!base) return;
  commit({ ...current, details: { ...current.details, [id]: { ...base, ...patch } } });
}

export function removeAgent(id: string) {
  const current = load();
  commit({ ...current, removed: [...current.removed, id] });
}

/** 操作发生时的时间，格式和列表一致。 */
export function currentTimestamp() {
  return formatDateTime(Date.now());
}

export const CURRENT_USER = "邸若楠";
