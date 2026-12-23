"use client";

import { useMemo } from "react";
import { createAccessKey, maskAccessKey } from "@/lib/agentos/access-key";
import { CURRENT_USER, useAgentDetails, useAgents } from "@/lib/agentos/agent-store";
import { createBrowserStore } from "@/lib/agentos/browser-store";
import { formatDateTime } from "@/lib/agentos/format";
import type { AgentDetail } from "@/lib/mock/agentos/agent-details";
import type { AgentRecord } from "@/lib/mock/agentos/agents";

export type GatewayScopeMode = "none" | "specified" | "all";

export const GATEWAY_SCOPE_OPTIONS: { value: GatewayScopeMode; label: string }[] = [
  { value: "none", label: "不开放" },
  { value: "specified", label: "指定" },
  { value: "all", label: "全部" },
];

export const GATEWAY_RESOURCE_KINDS = [
  { key: "skill", label: "技能", allHint: "本空间所有已发布的技能，包括以后新增的" },
  { key: "connector", label: "连接器", allHint: "本空间所有已发布的连接器，包括以后新增的" },
  { key: "knowledge", label: "知识库", allHint: "本空间所有知识库，包括以后新增的" },
] as const;

export type GatewayResourceKind = (typeof GATEWAY_RESOURCE_KINDS)[number]["key"];

export function gatewayResourceKindLabel(kind: GatewayResourceKind) {
  return GATEWAY_RESOURCE_KINDS.find((item) => item.key === kind)?.label ?? kind;
}

export interface GatewayResource {
  id: string;
  name: string;
}

export const GATEWAY_RESOURCES: Record<GatewayResourceKind, GatewayResource[]> = {
  skill: [
    { id: "skill-policy", name: "制度流程查询" },
    { id: "skill-compliance", name: "合规审查技能包" },
    { id: "skill-hr", name: "入职材料归集" },
    { id: "skill-ops", name: "运维日报生成" },
  ],
  connector: [
    { id: "conn-project", name: "项目管理系统" },
    { id: "conn-kb", name: "企业知识库" },
    { id: "conn-supplier", name: "供应商查询" },
    { id: "conn-mail", name: "邮件网关" },
  ],
  knowledge: [
    { id: "kb-transformer", name: "Transformer 架构详解" },
    { id: "kb-rag", name: "RAG 检索增强生成技术" },
    { id: "kb-agent", name: "AI Agent 设计模式" },
    { id: "kb-llm", name: "大语言模型原理与实践" },
  ],
};

export const GATEWAY_URL = "https://ai.example.com/gateway/v1/spaces/agent-space";

export const GATEWAY_MCP_SNIPPET = `{
  "mcpServers": {
    "agent-space": {
      "url": "${GATEWAY_URL}",
      "headers": {
        "Authorization": "Bearer \${GATEWAY_KEY}"
      }
    }
  }
}`;

export interface GatewayScope {
  mode: GatewayScopeMode;
  selectedIds: string[];
}

export type GatewayScopes = Record<GatewayResourceKind, GatewayScope>;

/** 新加的 Key 什么都不能用，按需要勾选。 */
export const EMPTY_GATEWAY_SCOPES: GatewayScopes = {
  skill: { mode: "none", selectedIds: [] },
  connector: { mode: "none", selectedIds: [] },
  knowledge: { mode: "none", selectedIds: [] },
};

export const DEFAULT_GATEWAY_RATE = 60;
export const DEFAULT_GATEWAY_TIMEOUT = 30;

/** 选了“指定”却没勾资源的类型。没有就返回 undefined。 */
export function findIncompleteScope(scopes: GatewayScopes): GatewayResourceKind | undefined {
  return GATEWAY_RESOURCE_KINDS.find(
    ({ key }) => scopes[key].mode === "specified" && scopes[key].selectedIds.length === 0
  )?.key;
}

export function summarizeGatewayScopes(scopes: GatewayScopes) {
  const parts = GATEWAY_RESOURCE_KINDS.flatMap(({ key, label }) => {
    const scope = scopes[key];
    if (scope.mode === "none") return [];
    return [`${label} ${scope.mode === "all" ? "全部" : scope.selectedIds.length}`];
  });
  return parts.length > 0 ? parts.join("、") : "未开放";
}

