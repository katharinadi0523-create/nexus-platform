"use client";

import { useCallback, useEffect, useState } from "react";
import { clawHubList, type ClawHubListItem } from "@/lib/mock/claw-hub-next";

export type CredentialValueType = "secret" | "plain";
export type CredentialInjectionMode = "sandbox_env" | "host_proxy";
export type CredentialStatus = "enabled" | "disabled";

export type CredentialAuditAction =
  | "inject"
  | "scrub_hit"
  | "egress_block"
  | "rotate"
  | "bind"
  | "unbind"
  | "create";

export interface CredentialItem {
  id: string;
  envKey: string;
  valueType: CredentialValueType;
  maskedPreview: string;
  plainValue?: string;
  skillName: string;
  description: string;
  egressHost: string;
  injectionMode: CredentialInjectionMode;
  boundClawIds: string[];
  status: CredentialStatus;
  creator: string;
  updatedAt: string;
  lastInjectedAt: string | null;
  scrubHitCount: number;
}

export interface CredentialAuditLog {
  id: string;
  timestamp: string;
  action: CredentialAuditAction;
  envKey: string;
  clawId: string;
  clawName: string;
  skillName: string;
  runId: string;
  injectionMode: CredentialInjectionMode;
  detail: string;
  result: "success" | "masked" | "blocked";
}

export interface CredentialSecurityPolicy {
  secretScrubbingEnabled: boolean;
  scrubEncodedVariants: boolean;
  egressAllowlistEnabled: boolean;
  defaultInjectionMode: CredentialInjectionMode;
}

export interface ClawSkillEnvDependency {
  skillName: string;
  skillDisplayName: string;
  envKey: string;
  valueType: CredentialValueType;
  egressHost: string;
  required: boolean;
  description: string;
}

export interface CreateCredentialInput {
  envKey: string;
  valueType: CredentialValueType;
  rawValue: string;
  skillName: string;
  egressHost: string;
  injectionMode: CredentialInjectionMode;
  boundClawIds: string[];
  description: string;
}

interface CredentialVaultStoreState {
  credentials: CredentialItem[];
  auditLogs: CredentialAuditLog[];
  policy: CredentialSecurityPolicy;
}

const STORAGE_KEY = "nexus_claw_credential_vault_v1";
const UPDATE_EVENT = "nexus-credential-vault-updated";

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
    return "请输入环境变量名称（建议带 Skill 前缀，如 OPENWEATHER_API_KEY）";
  }
  if (!ENV_KEY_PATTERN.test(normalized)) {
    return "仅支持大写字母开头，由大写字母、数字和下划线组成（2~96 位）";
  }
  return null;
}

export function getClawById(clawId: string): ClawHubListItem | undefined {
  return clawHubList.find((item) => item.id === clawId);
}

export function getClawName(clawId: string): string {
  return getClawById(clawId)?.name ?? clawId;
}

