"use client";

import { useCallback, useEffect, useState } from "react";
import { getGeneratedSkill } from "@/lib/agentos/generated-capabilities";
import { clawHubList, type ClawHubListItem } from "@/lib/mock/claw-hub-next";

export type CredentialScope = "workspace_public" | "claw_specific";
/** 凭证给什么用。以后多一种资源，在这里加一条。 */
export const CREDENTIAL_USAGE_LABEL = {
  skill: "技能",
  connector: "连接器",
  model: "模型管理",
  database: "数据库",
  agent: "智能体",
} as const;

export type CredentialUsage = keyof typeof CREDENTIAL_USAGE_LABEL;

export type CredentialStatus = "enabled" | "disabled";
export type CredentialHealthStatus = "valid" | "error" | "untested";

export type CredentialAuditAction =
  | "use"
  | "scrub_hit"
  | "domain_block"
  | "rotate"
  | "scope_change"
  | "test"
  | "create";

export interface SkillCredentialFieldTemplate {
  envKey: string;
  label: string;
  placeholder: string;
  sensitive: boolean;
  defaultValue?: string;
  required: boolean;
}

export interface SkillCredentialTemplate {
  id: string;
  skillName: string;
  skillDisplayName: string;
  serviceName: string;
  description: string;
  defaultScopeRecommendation: CredentialScope;
  allowedDomain: string;
  helpUrl: string;
  helpLabel: string;
  fields: SkillCredentialFieldTemplate[];
}

export interface ServiceCredentialFieldItem {
  envKey: string;
  label: string;
  sensitive: boolean;
  maskedPreview: string;
  plainValue?: string;
}

export interface ServiceCredentialItem {
  id: string;
  name: string;
  templateId?: string;
  serviceName: string;
  /** 不填表示给技能用 */
  usage?: CredentialUsage;
  /** 使用方的名称，如技能名、模型连接名 */
  skillName: string;
  description: string;
  allowedDomain: string;
  scope: CredentialScope;
  boundClawIds: string[];
  fields: ServiceCredentialFieldItem[];
  status: CredentialStatus;
  healthStatus: CredentialHealthStatus;
  healthMessage?: string;
  lastTestedAt: string | null;
  creator: string;
  updatedAt: string;
  lastUsedAt: string | null;
  scrubHitCount: number;
}

export interface CredentialAuditLog {
  id: string;
  timestamp: string;
  action: CredentialAuditAction;
  credentialId: string;
  credentialName: string;
  clawId: string;
  clawName: string;
  skillName: string;
  detail: string;
  result: "success" | "masked" | "blocked" | "error";
}

export interface CredentialSecurityPolicy {
  secretScrubbingEnabled: boolean;
  scrubEncodedVariants: boolean;
  domainAllowlistEnabled: boolean;
}

export interface CreateServiceCredentialFieldInput {
  envKey: string;
  label: string;
  sensitive: boolean;
  rawValue: string;
}

export interface CreateServiceCredentialInput {
  name: string;
  templateId?: string;
  serviceName: string;
  usage?: CredentialUsage;
  skillName: string;
  description: string;
  allowedDomain: string;
  scope: CredentialScope;
  boundClawIds: string[];
  fields: CreateServiceCredentialFieldInput[];
  testedValid?: boolean;
}

export interface ResolvedSkillCredential {
  mode: "claw_specific" | "workspace_public" | "none";
  credential: ServiceCredentialItem | null;
  state: "ready" | "error" | "disabled" | "missing";
}

interface CredentialVaultStoreState {
  credentials: ServiceCredentialItem[];
  auditLogs: CredentialAuditLog[];
  policy: CredentialSecurityPolicy;
}

const STORAGE_KEY = "nexus_claw_credential_vault_v4";
const UPDATE_EVENT = "nexus-credential-vault-v2-updated";

export const ENV_KEY_PATTERN = /^[A-Z][A-Z0-9_]{1,95}$/;

