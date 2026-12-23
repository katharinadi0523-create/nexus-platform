"use client";

import { currentTimestamp } from "@/lib/agentos/agent-store";
import { createBrowserStore } from "@/lib/agentos/browser-store";
import type { PermissionConfig } from "@/lib/agentos/permission-rules";
import { INITIAL_AGENT_OVERRIDES, INITIAL_SPACE_PERMISSION_CONFIG } from "@/lib/mock/agentos/security";

export interface AgentOverride {
  config: PermissionConfig;
  updatedAt: string;
}

/** 本空间的默认策略，以及单独设置过的 Agent。安全防护页和 Agent 详情共用。 */
const store = createBrowserStore<{ space: PermissionConfig; agents: Record<string, AgentOverride> }>("agentos.security.v1", {
  space: INITIAL_SPACE_PERMISSION_CONFIG,
  agents: Object.fromEntries(INITIAL_AGENT_OVERRIDES.map(({ agent, config, updatedAt }) => [agent.id, { config, updatedAt }])),
});

export const useSecurityPolicies = store.use;

export function saveSpacePolicy(space: PermissionConfig) {
  store.set((current) => ({ ...current, space }));
}

export function saveAgentPolicy(agentId: string, config: PermissionConfig) {
  store.set((current) => ({ ...current, agents: { ...current.agents, [agentId]: { config, updatedAt: currentTimestamp() } } }));
}

/** 去掉单独设置，回到本空间的默认策略。 */
export function resetAgentPolicy(agentId: string) {
  store.set((current) => ({ ...current, agents: Object.fromEntries(Object.entries(current.agents).filter(([id]) => id !== agentId)) }));
}
