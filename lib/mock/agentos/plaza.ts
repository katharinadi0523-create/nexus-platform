"use client";

import { useMemo, useSyncExternalStore } from "react";
import { AGENT_KINDS, type AgentKind } from "@/lib/agentos/agent-kinds";
import { useAgents } from "@/lib/agentos/agent-store";
import { useMyCredentials } from "@/lib/agentos/my-credentials";
import { agentDetails } from "@/lib/mock/agentos/agent-details";
import type { AgentHealth, AgentRecord } from "@/lib/mock/agentos/agents";
import {
  findSkillTemplateByName,
  SKILL_CREDENTIAL_TEMPLATES,
  type SkillCredentialTemplate,
  useCredentialVault,
} from "@/lib/mock/credential-vault";
import { PLUGIN_MARKETPLACE_ITEMS, type PluginMarketplaceItem } from "@/lib/mock/my-claw/plugins";

export interface PlazaAgent extends AgentRecord {
  description: string;
  offline: boolean;
}

export interface PlazaConnectorTool {
  name: string;
  description: string;
}

export interface PlazaConnectorCredential {
  envKey: string;
  allowedDomain: string;
  label: string;
}

export interface PlazaConnector {
  id: string;
  name: string;
  description: string;
  publisher: string;
  publishedAt: string;
  tools: PlazaConnectorTool[];
  credential?: PlazaConnectorCredential;
}

export const PLAZA_RESOURCE_FILTERS = [
  { value: "skill", label: "技能" },
  { value: "connector", label: "连接器" },
] as const;

export type PlazaResourceFilter = (typeof PLAZA_RESOURCE_FILTERS)[number]["value"];

export const PLAZA_AGENT_KIND_FILTERS: { value: "all" | AgentKind; label: string }[] = [
  { value: "all", label: "全部" },
  ...(Object.keys(AGENT_KINDS) as AgentKind[]).map((kind) => ({ value: kind, label: AGENT_KINDS[kind].label })),
];

const AGENT_BLURB: Record<string, string> = {
  "claw-ops-watch": "值守告警、跟进异常，并把处置进展同步给值班同学。",
  "claw-office-assist": "处理日常办公事务，起草通知、整理材料和跟进待办。",
  "claw-research-pm": "跟进研发进度、风险和待协调事项，汇总成可执行清单。",
  "claw-scientific-research": "协助检索资料、整理实验记录并起草科研说明。",
  "claw-risk-review": "审核业务材料中的风险点，给出结论和依据。",
  "multi-agent-scientific-research": "多名科研助手分工检索、核对和汇总，完成专题调研。",
  "flow-01": "自动化数据清洗和预处理，支持多数据源输入和标准化输出。",
  "legacy-faq": "整编开源情报，按主题汇总公开信息和出处。",
};

const MCP_CONNECTORS: PlazaConnector[] = [
  {
    id: "mcp-project-mgmt",
    name: "项目管理系统",
    description: "查询园区数据中台建设项目的任务、里程碑、验收、风险、工时及设备上报数据。",
    publisher: "雷艳艳",
    publishedAt: "2026-11-18 10:16",
    tools: [
      { name: "查询任务", description: "按项目或负责人查询任务进度。" },
      { name: "查询里程碑", description: "查看里程碑计划和完成情况。" },
      { name: "查询风险", description: "列出未关闭风险和责任人。" },
    ],
  },
  {
    id: "mcp-enterprise-kb",
    name: "企业知识库 MCP",
    description: "检索企业内部知识库中的文档与项目资料。",
    publisher: "赵士杰",
    publishedAt: "2026-11-17 16:42",
    tools: [
      { name: "检索文档", description: "按关键词检索知识库文档。" },
      { name: "读取资料", description: "读取指定文档的正文和附件说明。" },
    ],
    credential: {
      envKey: "KB_ACCESS_TOKEN",
      allowedDomain: "kb.example.com",
      label: "知识库访问令牌",
    },
  },
];

const CONNECTOR_CREDENTIALS: Record<string, PlazaConnectorCredential> = {
  "market-bocha-search": { envKey: "BOCHA_API_KEY", allowedDomain: "api.bochaai.com", label: "博查 API Key" },
  "market-qichacha": { envKey: "QICHACHA_API_KEY", allowedDomain: "agent.qcc.com", label: "企查查 API Key" },
  "market-hengsheng-juyuan": { envKey: "JUYUAN_TOKEN", allowedDomain: "mcp.juyuan.example.com", label: "聚源服务凭证" },
};