/** 逐类列出资源名称，不开放的类型不列。 */
export function listGatewayScopes(scopes: GatewayScopes) {
  return GATEWAY_RESOURCE_KINDS.flatMap(({ key, label }) => {
    const scope = scopes[key];
    if (scope.mode === "none") return [];
    const names = GATEWAY_RESOURCES[key].filter((item) => scope.selectedIds.includes(item.id)).map((item) => item.name);
    return [{ kind: key, text: `${label}：${scope.mode === "all" ? "全部" : names.join("、")}` }];
  });
}

export type GatewayKeyType = "gateway" | "agent";

export const GATEWAY_KEY_TYPE_LABEL: Record<GatewayKeyType, string> = {
  gateway: "网关 Key",
  agent: "Agent 接入凭证",
};

/** 在资源网关里创建的 Key。 */
export interface GatewayKeyRecord {
  id: string;
  name: string;
  masked: string;
  owner: string;
  createdAt: string;
}

export interface GatewayClient {
  id: string;
  /** 哪台机器或哪个系统 */
  source: string;
  /** 用什么程序连的 */
  program: string;
}

export interface GatewayCall {
  id: string;
  at: string;
  source: string;
  kind: GatewayResourceKind;
  resource: string;
  /** 没有就是成功 */
  failReason?: string;
  durationMs: number;
}

interface GatewayKeySettings {
  enabled: boolean;
  scopes: GatewayScopes;
  ratePerMinute: number;
  timeoutSec: number;
  clients: GatewayClient[];
}

interface GatewayKeyHistory {
  /** 近 7 天，最后一个是今天 */
  calls: number[];
  fails: number[];
  lastUsedAt: string;
  sources: string[];
  resources: [GatewayResourceKind, string][];
  failReason: string;
}

export interface GatewayKey extends GatewayKeySettings {
  id: string;
  type: GatewayKeyType;
  name: string;
  masked: string;
  owner: string;
  createdAt?: string;
  agent?: AgentRecord;
  lastUsedAt?: string;
  /** 近 7 天，最后一个是今天 */
  calls: number[];
  fails: number[];
  todayCalls: number;
  todayFails: number;
}

export const GATEWAY_TREND_LABELS = ["12-17", "12-18", "12-19", "12-20", "12-21", "12-22", "12-23"];
const NO_CALLS = GATEWAY_TREND_LABELS.map(() => 0);

const pick = (...selectedIds: string[]): GatewayScope => ({ mode: "specified", selectedIds });
const ALL: GatewayScope = { mode: "all", selectedIds: [] };
const NONE: GatewayScope = { mode: "none", selectedIds: [] };

const agentKeyId = (agentId: string) => `agent-${agentId}`;

interface GatewayState {
  enabled: boolean;
  records: GatewayKeyRecord[];
  settings: Record<string, GatewayKeySettings>;
}

const INITIAL: GatewayState = {
  enabled: true,
  records: [
    { id: "gk-legal", name: "法务业务系统", masked: "af-K7QW********M3XT", owner: "赵士杰", createdAt: "2026-12-08 10:20" },
    { id: "gk-report", name: "经营报表", masked: "af-T9RB********8HZC", owner: "Rowan", createdAt: "2026-12-10 15:42" },
    { id: "gk-leiyanyan", name: "雷艳艳的 Claude Code", masked: "af-2NVD********Y6PG", owner: "雷艳艳", createdAt: "2026-12-14 09:05" },
  ],
  settings: {
    "gk-legal": {
      enabled: true,
      scopes: { skill: NONE, connector: pick("conn-project", "conn-supplier"), knowledge: pick("kb-rag") },
      ratePerMinute: 120,
      timeoutSec: 30,
      clients: [
        { id: "gw-contract", source: "合同审批系统", program: "业务系统" },
        { id: "gw-seal", source: "用印管理系统", program: "业务系统" },
      ],
    },
    "gk-report": {
      enabled: true,
      scopes: { skill: NONE, connector: NONE, knowledge: ALL },
      ratePerMinute: 60,
      timeoutSec: 60,
      clients: [{ id: "gw-bi", source: "报表服务器", program: "Python 脚本" }],
    },
    "gk-leiyanyan": {
      enabled: true,
      scopes: { skill: pick("skill-policy", "skill-compliance"), connector: pick("conn-project"), knowledge: NONE },
      ratePerMinute: 30,
      timeoutSec: 30,
      clients: [{ id: "gw-leiyanyan", source: "leiyanyan-macbook", program: "Claude Code" }],
    },
    [agentKeyId("cli-deploy")]: {
      enabled: true,
      scopes: { skill: pick("skill-ops"), connector: pick("conn-project", "conn-mail"), knowledge: NONE },
      ratePerMinute: 60,
      timeoutSec: 30,
      clients: [],
    },
    [agentKeyId("cli-code")]: {
      enabled: true,
      scopes: { skill: pick("skill-policy"), connector: NONE, knowledge: pick("kb-agent", "kb-llm") },
      ratePerMinute: 60,
      timeoutSec: 30,
      clients: [],
    },
  },
};