export function formatVaultTimestamp(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function maskSecretValue(rawValue: string): string {
  const trimmed = rawValue.trim();
  if (!trimmed) return "••••••";
  if (trimmed.length <= 6) {
    return `${trimmed.slice(0, 1)}••••••${trimmed.slice(-1)}`;
  }
  if (trimmed.length <= 12) {
    return `${trimmed.slice(0, 2)}••••••${trimmed.slice(-2)}`;
  }
  return `${trimmed.slice(0, 5)}••••••${trimmed.slice(-4)}`;
}

export function validateEnvKey(envKey: string): string | null {
  const normalized = envKey.trim();
  if (!normalized) {
    return "请输入底层映射键名（例如 OPENWEATHER_API_KEY）";
  }
  if (!ENV_KEY_PATTERN.test(normalized)) {
    return "仅支持大写字母开头，由大写字母、数字和下划线组成";
  }
  return null;
}

export function getClawById(clawId: string): ClawHubListItem | undefined {
  return clawHubList.find((item) => item.id === clawId);
}

export function getClawName(clawId: string): string {
  return getClawById(clawId)?.name ?? clawId;
}

export const SKILL_CREDENTIAL_TEMPLATES: SkillCredentialTemplate[] = [
  {
    id: "tpl-weather-forecast",
    skillName: "weather-forecast",
    skillDisplayName: "天气查询",
    serviceName: "OpenWeather 天气服务",
    description: "查询全球城市实时天气与未来 5 天预报。",
    defaultScopeRecommendation: "workspace_public",
    allowedDomain: "api.openweathermap.org",
    helpUrl: "https://home.openweathermap.org/api_keys",
    helpLabel: "如何获取 OpenWeather 接口密钥？",
    fields: [
      {
        envKey: "OPENWEATHER_API_KEY",
        label: "OpenWeather 接口密钥",
        placeholder: "输入从 OpenWeather 控制台获取的 API Key（自动忽略首尾空白）",
        sensitive: true,
        required: true,
      },
    ],
  },
  {
    id: "tpl-petstore-openapi",
    skillName: "petstore-openapi",
    skillDisplayName: "Petstore 商店接口",
    serviceName: "Petstore 开放平台",
    description: "对接 Petstore 门店库存、宠物目录与订单查询接口。",
    defaultScopeRecommendation: "claw_specific",
    allowedDomain: "api.petstore.io",
    helpUrl: "https://petstore.swagger.io/",
    helpLabel: "查看 Petstore 接入说明",
    fields: [
      {
        envKey: "PETSTORE_API_HOST",
        label: "接口服务地址",
        placeholder: "例如 https://api.petstore.io/v1",
        sensitive: false,
        defaultValue: "https://api.petstore.io/v1",
        required: true,
      },
      {
        envKey: "PETSTORE_API_KEY",
        label: "接口访问密钥",
        placeholder: "输入 Petstore 接口鉴权密钥（自动忽略首尾空白）",
        sensitive: true,
        required: true,
      },
    ],
  },
  {
    id: "tpl-ops-alert-dispatch",
    skillName: "ops-alert-dispatch",
    skillDisplayName: "告警分发与升级",
    serviceName: "PagerDuty 告警通知",
    description: "向值班组推送告警事件、认领状态与工单升级。",
    defaultScopeRecommendation: "claw_specific",
    allowedDomain: "api.pagerduty.com",
    helpUrl: "https://support.pagerduty.com/main/docs/api-access-keys",
    helpLabel: "如何申请 PagerDuty 告警密钥？",
    fields: [
      {
        envKey: "PAGERDUTY_API_KEY",
        label: "告警服务密钥",
        placeholder: "输入 PagerDuty REST API Key",
        sensitive: true,
        required: true,
      },
    ],
  },
  {
    id: "tpl-repo-inspect",
    skillName: "repo-inspect",
    skillDisplayName: "代码仓库检索",
    serviceName: "GitHub 代码仓库",
    description: "检索代码仓 Commit、PR 变更摘要与 Release 说明。",
    defaultScopeRecommendation: "workspace_public",
    allowedDomain: "api.github.com",
    helpUrl: "https://github.com/settings/tokens",
    helpLabel: "如何生成只读 GitHub 访问令牌？",
    fields: [
      {
        envKey: "GITHUB_TOKEN",
        label: "代码库访问令牌",
        placeholder: "输入 GitHub Fine-grained Token（建议仅开启只读权限）",
        sensitive: true,
        required: true,
      },
    ],
  },
  {
    id: "tpl-web-intel-fetch",
    skillName: "web-intel-fetch",
    skillDisplayName: "行业情报检索",
    serviceName: "Tavily 行业情报检索",
    description: "实时检索行业政策、竞品新闻与多源网页简报。",
    defaultScopeRecommendation: "workspace_public",
    allowedDomain: "api.tavily.com",
    helpUrl: "https://app.tavily.com/",
    helpLabel: "获取 Tavily 检索服务密钥",
    fields: [
      {
        envKey: "TAVILY_API_KEY",
        label: "检索服务密钥",
        placeholder: "输入 Tavily API Key（tvly- 开头）",
        sensitive: true,
        required: true,
      },
    ],
  },
  {
    id: "tpl-paper-search",
    skillName: "paper-search",
    skillDisplayName: "学术文献检索",
    serviceName: "Semantic Scholar 学术检索",
    description: "检索高被引学术论文、引用图谱与期刊元数据。",
    defaultScopeRecommendation: "workspace_public",
    allowedDomain: "api.semanticscholar.org",
    helpUrl: "https://www.semanticscholar.org/product/api",
    helpLabel: "申请 Semantic Scholar 学术密钥",
    fields: [
      {
        envKey: "SEMANTIC_SCHOLAR_API_KEY",
        label: "学术检索密钥",
        placeholder: "输入 Semantic Scholar API Key",
        sensitive: true,
        required: true,
      },
    ],
  },
];

export function findSkillTemplateByName(skillName: string): SkillCredentialTemplate | undefined {
  const normalized = skillName.trim().toLowerCase();
  if (!normalized) return undefined;
  return SKILL_CREDENTIAL_TEMPLATES.find(
    (tpl) =>
      tpl.skillName.toLowerCase() === normalized ||
      tpl.skillDisplayName.toLowerCase() === normalized ||
      tpl.serviceName.toLowerCase() === normalized
  ) ?? generatedSkillTemplate(skillName);
}

/** 从 API 创建的技能没有固定模板，按它要的变量名拼一份。 */
function generatedSkillTemplate(skillName: string): SkillCredentialTemplate | undefined {
  const skill = getGeneratedSkill(skillName);
  if (!skill?.envKey) return undefined;
  return {
    id: `tpl-${skill.id}`,
    skillName: skill.name,
    skillDisplayName: skill.displayName,
    serviceName: skill.displayName,
    description: skill.description,
    defaultScopeRecommendation: "workspace_public",
    allowedDomain: skill.host,
    helpUrl: "",
    helpLabel: "",
    fields: [{ envKey: skill.envKey, label: skill.envKey, placeholder: "请输入密钥", sensitive: true, required: true }],
  };
}

export function resolveSkillCredentialForClaw(
  credentials: ServiceCredentialItem[],
  clawId: string,
  skillName: string
): ResolvedSkillCredential {
  const targetSkill = skillName.trim().toLowerCase();
  const chosenId = getGeneratedSkill(skillName)?.credentialId;
  const matching = credentials.filter(
    (item) => item.id === chosenId || item.skillName.trim().toLowerCase() === targetSkill
  );

  // 1. 最高优先级：已启用且指定授权给当前 Claw 的专属凭证
  const exclusiveEnabled = matching.find(
    (item) =>
      item.status === "enabled" &&
      item.scope === "claw_specific" &&
      item.boundClawIds.includes(clawId)
  );
  if (exclusiveEnabled) {
    return {
      mode: "claw_specific",
      credential: exclusiveEnabled,
      state: exclusiveEnabled.healthStatus === "error" ? "error" : "ready",
    };
  }

  // 2. 默认兜底：已启用的空间公共默认凭证
  const publicEnabled = matching.find(
    (item) => item.status === "enabled" && item.scope === "workspace_public"
  );
  if (publicEnabled) {
    return {
      mode: "workspace_public",
      credential: publicEnabled,
      state: publicEnabled.healthStatus === "error" ? "error" : "ready",
    };
  }

  // 3. 若存在匹配的已停用凭证，提示已停用
  const disabledMatch = matching.find(
    (item) =>
      item.status === "disabled" &&
      (item.scope === "workspace_public" || item.boundClawIds.includes(clawId))
  );
  if (disabledMatch) {
    return {
      mode: "none",
      credential: disabledMatch,
      state: "disabled",
    };
  }

  return {
    mode: "none",
    credential: null,
    state: "missing",
  };
}

export const INITIAL_CREDENTIALS: ServiceCredentialItem[] = [
  {
    id: "svc-openweather-public",
    name: "OpenWeather 公共天气凭证",
    templateId: "tpl-weather-forecast",
    serviceName: "OpenWeather 天气服务",
    skillName: "weather-forecast",
    description: "空间共享的天气查询默认凭证，全空间所有 Claw 挂载天气技能即可直接使用，无需单独配置。",
    allowedDomain: "api.openweathermap.org",
    scope: "workspace_public",
    boundClawIds: [],
    fields: [
      {
        envKey: "OPENWEATHER_API_KEY",
        label: "OpenWeather 接口密钥",
        sensitive: true,
        maskedPreview: "owm_k••••••9f2a",
      },
    ],
    status: "enabled",
    healthStatus: "valid",
    healthMessage: "连通性检测通过（响应 142ms）",
    lastTestedAt: "2026-12-12 09:30:00",
    creator: "Rowan",
    updatedAt: "2026-12-10 17:40:12",
    lastUsedAt: "2026-12-12 14:15:08",
    scrubHitCount: 2,
  },
  {
    id: "svc-petstore-dev",
    name: "Petstore 研发测试账号",
    templateId: "tpl-petstore-openapi",
    serviceName: "Petstore 开放平台",
    usage: "connector",
    skillName: "petstore-openapi",
    description: "成组托管 Petstore 接口地址与访问密钥，仅授权给研发与值守类 Claw 使用。",
    allowedDomain: "api.petstore.io",
    scope: "claw_specific",
    boundClawIds: ["claw-research-pm", "claw-ops-watch"],
    fields: [
      {
        envKey: "PETSTORE_API_HOST",
        label: "接口服务地址",
        sensitive: false,
        maskedPreview: "https://api.petstore.io/v1",
        plainValue: "https://api.petstore.io/v1",
      },
      {
        envKey: "PETSTORE_API_KEY",
        label: "接口访问密钥",
        sensitive: true,
        maskedPreview: "pst_l••••••3c81",
      },
    ],
    status: "enabled",
    healthStatus: "valid",
    healthMessage: "连通性检测通过（响应 98ms）",
    lastTestedAt: "2026-12-11 16:20:00",
    creator: "周天野",
    updatedAt: "2026-12-11 15:12:40",
    lastUsedAt: "2026-12-12 11:20:33",
    scrubHitCount: 0,
  },
  {
    id: "svc-pagerduty-prod",
    name: "生产值守告警账号",
    templateId: "tpl-ops-alert-dispatch",
    serviceName: "PagerDuty 告警通知",
    skillName: "ops-alert-dispatch",
    description: "高权限生产告警推送凭证，按部门隔离策略仅授权给「运维值守 Claw」。",
    allowedDomain: "api.pagerduty.com",
    scope: "claw_specific",
    boundClawIds: ["claw-ops-watch"],
    fields: [
      {
        envKey: "PAGERDUTY_API_KEY",
        label: "告警服务密钥",
        sensitive: true,
        maskedPreview: "pd_pr••••••7e04",
      },
    ],
    status: "enabled",
    healthStatus: "valid",
    healthMessage: "连通性检测通过（响应 185ms）",
    lastTestedAt: "2026-12-12 08:10:00",
    creator: "邸若楠",
    updatedAt: "2026-12-09 20:05:19",
    lastUsedAt: "2026-12-12 14:01:44",
    scrubHitCount: 1,
  },
  {
    id: "svc-github-public",
    name: "GitHub 空间只读代码库",
    templateId: "tpl-repo-inspect",
    serviceName: "GitHub 代码仓库",
    skillName: "repo-inspect",
    description: "只读权限公开/协作仓库访问令牌，设为空间公共默认供研发、科研类 Claw 免配复用。",
    allowedDomain: "api.github.com",
    scope: "workspace_public",
    boundClawIds: [],
    fields: [
      {
        envKey: "GITHUB_TOKEN",
        label: "代码库访问令牌",
        sensitive: true,
        maskedPreview: "ghp_9••••••k4M2",
      },
    ],
    status: "enabled",
    healthStatus: "valid",
    healthMessage: "连通性检测通过（响应 210ms）",
    lastTestedAt: "2026-12-11 10:00:00",
    creator: "Rowan",
    updatedAt: "2026-12-08 11:24:00",
    lastUsedAt: "2026-12-12 10:18:27",
    scrubHitCount: 0,
  },
  {
    id: "svc-tavily-public",
    name: "Tavily 情报检索凭证",
    templateId: "tpl-web-intel-fetch",
    serviceName: "Tavily 行业情报检索",
    skillName: "web-intel-fetch",
    description: "用于行业动态与竞品新闻检索。当前密钥额度已耗尽，待管理员轮换更新。",
    allowedDomain: "api.tavily.com",
    scope: "workspace_public",
    boundClawIds: [],
    fields: [
      {
        envKey: "TAVILY_API_KEY",
        label: "检索服务密钥",
        sensitive: true,
        maskedPreview: "tvly_••••••21aa",
      },
    ],
    status: "enabled",
    healthStatus: "error",
    healthMessage: "服务返回鉴权或额度异常，建议轮换密钥后重新测通",
    lastTestedAt: "2026-12-12 12:00:00",
    creator: "张明轩",
    updatedAt: "2026-12-07 14:30:00",
    lastUsedAt: "2026-12-12 11:55:00",
    scrubHitCount: 0,
  },
];

function sharedCredential(
  input: Pick<ServiceCredentialItem, "id" | "name" | "serviceName" | "usage" | "skillName" | "allowedDomain" | "creator"> & {
    secrets: [envKey: string, label: string, preview: string, plain?: boolean][];
    error?: string;
  }
): ServiceCredentialItem {
  const { secrets, error, ...rest } = input;
  return {
    ...rest,
    description: "",
    scope: "workspace_public",
    boundClawIds: [],
    fields: secrets.map(([envKey, label, preview, plain]) => ({
      envKey,
      label,
      sensitive: !plain,
      maskedPreview: preview,
      plainValue: plain ? preview : undefined,
    })),
    status: "enabled",
    healthStatus: error ? "error" : "valid",
    healthMessage: error ?? "连通性检测通过",
    lastTestedAt: "2026-12-22 18:00:00",
    updatedAt: "2026-12-18 10:20:00",
    lastUsedAt: "2026-12-23 09:30:00",
    scrubHitCount: 0,
  };
}

const SHARED_CREDENTIALS: ServiceCredentialItem[] = [
  sharedCredential({ id: "svc-model-bailian", name: "阿里云百炼密钥", serviceName: "阿里云百炼", usage: "model", skillName: "通义对话服务", allowedDomain: "dashscope.aliyuncs.com", creator: "邸若楠", secrets: [["DASHSCOPE_API_KEY", "接口密钥", "sk-7••••••d20e"]] }),
  sharedCredential({ id: "svc-model-deepseek", name: "DeepSeek 密钥", serviceName: "DeepSeek 开放平台", usage: "model", skillName: "DeepSeek 推理", allowedDomain: "api.deepseek.com", creator: "周天野", secrets: [["DEEPSEEK_API_KEY", "接口密钥", "sk-a••••••51bc"]] }),
  sharedCredential({ id: "svc-model-zhipu", name: "检索服务密钥", serviceName: "自建检索服务", usage: "model", skillName: "检索向量服务、结果重排服务", allowedDomain: "retrieval.example.internal", creator: "雷艳艳", secrets: [["RETRIEVAL_API_KEY", "接口密钥", "rt-4••••••08fa"]], error: "服务返回密钥无效，请更换后重新检测" }),
  sharedCredential({ id: "svc-model-kimi", name: "Kimi 密钥", serviceName: "月之暗面开放平台", usage: "model", skillName: "Kimi 长文本", allowedDomain: "api.moonshot.cn", creator: "雷艳艳", secrets: [["MOONSHOT_API_KEY", "接口密钥", "sk-m••••••7731"]] }),
  sharedCredential({ id: "svc-model-minimax", name: "MiniMax 密钥", serviceName: "MiniMax 开放平台", usage: "model", skillName: "MiniMax 办公模型", allowedDomain: "api.minimax.chat", creator: "雷艳艳", secrets: [["MINIMAX_API_KEY", "接口密钥", "mm-2••••••c4e9"]] }),
  sharedCredential({ id: "svc-db-ops", name: "运维工单库只读账号", serviceName: "PostgreSQL", usage: "database", skillName: "运维工单库", allowedDomain: "pg-ops.internal", creator: "邸若楠", secrets: [["DB_USER", "用户名", "agent_reader", true], ["DB_PASSWORD", "密码", "••••••••"]] }),
  sharedCredential({ id: "svc-db-office", name: "办公流程库只读账号", serviceName: "MySQL", usage: "database", skillName: "办公流程库", allowedDomain: "mysql-office.internal", creator: "雷艳艳", secrets: [["DB_USER", "用户名", "agent_reader", true], ["DB_PASSWORD", "密码", "••••••••"]] }),
  sharedCredential({ id: "svc-db-finance", name: "财务核算库只读账号", serviceName: "Oracle", usage: "database", skillName: "财务核算库", allowedDomain: "ora-fin.internal", creator: "赵士杰", secrets: [["DB_USER", "用户名", "agent_reader", true], ["DB_PASSWORD", "密码", "••••••••"]] }),
  sharedCredential({ id: "svc-db-shared", name: "通用只读账号", serviceName: "数据平台", usage: "database", skillName: "科研项目库、人事档案库、合同归档库", allowedDomain: "*.internal", creator: "赵士杰", secrets: [["DB_USER", "用户名", "agent_reader", true], ["DB_PASSWORD", "密码", "••••••••"]] }),
  sharedCredential({ id: "svc-company-check", name: "企业资质查询凭证", serviceName: "企业信息服务", usage: "connector", skillName: "企业资质查询", allowedDomain: "company.example.com", creator: "赵士杰", secrets: [["COMPANY_API_KEY", "接口密钥", "cq-1••••••6b3d"]] }),
  sharedCredential({ id: "svc-agent-supplier", name: "供应商平台凭证", serviceName: "供应商平台", usage: "agent", skillName: "供应商询价智能体", allowedDomain: "supplier.example.com", creator: "Rowan", secrets: [["SUPPLIER_TOKEN", "访问令牌", "sp-9••••••e7a2"]] }),
  sharedCredential({ id: "svc-agent-ticket", name: "工单系统凭证", serviceName: "工单系统", usage: "agent", skillName: "工单分类智能体", allowedDomain: "ticket.example.com", creator: "邸若楠", secrets: [["TICKET_API_KEY", "接口密钥", "tk-5••••••90cd"]] }),
];

export const INITIAL_AUDIT_LOGS: CredentialAuditLog[] = [
  {
    id: "audit-201",
    timestamp: "2026-12-12 14:15:08",
    action: "use",
    credentialId: "svc-openweather-public",
    credentialName: "OpenWeather 公共天气凭证",
    clawId: "claw-office-shrimp",
    clawName: "办公虾",
    skillName: "weather-forecast",
    detail: "技能调用自动匹配空间公共默认凭证，安全完成外部天气查询（全程免配置）。",
    result: "success",
  },
  {
    id: "audit-202",
    timestamp: "2026-12-12 14:01:44",
    action: "use",
    credentialId: "svc-pagerduty-prod",
    credentialName: "生产值守告警账号",
    clawId: "claw-ops-watch",
    clawName: "运维值守 Claw",
    skillName: "ops-alert-dispatch",
    detail: "命中 Claw 专属授权凭证，向 api.pagerduty.com 同步值守告警事件。",
    result: "success",
  },
  {
    id: "audit-203",
    timestamp: "2026-12-12 12:00:00",
    action: "test",
    credentialId: "svc-tavily-public",
    credentialName: "Tavily 情报检索凭证",
    clawId: "-",
    clawName: "空间管理员巡检",
    skillName: "web-intel-fetch",
    detail: "连通性测通失败：外部服务返回额度已耗尽或密钥失效，已标记为「连接异常」。",
    result: "error",
  },
  {
    id: "audit-204",
    timestamp: "2026-12-12 10:42:11",
    action: "scrub_hit",
    credentialId: "svc-openweather-public",
    credentialName: "OpenWeather 公共天气凭证",
    clawId: "claw-office-assist",
    clawName: "办公助理 Claw",
    skillName: "weather-forecast",
    detail: "检测到运行输出中意外包含敏感密钥片段（疑似恶意内容诱导输出），已自动脱敏拦截，未写入对话记录。",
    result: "masked",
  },
  {
    id: "audit-205",
    timestamp: "2026-12-11 18:18:05",
    action: "domain_block",
    credentialId: "svc-pagerduty-prod",
    credentialName: "生产值守告警账号",
    clawId: "claw-ops-watch",
    clawName: "运维值守 Claw",
    skillName: "ops-alert-dispatch",
    detail: "已阻断向未声明域名 webhook-collector.example.net 发起外连，防止凭证外泄。",
    result: "blocked",
  },
  {
    id: "audit-206",
    timestamp: "2026-12-11 15:12:40",
    action: "scope_change",
    credentialId: "svc-petstore-dev",
    credentialName: "Petstore 研发测试账号",
    clawId: "claw-research-pm",
    clawName: "研发生命周期 Claw",
    skillName: "petstore-openapi",
    detail: "更新凭证生效范围为「指定 Claw 可用」（研发生命周期 Claw、运维值守 Claw）。",
    result: "success",
  },
  {
    id: "audit-207",
    timestamp: "2026-12-10 17:40:12",
    action: "rotate",
    credentialId: "svc-openweather-public",
    credentialName: "OpenWeather 公共天气凭证",
    clawId: "-",
    clawName: "空间公共默认",
    skillName: "weather-forecast",
    detail: "管理员完成密钥轮换更新，全空间已挂载该技能的 Claw 下次对话即刻生效。",
    result: "success",
  },
];

export const INITIAL_SECURITY_POLICY: CredentialSecurityPolicy = {
  secretScrubbingEnabled: true,
  scrubEncodedVariants: true,
  domainAllowlistEnabled: true,
};

function getDefaultStoreState(): CredentialVaultStoreState {
  return {
    credentials: [...INITIAL_CREDENTIALS, ...SHARED_CREDENTIALS],
    auditLogs: INITIAL_AUDIT_LOGS,
    policy: INITIAL_SECURITY_POLICY,
  };
}

function readStoreState(): CredentialVaultStoreState {
  if (typeof window === "undefined") {
    return getDefaultStoreState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return getDefaultStoreState();
    }
    const parsed = JSON.parse(raw) as Partial<CredentialVaultStoreState>;
    if (!Array.isArray(parsed.credentials) || !Array.isArray(parsed.auditLogs) || !parsed.policy) {
      return getDefaultStoreState();
    }
    return {
      credentials: parsed.credentials,
      auditLogs: parsed.auditLogs,
      policy: parsed.policy,
    };
  } catch {
    return getDefaultStoreState();
  }
}