export const INITIAL_CREDENTIALS: CredentialItem[] = [
  {
    id: "cred-openweather-key",
    envKey: "OPENWEATHER_API_KEY",
    valueType: "secret",
    maskedPreview: "owm_k••••••9f2a",
    skillName: "weather-forecast",
    description: "OpenWeather 实时天气与未来 5 天预报官方 API 密钥，供 weather-forecast 脚本通过 os.environ 读取。",
    egressHost: "api.openweathermap.org",
    injectionMode: "sandbox_env",
    boundClawIds: ["claw-office-assist", "claw-office-shrimp"],
    status: "enabled",
    creator: "RowanDI",
    updatedAt: "2026-12-08 17:40:12",
    lastInjectedAt: "2026-12-09 13:52:08",
    scrubHitCount: 2,
  },
  {
    id: "cred-petstore-key",
    envKey: "PETSTORE_API_KEY",
    valueType: "secret",
    maskedPreview: "pst_l••••••3c81",
    skillName: "petstore-openapi",
    description: "Petstore OpenAPI Skill 鉴权密钥，带 Skill 前缀以防止与其它 OpenAPI Skill 环境变量冲突。",
    egressHost: "api.petstore.io",
    injectionMode: "sandbox_env",
    boundClawIds: ["claw-research-pm"],
    status: "enabled",
    creator: "宋砚",
    updatedAt: "2026-12-08 15:12:40",
    lastInjectedAt: "2026-12-09 11:20:33",
    scrubHitCount: 0,
  },
  {
    id: "cred-petstore-host",
    envKey: "PETSTORE_API_HOST",
    valueType: "plain",
    maskedPreview: "https://api.petstore.io/v1",
    plainValue: "https://api.petstore.io/v1",
    skillName: "petstore-openapi",
    description: "覆盖 OpenAPI servers[0].url 的环境端点，便于在测试与生产环境之间无感切换。",
    egressHost: "api.petstore.io",
    injectionMode: "sandbox_env",
    boundClawIds: ["claw-research-pm"],
    status: "enabled",
    creator: "宋砚",
    updatedAt: "2026-12-08 15:10:05",
    lastInjectedAt: "2026-12-09 11:20:33",
    scrubHitCount: 0,
  },
  {
    id: "cred-pagerduty-key",
    envKey: "PAGERDUTY_API_KEY",
    valueType: "secret",
    maskedPreview: "pd_pr••••••7e04",
    skillName: "ops-alert-dispatch",
    description: "值守告警同步与工单升级接口密钥，仅授权给运维值守 Claw 使用。",
    egressHost: "api.pagerduty.com",
    injectionMode: "sandbox_env",
    boundClawIds: ["claw-ops-watch"],
    status: "enabled",
    creator: "林越",
    updatedAt: "2026-12-07 20:05:19",
    lastInjectedAt: "2026-12-09 14:01:44",
    scrubHitCount: 1,
  },
  {
    id: "cred-github-token",
    envKey: "GITHUB_TOKEN",
    valueType: "secret",
    maskedPreview: "ghp_9••••••k4M2",
    skillName: "repo-inspect",
    description: "只读仓库 Commit、PR 与 Release Notes 检索 Token，供研发与科研 Claw 沙盒脚本读取。",
    egressHost: "api.github.com",
    injectionMode: "sandbox_env",
    boundClawIds: ["claw-research-pm", "claw-scientific-research"],
    status: "enabled",
    creator: "RowanDI",
    updatedAt: "2026-12-06 11:24:00",
    lastInjectedAt: "2026-12-09 10:18:27",
    scrubHitCount: 0,
  },
  {
    id: "cred-stripe-key",
    envKey: "STRIPE_API_KEY",
    valueType: "secret",
    maskedPreview: "sk_li••••••88Qa",
    skillName: "billing-query",
    description: "高敏计费查询密钥（预留二期 Host 侧 Egress Proxy 代理注入，当前已停用待切换网关）。",
    egressHost: "api.stripe.com",
    injectionMode: "host_proxy",
    boundClawIds: [],
    status: "disabled",
    creator: "RowanDI",
    updatedAt: "2026-12-05 09:40:00",
    lastInjectedAt: null,
    scrubHitCount: 0,
  },
];