const HISTORY: Record<string, GatewayKeyHistory> = {
  "gk-legal": {
    calls: [52, 61, 55, 70, 76, 66, 58],
    fails: [1, 2, 1, 3, 2, 3, 2],
    lastUsedAt: "2026-12-23 09:57",
    sources: ["合同审批系统", "用印管理系统", "合同审批系统"],
    resources: [["connector", "供应商查询"], ["connector", "项目管理系统"], ["knowledge", "RAG 检索增强生成技术"]],
    failReason: "上游超时",
  },
  "gk-report": {
    calls: [38, 40, 41, 49, 52, 46, 41],
    fails: [2, 2, 1, 3, 2, 2, 1],
    lastUsedAt: "2026-12-23 09:50",
    sources: ["报表服务器"],
    resources: [["knowledge", "大语言模型原理与实践"], ["knowledge", "AI Agent 设计模式"]],
    failReason: "超过每分钟请求数",
  },
  "gk-leiyanyan": {
    calls: [14, 18, 16, 21, 25, 22, 22],
    fails: [0, 1, 0, 1, 0, 1, 1],
    lastUsedAt: "2026-12-23 09:41",
    sources: ["leiyanyan-macbook"],
    resources: [["skill", "制度流程查询"], ["connector", "项目管理系统"], ["skill", "合规审查技能包"]],
    failReason: "没有开放这个资源",
  },
  [agentKeyId("cli-deploy")]: {
    calls: [16, 17, 18, 20, 22, 20, 19],
    fails: [1, 1, 1, 1, 1, 1, 0],
    lastUsedAt: "2026-12-23 09:28",
    sources: ["build-server-02"],
    resources: [["connector", "项目管理系统"], ["skill", "运维日报生成"], ["connector", "邮件网关"]],
    failReason: "上游超时",
  },
  [agentKeyId("cli-code")]: {
    calls: [8, 10, 9, 12, 13, 11, 7],
    fails: [0, 0, 0, 0, 0, 0, 0],
    lastUsedAt: "2026-12-23 07:52",
    sources: ["zhoutianye-macbook"],
    resources: [["skill", "制度流程查询"], ["knowledge", "AI Agent 设计模式"]],
    failReason: "上游超时",
  },
};

const store = createBrowserStore<GatewayState>("agentos.resource-gateway.v4", INITIAL);

function defaultSettings(): GatewayKeySettings {
  return {
    enabled: true,
    scopes: EMPTY_GATEWAY_SCOPES,
    ratePerMinute: DEFAULT_GATEWAY_RATE,
    timeoutSec: DEFAULT_GATEWAY_TIMEOUT,
    clients: [],
  };
}

function withHistory(id: string) {
  const history = HISTORY[id];
  const calls = history?.calls ?? NO_CALLS;
  const fails = history?.fails ?? NO_CALLS;
  return { calls, fails, todayCalls: calls[calls.length - 1], todayFails: fails[fails.length - 1], lastUsedAt: history?.lastUsedAt };
}

function agentKey(state: GatewayState, agent: AgentRecord, detail: AgentDetail | undefined): GatewayKey {
  const id = agentKeyId(agent.id);
  const settings = state.settings[id] ?? defaultSettings();
  const online = agent.health === "running" && state.enabled && settings.enabled;
  return {
    ...settings,
    ...withHistory(id),
    id,
    type: "agent",
    name: detail?.connection?.credential ?? agent.name,
    masked: "af-********",
    owner: agent.owner,
    agent,
    clients: online ? [{ id: agent.id, source: detail?.connection?.nodeName ?? agent.location, program: agent.name }] : [],
  };
}

function createdKey(state: GatewayState, record: GatewayKeyRecord): GatewayKey {
  const settings = state.settings[record.id] ?? defaultSettings();
  return {
    ...settings,
    ...withHistory(record.id),
    ...record,
    type: "gateway",
    clients: state.enabled && settings.enabled ? settings.clients : [],
  };
}