const MARKETPLACE_SKILL_CREDENTIALS: Record<string, string> = {
  情报分析: "tpl-web-intel-fetch",
  经营问数: "tpl-paper-search",
  投标材料检查: "tpl-repo-inspect",
};

const ADDED_CONNECTORS_KEY = "agentos.plaza.connectors.v1";
const EMPTY_ADDED: string[] = [];

let addedConnectors: string[] | undefined;
const addedListeners = new Set<() => void>();

function loadAddedConnectors() {
  if (addedConnectors) return addedConnectors;
  try {
    addedConnectors = JSON.parse(window.localStorage.getItem(ADDED_CONNECTORS_KEY) ?? "[]") as string[];
  } catch {
    addedConnectors = [];
  }
  return addedConnectors;
}

function subscribeAdded(listener: () => void) {
  addedListeners.add(listener);
  return () => addedListeners.delete(listener);
}

function toPlazaConnector(item: PluginMarketplaceItem): PlazaConnector {
  return {
    id: item.id,
    name: item.name,
    description: item.description,
    publisher: item.author.replace(/^@/, ""),
    publishedAt: (item.publishedAt ?? "2026-12-20 10:00").slice(0, 16),
    tools: (item.presetTools ?? []).map((tool) => ({
      name: tool.name,
      description: tool.description || `${item.name}提供的${tool.name}能力。`,
    })),
    credential: CONNECTOR_CREDENTIALS[item.id],
  };
}

export const plazaConnectors: PlazaConnector[] = [
  ...MCP_CONNECTORS,
  ...PLUGIN_MARKETPLACE_ITEMS.map(toPlazaConnector),
];

export function findPlazaConnector(id: string) {
  return plazaConnectors.find((item) => item.id === id);
}

function agentDescription(agent: AgentRecord) {
  return agentDetails[agent.id]?.description ?? AGENT_BLURB[agent.id] ?? agent.description ?? `${agent.name}已发布，可在使用端打开。`;
}

function isOffline(health: AgentHealth) {
  return health === "offline";
}

export function usePlazaAgents() {
  const agents = useAgents();
  return useMemo(
    () =>
      agents
        .filter((agent) => agent.publish === "published")
        .map((agent) => ({
          ...agent,
          description: agentDescription(agent),
          offline: isOffline(agent.health),
        })),
    [agents]
  );
}

export function useAddedConnectors() {
  return useSyncExternalStore(subscribeAdded, loadAddedConnectors, () => EMPTY_ADDED);
}

export function addConnectorToSpace(id: string) {
  const current = loadAddedConnectors();
  if (current.includes(id)) return;
  addedConnectors = [id, ...current];
  window.localStorage.setItem(ADDED_CONNECTORS_KEY, JSON.stringify(addedConnectors));
  addedListeners.forEach((listener) => listener());
}

export function findSkillCredentialNeed(skillName: string, skillId?: string): SkillCredentialTemplate | undefined {
  const mappedId = MARKETPLACE_SKILL_CREDENTIALS[skillName] ?? (skillId ? MARKETPLACE_SKILL_CREDENTIALS[skillId] : undefined);
  if (mappedId) {
    return SKILL_CREDENTIAL_TEMPLATES.find((item) => item.id === mappedId);
  }
  return findSkillTemplateByName(skillName);
}

/** 平台端看空间共享的凭证；使用端的个人 Claw 不属于空间，只看本人的凭证。 */
export function useSkillCredentialStatus(skillName: string, skillId?: string, personal = false) {
  const template = findSkillCredentialNeed(skillName, skillId);
  const { credentials } = useCredentialVault();
  const mine = useMyCredentials();
  if (!template) return { template: undefined, ready: true };
  if (personal) {
    return { template, ready: template.fields.every((field) => mine.some((item) => item.envKey === field.envKey)) };
  }
  const matched = credentials.find(
    (item) =>
      item.status === "enabled" &&
      item.scope === "workspace_public" &&
      (item.skillName === template.skillName || item.templateId === template.id)
  );
  return { template, ready: Boolean(matched) };
}

export function credentialSkillCards() {
  return SKILL_CREDENTIAL_TEMPLATES.map((template) => ({
    id: `cred-${template.id}`,
    name: template.skillDisplayName,
    skillName: template.skillName,
    description: template.description,
    allowedDomain: template.allowedDomain,
    fields: template.fields,
  }));
}