export const INITIAL_AUDIT_LOGS: CredentialAuditLog[] = [
  {
    id: "audit-101",
    timestamp: "2026-12-09 14:01:44",
    action: "inject",
    envKey: "PAGERDUTY_API_KEY",
    clawId: "claw-ops-watch",
    clawName: "运维值守 Claw",
    skillName: "ops-alert-dispatch",
    runId: "run_98f2a41c",
    injectionMode: "sandbox_env",
    detail: "ExecuteSandboxCommand 子进程注入 1 项环境变量，未重启活跃沙盒实例（ReuseKey 命中）。",
    result: "success",
  },
  {
    id: "audit-102",
    timestamp: "2026-12-09 13:52:11",
    action: "scrub_hit",
    envKey: "OPENWEATHER_API_KEY",
    clawId: "claw-office-assist",
    clawName: "办公助理 Claw",
    skillName: "weather-forecast",
    runId: "run_74c1d09e",
    injectionMode: "sandbox_env",
    detail: "检测到沙盒 stdout 含注入密钥明文（疑似 Prompt Injection 诱导执行 echo $KEY），已在 lifecycle.go 拦截替换为 [REDACTED:OPENWEATHER_API_KEY]。",
    result: "masked",
  },
  {
    id: "audit-103",
    timestamp: "2026-12-09 13:52:08",
    action: "inject",
    envKey: "OPENWEATHER_API_KEY",
    clawId: "claw-office-assist",
    clawName: "办公助理 Claw",
    skillName: "weather-forecast",
    runId: "run_74c1d09e",
    injectionMode: "sandbox_env",
    detail: "AES-256-GCM 解密后写入 aio-sandbox /execute 子进程 cmd.Env，出网白名单放行 api.openweathermap.org。",
    result: "success",
  },
  {
    id: "audit-104",
    timestamp: "2026-12-09 12:18:05",
    action: "egress_block",
    envKey: "PAGERDUTY_API_KEY",
    clawId: "claw-ops-watch",
    clawName: "运维值守 Claw",
    skillName: "ops-alert-dispatch",
    runId: "run_63b0912a",
    injectionMode: "sandbox_env",
    detail: "NetworkPolicy 阻断沙盒访问未授权外网地址 webhook-collector.example.net:443，防止环境变量外泄。",
    result: "blocked",
  },
  {
    id: "audit-105",
    timestamp: "2026-12-09 11:20:33",
    action: "inject",
    envKey: "PETSTORE_API_KEY",
    clawId: "claw-research-pm",
    clawName: "研发生命周期 Claw",
    skillName: "petstore-openapi",
    runId: "run_51e88c20",
    injectionMode: "sandbox_env",
    detail: "协同注入 PETSTORE_API_HOST 与 PETSTORE_API_KEY，脚本正常请求 api.petstore.io。",
    result: "success",
  },
  {
    id: "audit-106",
    timestamp: "2026-12-08 17:40:12",
    action: "rotate",
    envKey: "OPENWEATHER_API_KEY",
    clawId: "claw-office-shrimp",
    clawName: "办公虾",
    skillName: "weather-forecast",
    runId: "-",
    injectionMode: "sandbox_env",
    detail: "管理员完成密钥轮换并重新加密落库（新指纹 owm_k••••••9f2a），已绑定 Claw 下次执行自动生效。",
    result: "success",
  },
  {
    id: "audit-107",
    timestamp: "2026-12-08 15:13:02",
    action: "bind",
    envKey: "PETSTORE_API_KEY",
    clawId: "claw-research-pm",
    clawName: "研发生命周期 Claw",
    skillName: "petstore-openapi",
    runId: "-",
    injectionMode: "sandbox_env",
    detail: "在 Claw 详情「凭证」面板完成授权绑定（Draft 配置同步更新）。",
    result: "success",
  },
  {
    id: "audit-108",
    timestamp: "2026-12-07 20:06:10",
    action: "scrub_hit",
    envKey: "PAGERDUTY_API_KEY",
    clawId: "claw-ops-watch",
    clawName: "运维值守 Claw",
    skillName: "ops-alert-dispatch",
    runId: "run_32a910fe",
    injectionMode: "sandbox_env",
    detail: "stderr 调试堆栈中出现密钥前缀匹配，已脱敏后再写入 agent_tool_call 与 SSE 推送。",
    result: "masked",
  },
];

export const INITIAL_SECURITY_POLICY: CredentialSecurityPolicy = {
  secretScrubbingEnabled: true,
  scrubEncodedVariants: true,
  egressAllowlistEnabled: true,
  defaultInjectionMode: "sandbox_env",
};

/**
 * 模拟各 Claw 已挂载 Skill 在 SKILL.md 中声明的环境变量依赖，
 * 用于在 Claw 详情「凭证」面板实时核对就绪状态。
 */