export function useGatewayEnabled() {
  return store.use().enabled;
}

/** 能通过网关用资源的 Key：在这里创建的，加上本地 CLI Agent 的接入凭证。 */
export function useGatewayKeys(): GatewayKey[] {
  const state = store.use();
  const agents = useAgents();
  const details = useAgentDetails();

  return useMemo(() => {
    return [
      ...state.records.map((record) => createdKey(state, record)),
      ...agents.filter((agent) => agent.kind === "local-cli").map((agent) => agentKey(state, agent, details[agent.id])),
    ];
  }, [state, agents, details]);
}

export function useGatewayKey(id: string) {
  return useGatewayKeys().find((key) => key.id === id);
}

export function useAgentGatewayKey(agentId: string) {
  return useGatewayKey(agentKeyId(agentId));
}

export function gatewayKeyHref(id: string, tab?: string) {
  return `/resource-gateway/${id}${tab ? `?tab=${tab}` : ""}`;
}

/** 今天的调用，从最近一次往前排。只有调用信息，没有内容。 */
export function getTodayCalls(id: string): GatewayCall[] {
  const history = HISTORY[id];
  if (!history) return [];
  const count = history.calls[history.calls.length - 1];
  const fails = history.fails[history.fails.length - 1];
  const latest = new Date(history.lastUsedAt.replace(" ", "T"));
  const minutesToday = latest.getHours() * 60 + latest.getMinutes();
  const gap = Math.max(1, Math.floor(minutesToday / (count + 1)));
  const failEvery = fails > 0 ? Math.floor(count / fails) : 0;

  return Array.from({ length: count }, (_, index) => {
    const [kind, resource] = history.resources[index % history.resources.length];
    const failed = failEvery > 0 && index % failEvery === 3 && Math.floor(index / failEvery) < fails;
    return {
      id: `${id}-${index}`,
      at: formatDateTime(latest.getTime() - index * gap * 60_000),
      source: history.sources[index % history.sources.length],
      kind,
      resource,
      failReason: failed ? history.failReason : undefined,
      durationMs: 180 + ((index * 137) % 640),
    };
  });
}

export function setGatewayEnabled(enabled: boolean) {
  store.set((state) => ({ ...state, enabled }));
}

function patchKey(id: string, patch: Partial<GatewayKeySettings>) {
  store.set((state) => ({
    ...state,
    settings: { ...state.settings, [id]: { ...(state.settings[id] ?? defaultSettings()), ...patch } },
  }));
}

export function setGatewayKeyEnabled(id: string, enabled: boolean) {
  patchKey(id, { enabled });
}

export function saveGatewayKeyAccess(id: string, access: Pick<GatewayKeySettings, "scopes" | "ratePerMinute" | "timeoutSec">) {
  patchKey(id, access);
}

/** 创建一把 Key，返回只显示一次的明文。 */
export function createGatewayKey(name: string, access: Pick<GatewayKeySettings, "scopes" | "ratePerMinute">) {
  const secret = createAccessKey();
  const createdAt = Date.now();
  const record: GatewayKeyRecord = {
    id: `gk-${createdAt}`,
    name,
    masked: maskAccessKey(secret),
    owner: CURRENT_USER,
    createdAt: formatDateTime(createdAt),
  };
  store.set((state) => ({
    ...state,
    records: [record, ...state.records],
    settings: { ...state.settings, [record.id]: { ...defaultSettings(), ...access } },
  }));
  return secret;
}

/** 换一把新的，旧的失效，正在用旧 Key 的连接断开。返回只显示一次的明文。 */
export function regenerateGatewayKey(id: string) {
  const secret = createAccessKey();
  store.set((state) => ({
    ...state,
    records: state.records.map((record) => (record.id === id ? { ...record, masked: maskAccessKey(secret) } : record)),
  }));
  patchKey(id, { clients: [] });
  return secret;
}

export function deleteGatewayKey(id: string) {
  store.set((state) => {
    const settings = { ...state.settings };
    delete settings[id];
    return { ...state, records: state.records.filter((record) => record.id !== id), settings };
  });
}

export function disconnectGatewayClient(keyId: string, clientId: string) {
  store.set((state) => {
    const settings = state.settings[keyId];
    if (!settings) return state;
    return {
      ...state,
      settings: {
        ...state.settings,
        [keyId]: { ...settings, clients: settings.clients.filter((client) => client.id !== clientId) },
      },
    };
  });
}