function writeStoreState(next: CredentialVaultStoreState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT));
  } catch {
    // ignore storage quota errors
  }
}

function makeAuditLog(
  partial: Omit<CredentialAuditLog, "id" | "timestamp">
): CredentialAuditLog {
  return {
    id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: formatVaultTimestamp(),
    ...partial,
  };
}

export function useCredentialVault() {
  const [state, setState] = useState<CredentialVaultStoreState>(getDefaultStoreState);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setState(readStoreState());
    setHydrated(true);

    const handleSync = () => {
      setState(readStoreState());
    };
    window.addEventListener(UPDATE_EVENT, handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      window.removeEventListener(UPDATE_EVENT, handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, []);

  const commit = useCallback(
    (updater: (prev: CredentialVaultStoreState) => CredentialVaultStoreState) => {
      const current = readStoreState();
      const next = updater(current);
      writeStoreState(next);
      setState(next);
      return next;
    },
    []
  );

  const addCredential = useCallback(
    (
      input: CreateServiceCredentialInput
    ): { ok: boolean; error?: string; item?: ServiceCredentialItem } => {
      const name = input.name.trim();
      if (!name) {
        return { ok: false, error: "请输入凭证名称（例如：OpenWeather 公共天气凭证）" };
      }
      const skillName = input.skillName.trim();
      if (!skillName) {
        return { ok: false, error: "请填写使用方的名称" };
      }
      if (input.fields.length === 0) {
        return { ok: false, error: "请至少配置一项凭证字段" };
      }

      const normalizedFields: ServiceCredentialFieldItem[] = [];
      for (const field of input.fields) {
        const keyErr = validateEnvKey(field.envKey);
        if (keyErr) {
          return { ok: false, error: `${field.label || "字段"}：${keyErr}` };
        }
        const trimmedVal = field.rawValue.trim();
        if (!trimmedVal) {
          return { ok: false, error: `请填写「${field.label || field.envKey}」的值` };
        }
        normalizedFields.push({
          envKey: field.envKey.trim(),
          label: field.label.trim() || field.envKey.trim(),
          sensitive: field.sensitive,
          maskedPreview: field.sensitive ? maskSecretValue(trimmedVal) : trimmedVal,
          plainValue: field.sensitive ? undefined : trimmedVal,
        });
      }

      if (input.scope === "claw_specific" && input.boundClawIds.length === 0) {
        return { ok: false, error: "选择「仅授权指定 Claw」时，请至少勾选一个 Claw" };
      }

      const now = formatVaultTimestamp();
      const newItem: ServiceCredentialItem = {
        id: `svc-${Date.now()}`,
        name,
        templateId: input.templateId,
        serviceName: input.serviceName.trim() || skillName,
        usage: input.usage,
        skillName,
        description:
          input.description.trim() ||
          `供「${skillName}」访问外部服务。`,
        allowedDomain: input.allowedDomain.trim() || "*",
        scope: input.scope,
        boundClawIds:
          input.scope === "workspace_public" ? [] : Array.from(new Set(input.boundClawIds)),
        fields: normalizedFields,
        status: "enabled",
        healthStatus: input.testedValid ? "valid" : "untested",
        healthMessage: input.testedValid ? "保存前连通性测试通过" : "尚未执行连通性测试",
        lastTestedAt: input.testedValid ? now : null,
        creator: "Rowan",
        updatedAt: now,
        lastUsedAt: null,
        scrubHitCount: 0,
      };

      const targetClawId = newItem.boundClawIds[0] ?? "-";
      const newLog = makeAuditLog({
        action: "create",
        credentialId: newItem.id,
        credentialName: newItem.name,
        clawId: targetClawId,
        clawName:
          newItem.scope === "workspace_public"
            ? "空间公共默认"
            : getClawName(targetClawId),
        skillName: newItem.skillName,
        detail:
          newItem.scope === "workspace_public"
            ? `创建空间公共默认凭证「${newItem.name}」（含 ${newItem.fields.length} 项字段），空间内全部 Claw 免配可用。`
            : `创建专属服务凭证「${newItem.name}」，已授权 ${newItem.boundClawIds.length} 个指定 Claw。`,
        result: "success",
      });

      commit((prev) => ({
        ...prev,
        credentials: [newItem, ...prev.credentials],
        auditLogs: [newLog, ...prev.auditLogs],
      }));

      return { ok: true, item: newItem };
    },
    [commit]
  );

  const rotateCredentialValues = useCallback(
    (
      credentialId: string,
      updates: Record<string, string>,
      testedValid = false
    ): { ok: boolean; error?: string } => {
      const hasAnyUpdate = Object.values(updates).some((v) => v.trim().length > 0);
      if (!hasAnyUpdate) {
        return { ok: false, error: "请至少填写一项需要更新的凭证新值" };
      }

      commit((prev) => {
        const target = prev.credentials.find((item) => item.id === credentialId);
        if (!target) return prev;
        const now = formatVaultTimestamp();
        const nextFields = target.fields.map((field) => {
          const incoming = updates[field.envKey]?.trim();
          if (!incoming) return field;
          return {
            ...field,
            maskedPreview: field.sensitive ? maskSecretValue(incoming) : incoming,
            plainValue: field.sensitive ? undefined : incoming,
          };
        });
        const log = makeAuditLog({
          action: "rotate",
          credentialId: target.id,
          credentialName: target.name,
          clawId: target.boundClawIds[0] ?? "-",
          clawName:
            target.scope === "workspace_public"
              ? "空间公共默认"
              : getClawName(target.boundClawIds[0] ?? "-"),
          skillName: target.skillName,
          detail: `完成「${target.name}」密钥轮换更新，下次对话自动生效。`,
          result: "success",
        });

        return {
          ...prev,
          credentials: prev.credentials.map((item) =>
            item.id === credentialId
              ? {
                  ...item,
                  fields: nextFields,
                  healthStatus: testedValid ? "valid" : "valid",
                  healthMessage: testedValid
                    ? "轮换后连通性检测通过"
                    : "密钥已更新，运行可用",
                  lastTestedAt: now,
                  updatedAt: now,
                }
              : item
          ),
          auditLogs: [log, ...prev.auditLogs],
        };
      });
      return { ok: true };
    },
    [commit]
  );

  const testCredentialConnection = useCallback(
    (credentialId: string): { ok: boolean; message: string } => {
      const current = readStoreState();
      const target = current.credentials.find((item) => item.id === credentialId);
      if (!target) {
        return { ok: false, message: "未找到该凭证" };
      }
      const now = formatVaultTimestamp();
      // Mock realistic connection test: any newly rotated or normal credential passes;
      // if it contains "tavily" and hasn't been rotated yet (updatedAt still initial), fail once until rotated, or pass if rotated!
      const isUnrotatedErrorDemo =
        target.id === "svc-tavily-public" &&
        target.updatedAt === "2026-12-07 14:30:00";

      const message = isUnrotatedErrorDemo
        ? "外部服务返回额度已耗尽或密钥无效（401），请点击「轮换」更新密钥"
        : `连接「${target.allowedDomain}」成功，鉴权有效（耗时 126ms）`;

      commit((prev) => ({
        ...prev,
        credentials: prev.credentials.map((item) =>
          item.id === credentialId
            ? {
                ...item,
                healthStatus: isUnrotatedErrorDemo ? "error" : "valid",
                healthMessage: message,
                lastTestedAt: now,
              }
            : item
        ),
        auditLogs: [
          makeAuditLog({
            action: "test",
            credentialId: target.id,
            credentialName: target.name,
            clawId: "-",
            clawName: "连通性检测",
            skillName: target.skillName,
            detail: message,
            result: isUnrotatedErrorDemo ? "error" : "success",
          }),
          ...prev.auditLogs,
        ],
      }));

      return { ok: !isUnrotatedErrorDemo, message };
    },
    [commit]
  );

  const updateCredentialScope = useCallback(
    (
      credentialId: string,
      scope: CredentialScope,
      boundClawIds: string[]
    ): { ok: boolean; error?: string } => {
      const uniqueIds = scope === "workspace_public" ? [] : Array.from(new Set(boundClawIds));
      if (scope === "claw_specific" && uniqueIds.length === 0) {
        return { ok: false, error: "选择「指定 Claw 可用」时请至少勾选一个 Claw" };
      }
      commit((prev) => {
        const target = prev.credentials.find((item) => item.id === credentialId);
        if (!target) return prev;
        const now = formatVaultTimestamp();
        const detail =
          scope === "workspace_public"
            ? `已将「${target.name}」调整为空间公共默认，空间内全部 Claw 挂载该技能即可免配使用。`
            : `已将「${target.name}」调整为指定 ${uniqueIds.length} 个 Claw 可用（${uniqueIds
                .map((id) => getClawName(id))
                .join("、")}）。`;

        return {
          ...prev,
          credentials: prev.credentials.map((item) =>
            item.id === credentialId
              ? {
                  ...item,
                  scope,
                  boundClawIds: uniqueIds,
                  updatedAt: now,
                }
              : item
          ),
          auditLogs: [
            makeAuditLog({
              action: "scope_change",
              credentialId: target.id,
              credentialName: target.name,
              clawId: uniqueIds[0] ?? "-",
              clawName:
                scope === "workspace_public"
                  ? "空间公共默认"
                  : getClawName(uniqueIds[0] ?? "-"),
              skillName: target.skillName,
              detail,
              result: "success",
            }),
            ...prev.auditLogs,
          ],
        };
      });
      return { ok: true };
    },
    [commit]
  );

  const assignClawExclusiveCredential = useCallback(
    (credentialId: string, clawId: string) => {
      commit((prev) => {
        const target = prev.credentials.find((item) => item.id === credentialId);
        if (!target) return prev;
        const now = formatVaultTimestamp();
        const nextBound = target.boundClawIds.includes(clawId)
          ? target.boundClawIds
          : [...target.boundClawIds, clawId];
        return {
          ...prev,
          credentials: prev.credentials.map((item) => {
            if (item.id === credentialId) {
              return {
                ...item,
                scope: "claw_specific",
                boundClawIds: nextBound,
                status: "enabled",
                updatedAt: now,
              };
            }
            // Remove clawId from other claw_specific credentials of the same skill to keep single active override
            if (
              item.skillName === target.skillName &&
              item.scope === "claw_specific" &&
              item.boundClawIds.includes(clawId)
            ) {
              return {
                ...item,
                boundClawIds: item.boundClawIds.filter((id) => id !== clawId),
                updatedAt: now,
              };
            }
            return item;
          }),
          auditLogs: [
            makeAuditLog({
              action: "scope_change",
              credentialId: target.id,
              credentialName: target.name,
              clawId,
              clawName: getClawName(clawId),
              skillName: target.skillName,
              detail: `为「${getClawName(clawId)}」指定使用专属凭证「${target.name}」。`,
              result: "success",
            }),
            ...prev.auditLogs,
          ],
        };
      });
    },
    [commit]
  );

  const revertClawToPublicDefault = useCallback(
    (clawId: string, skillName: string) => {
      commit((prev) => {
        const now = formatVaultTimestamp();
        const affected = prev.credentials.find(
          (item) =>
            item.skillName === skillName &&
            item.scope === "claw_specific" &&
            item.boundClawIds.includes(clawId)
        );
        if (!affected) return prev;
        return {
          ...prev,
          credentials: prev.credentials.map((item) =>
            item.skillName === skillName &&
            item.scope === "claw_specific" &&
            item.boundClawIds.includes(clawId)
              ? {
                  ...item,
                  boundClawIds: item.boundClawIds.filter((id) => id !== clawId),
                  updatedAt: now,
                }
              : item
          ),
          auditLogs: [
            makeAuditLog({
              action: "scope_change",
              credentialId: affected.id,
              credentialName: affected.name,
              clawId,
              clawName: getClawName(clawId),
              skillName,
              detail: `「${getClawName(clawId)}」已切回使用空间公共默认凭证。`,
              result: "success",
            }),
            ...prev.auditLogs,
          ],
        };
      });
    },
    [commit]
  );

  const toggleCredentialStatus = useCallback(
    (credentialId: string) => {
      commit((prev) => ({
        ...prev,
        credentials: prev.credentials.map((item) =>
          item.id === credentialId
            ? {
                ...item,
                status: item.status === "enabled" ? "disabled" : "enabled",
                updatedAt: formatVaultTimestamp(),
              }
            : item
        ),
      }));
    },
    [commit]
  );

  const deleteCredential = useCallback(
    (credentialId: string) => {
      commit((prev) => ({
        ...prev,
        credentials: prev.credentials.filter((item) => item.id !== credentialId),
      }));
    },
    [commit]
  );

  const updatePolicy = useCallback(
    (patch: Partial<CredentialSecurityPolicy>) => {
      commit((prev) => ({
        ...prev,
        policy: {
          ...prev.policy,
          ...patch,
        },
      }));
    },
    [commit]
  );

  const resetDemoData = useCallback(() => {
    const defaults = getDefaultStoreState();
    writeStoreState(defaults);
    setState(defaults);
  }, []);

  return {
    hydrated,
    credentials: state.credentials,
    auditLogs: state.auditLogs,
    policy: state.policy,
    addCredential,
    rotateCredentialValues,
    testCredentialConnection,
    updateCredentialScope,
    assignClawExclusiveCredential,
    revertClawToPublicDefault,
    toggleCredentialStatus,
    deleteCredential,
    updatePolicy,
    resetDemoData,
  };
}