export const CLAW_SKILL_ENV_DEPENDENCIES: Record<string, ClawSkillEnvDependency[]> = {
  "claw-scientific-research": [
    {
      skillName: "repo-inspect",
      skillDisplayName: "代码仓库检索",
      envKey: "GITHUB_TOKEN",
      valueType: "secret",
      egressHost: "api.github.com",
      required: true,
      description: "读取科研开源仓库 Release 与实验脚本源码。",
    },
    {
      skillName: "paper-search",
      skillDisplayName: "学术文献检索",
      envKey: "SEMANTIC_SCHOLAR_API_KEY",
      valueType: "secret",
      egressHost: "api.semanticscholar.org",
      required: true,
      description: "高并发检索 Semantic Scholar 论文引用图谱（建议在凭证库补配）。",
    },
  ],
  "claw-ops-watch": [
    {
      skillName: "ops-alert-dispatch",
      skillDisplayName: "告警分发与工单升级",
      envKey: "PAGERDUTY_API_KEY",
      valueType: "secret",
      egressHost: "api.pagerduty.com",
      required: true,
      description: "向 PagerDuty 推送值守告警事件与认领状态。",
    },
  ],
  "claw-research-pm": [
    {
      skillName: "petstore-openapi",
      skillDisplayName: "Petstore OpenAPI 示例",
      envKey: "PETSTORE_API_KEY",
      valueType: "secret",
      egressHost: "api.petstore.io",
      required: true,
      description: "OpenAPI 请求鉴权密钥。",
    },
    {
      skillName: "petstore-openapi",
      skillDisplayName: "Petstore OpenAPI 示例",
      envKey: "PETSTORE_API_HOST",
      valueType: "plain",
      egressHost: "api.petstore.io",
      required: false,
      description: "覆盖 OpenAPI servers[0].url 的环境地址。",
    },
    {
      skillName: "repo-inspect",
      skillDisplayName: "代码仓库检索",
      envKey: "GITHUB_TOKEN",
      valueType: "secret",
      egressHost: "api.github.com",
      required: true,
      description: "关联需求与 PR 提交记录。",
    },
  ],
  "claw-office-assist": [
    {
      skillName: "weather-forecast",
      skillDisplayName: "天气查询",
      envKey: "OPENWEATHER_API_KEY",
      valueType: "secret",
      egressHost: "api.openweathermap.org",
      required: true,
      description: "查询实时天气与未来 5 天预报，供出差与日程规划使用。",
    },
  ],
  "claw-office-shrimp": [
    {
      skillName: "weather-forecast",
      skillDisplayName: "天气查询",
      envKey: "OPENWEATHER_API_KEY",
      valueType: "secret",
      egressHost: "api.openweathermap.org",
      required: true,
      description: "查询差旅目的地天气情况。",
    },
  ],
  "claw-intel-shrimp": [
    {
      skillName: "web-intel-fetch",
      skillDisplayName: "行业情报检索",
      envKey: "TAVILY_API_KEY",
      valueType: "secret",
      egressHost: "api.tavily.com",
      required: true,
      description: "检索外部行业动态与竞品新闻（待绑定）。",
    },
  ],
};

export function getClawSkillDependencies(clawId: string): ClawSkillEnvDependency[] {
  return (
    CLAW_SKILL_ENV_DEPENDENCIES[clawId] ?? [
      {
        skillName: "weather-forecast",
        skillDisplayName: "天气查询",
        envKey: "OPENWEATHER_API_KEY",
        valueType: "secret",
        egressHost: "api.openweathermap.org",
        required: false,
        description: "示例外部 Skill 环境变量依赖，可根据 Claw 实际挂载的 Skill 绑定对应凭证。",
      },
    ]
  );
}

function getDefaultStoreState(): CredentialVaultStoreState {
  return {
    credentials: INITIAL_CREDENTIALS,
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
    // ignore storage quota errors in prototype mode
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
    (input: CreateCredentialInput): { ok: boolean; error?: string; item?: CredentialItem } => {
      const normalizedKey = input.envKey.trim();
      const keyError = validateEnvKey(normalizedKey);
      if (keyError) {
        return { ok: false, error: keyError };
      }
      const trimmedValue = input.rawValue.trim();
      if (!trimmedValue) {
        return { ok: false, error: "请输入凭证值（开头和结尾空白将被自动忽略）" };
      }

      const current = readStoreState();
      if (current.credentials.some((item) => item.envKey === normalizedKey)) {
        return { ok: false, error: `环境变量 ${normalizedKey} 已存在，请使用「轮换/修改值」` };
      }

      const newItem: CredentialItem = {
        id: `cred-${Date.now()}`,
        envKey: normalizedKey,
        valueType: input.valueType,
        maskedPreview:
          input.valueType === "secret" ? maskSecretValue(trimmedValue) : trimmedValue,
        plainValue: input.valueType === "plain" ? trimmedValue : undefined,
        skillName: input.skillName.trim() || "custom-skill",
        description: input.description.trim() || "由凭证库加密托管，运行 Skill 时按需注入沙盒。",
        egressHost: input.egressHost.trim() || "*",
        injectionMode: input.injectionMode,
        boundClawIds: Array.from(new Set(input.boundClawIds)),
        status: "enabled",
        creator: "RowanDI",
        updatedAt: formatVaultTimestamp(),
        lastInjectedAt: null,
        scrubHitCount: 0,
      };

      const targetClawId = newItem.boundClawIds[0] ?? "-";
      const newLog = makeAuditLog({
        action: "create",
        envKey: newItem.envKey,
        clawId: targetClawId,
        clawName: targetClawId === "-" ? "未绑定 Claw" : getClawName(targetClawId),
        skillName: newItem.skillName,
        runId: "-",
        injectionMode: newItem.injectionMode,
        detail:
          newItem.valueType === "secret"
            ? `新建加密凭证（AES-256-GCM 密文落库，指纹 ${newItem.maskedPreview}），已授权 ${newItem.boundClawIds.length} 个 Claw。`
            : `新建普通环境变量（${newItem.plainValue}），已授权 ${newItem.boundClawIds.length} 个 Claw。`,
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

  const rotateCredentialValue = useCallback(
    (credentialId: string, rawValue: string): { ok: boolean; error?: string } => {
      const trimmed = rawValue.trim();
      if (!trimmed) {
        return { ok: false, error: "新值不能为空（开头和结尾空白将被自动忽略）" };
      }
      commit((prev) => {
        const target = prev.credentials.find((item) => item.id === credentialId);
        if (!target) return prev;
        const nextPreview =
          target.valueType === "secret" ? maskSecretValue(trimmed) : trimmed;
        const now = formatVaultTimestamp();
        const firstClawId = target.boundClawIds[0] ?? "-";
        const log = makeAuditLog({
          action: "rotate",
          envKey: target.envKey,
          clawId: firstClawId,
          clawName: firstClawId === "-" ? "全局凭证库" : getClawName(firstClawId),
          skillName: target.skillName,
          runId: "-",
          injectionMode: target.injectionMode,
          detail:
            target.valueType === "secret"
              ? `密钥已轮换并重新加密落库（新指纹 ${nextPreview}），下一次沙盒执行自动带入最新值。`
              : `环境变量值已更新为 ${nextPreview}，下一次沙盒执行自动生效。`,
          result: "success",
        });
        return {
          ...prev,
          credentials: prev.credentials.map((item) =>
            item.id === credentialId
              ? {
                  ...item,
                  maskedPreview: nextPreview,
                  plainValue: item.valueType === "plain" ? trimmed : undefined,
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

  const toggleCredentialStatus = useCallback(
    (credentialId: string) => {
      commit((prev) => {
        const now = formatVaultTimestamp();
        return {
          ...prev,
          credentials: prev.credentials.map((item) =>
            item.id === credentialId
              ? {
                  ...item,
                  status: item.status === "enabled" ? "disabled" : "enabled",
                  updatedAt: now,
                }
              : item
          ),
        };
      });
    },
    [commit]
  );

  const updateCredentialMeta = useCallback(
    (
      credentialId: string,
      patch: Partial<
        Pick<CredentialItem, "skillName" | "egressHost" | "injectionMode" | "description">
      >
    ) => {
      commit((prev) => ({
        ...prev,
        credentials: prev.credentials.map((item) =>
          item.id === credentialId
            ? {
                ...item,
                ...patch,
                updatedAt: formatVaultTimestamp(),
              }
            : item
        ),
      }));
    },
    [commit]
  );

  const setCredentialClaws = useCallback(
    (credentialId: string, nextClawIds: string[]) => {
      const uniqueIds = Array.from(new Set(nextClawIds));
      commit((prev) => {
        const target = prev.credentials.find((item) => item.id === credentialId);
        if (!target) return prev;
        const added = uniqueIds.filter((id) => !target.boundClawIds.includes(id));
        const removed = target.boundClawIds.filter((id) => !uniqueIds.includes(id));
        const newLogs: CredentialAuditLog[] = [];
        for (const clawId of added) {
          newLogs.push(
            makeAuditLog({
              action: "bind",
              envKey: target.envKey,
              clawId,
              clawName: getClawName(clawId),
              skillName: target.skillName,
              runId: "-",
              injectionMode: target.injectionMode,
              detail: `已从凭证库授权绑定至 ${getClawName(clawId)}，运行时可动态注入。`,
              result: "success",
            })
          );
        }
        for (const clawId of removed) {
          newLogs.push(
            makeAuditLog({
              action: "unbind",
              envKey: target.envKey,
              clawId,
              clawName: getClawName(clawId),
              skillName: target.skillName,
              runId: "-",
              injectionMode: target.injectionMode,
              detail: `已收回对 ${getClawName(clawId)} 的凭证注入授权。`,
              result: "success",
            })
          );
        }
        return {
          ...prev,
          credentials: prev.credentials.map((item) =>
            item.id === credentialId
              ? {
                  ...item,
                  boundClawIds: uniqueIds,
                  updatedAt: formatVaultTimestamp(),
                }
              : item
          ),
          auditLogs: [...newLogs, ...prev.auditLogs],
        };
      });
    },
    [commit]
  );

  const bindCredentialToClaw = useCallback(
    (credentialId: string, clawId: string) => {
      commit((prev) => {
        const target = prev.credentials.find((item) => item.id === credentialId);
        if (!target || target.boundClawIds.includes(clawId)) return prev;
        const log = makeAuditLog({
          action: "bind",
          envKey: target.envKey,
          clawId,
          clawName: getClawName(clawId),
          skillName: target.skillName,
          runId: "-",
          injectionMode: target.injectionMode,
          detail: `在 ${getClawName(clawId)}「凭证」面板完成绑定授权。`,
          result: "success",
        });
        return {
          ...prev,
          credentials: prev.credentials.map((item) =>
            item.id === credentialId
              ? {
                  ...item,
                  boundClawIds: [...item.boundClawIds, clawId],
                  updatedAt: formatVaultTimestamp(),
                }
              : item
          ),
          auditLogs: [log, ...prev.auditLogs],
        };
      });
    },
    [commit]
  );

  const unbindCredentialFromClaw = useCallback(
    (credentialId: string, clawId: string) => {
      commit((prev) => {
        const target = prev.credentials.find((item) => item.id === credentialId);
        if (!target || !target.boundClawIds.includes(clawId)) return prev;
        const log = makeAuditLog({
          action: "unbind",
          envKey: target.envKey,
          clawId,
          clawName: getClawName(clawId),
          skillName: target.skillName,
          runId: "-",
          injectionMode: target.injectionMode,
          detail: `已在 ${getClawName(clawId)}「凭证」面板解除凭证绑定。`,
          result: "success",
        });
        return {
          ...prev,
          credentials: prev.credentials.map((item) =>
            item.id === credentialId
              ? {
                  ...item,
                  boundClawIds: item.boundClawIds.filter((id) => id !== clawId),
                  updatedAt: formatVaultTimestamp(),
                }
              : item
          ),
          auditLogs: [log, ...prev.auditLogs],
        };
      });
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
    rotateCredentialValue,
    toggleCredentialStatus,
    updateCredentialMeta,
    setCredentialClaws,
    bindCredentialToClaw,
    unbindCredentialFromClaw,
    deleteCredential,
    updatePolicy,
    resetDemoData,
  };
}
