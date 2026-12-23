"use client";

import { useMemo } from "react";
import { currentTimestamp } from "@/lib/agentos/agent-store";
import { createBrowserStore } from "@/lib/agentos/browser-store";
import { formatCompact } from "@/lib/agentos/format";
import type { AgentRecord } from "@/lib/mock/agentos/agents";
import {
  addQuotaRule,
  addQuotaTempBoost,
  API_KEY_QUOTA_RECORDS,
  cancelQuotaTempBoost,
  getRuleUsedTokens,
  QUOTA_PERIOD_LABEL,
  removeQuotaRule,
  SPACE_USERS,
  updateQuotaRule,
  useQuotaRules,
  type QuotaExceedAction,
  type QuotaPeriod,
  type QuotaRule,
  type QuotaScopeKey,
  type QuotaTempBoost,
} from "@/lib/mock/agentos/usage";

export type QuotaResourceKey = "token" | "budget" | "compute" | "sandbox" | "storage" | "concurrency";
export type QuotaTargetScope = Exclude<QuotaScopeKey, "space">;

export interface QuotaResource {
  key: QuotaResourceKey;
  title: string;
  description: string;
  /** 输入框里的单位 */
  unit: string;
  /** 输入框里的 1 对应多少实际数量 */
  unitScale: number;
  /** period：按周期累计，到期清零；current：看当前占用，没有周期 */
  kind: "period" | "current";
  usedLabel: string;
  /** 写在上限前面，如“同时 60 个”；按周期的用周期名 */
  limitPrefix?: string;
  /** 能分给哪些对象 */
  scopes: QuotaTargetScope[];
  exceed: { value: QuotaExceedAction; title: string; description: string }[];
  format: (value: number) => string;
}

const number = (value: number) => value.toLocaleString("zh-CN", { maximumFractionDigits: 1 });

/** 能限制的资源。新增一种时在这里加一条，再补初始数据。 */
export const QUOTA_RESOURCES: QuotaResource[] = [
  {
    key: "token",
    title: "Token",
    description: "调用模型消耗的 Token，输入和输出合计。",
    unit: "万 Token",
    unitScale: 10_000,
    kind: "period",
    usedLabel: "已用",
    scopes: ["agent", "user", "apiKey"],
    exceed: [
      { value: "warn", title: "只提醒", description: "用完后发提醒，新任务照常执行" },
      { value: "block", title: "拦截新任务", description: "拒绝新任务，正在运行的会跑完" },
    ],
    format: formatCompact,
  },
  {
    key: "budget",
    title: "预算",
    description: "模型、计算、沙箱和存储折算成的费用，单价在“成本分析”里看。",
    unit: "元",
    unitScale: 1,
    kind: "period",
    usedLabel: "已花",
    scopes: ["agent", "apiKey"],
    exceed: [
      { value: "warn", title: "只提醒", description: "超支后发提醒，新任务照常执行" },
      { value: "block", title: "拦截新任务", description: "拒绝新任务，正在运行的会跑完" },
    ],
    format: (value) => `¥${number(value)}`,
  },
  {
    key: "compute",
    title: "计算",
    description: "沙箱运行占用的 CPU，按“核数 × 小时”累计。",
    unit: "核时",
    unitScale: 1,
    kind: "period",
    usedLabel: "已用",
    scopes: ["agent", "user"],
    exceed: [
      { value: "warn", title: "只提醒", description: "用完后发提醒，新任务照常执行" },
      { value: "block", title: "拦截新任务", description: "不再启动新沙箱，正在运行的会跑完" },
    ],
    format: (value) => `${number(value)} 核时`,
  },
  {
    key: "sandbox",
    title: "沙箱",
    description: "同时开着的沙箱数。每个沙箱的规格和时长在“执行环境”里设。",
    unit: "个",
    unitScale: 1,
    kind: "current",
    usedLabel: "正在运行",
    limitPrefix: "同时",
    scopes: ["agent", "user"],
    exceed: [
      { value: "warn", title: "排队等待", description: "有沙箱结束后按顺序启动" },
      { value: "block", title: "直接拒绝", description: "不启动新沙箱，任务返回失败" },
    ],
    format: (value) => `${number(value)} 个`,
  },
  {
    key: "storage",
    title: "存储",
    description: "知识库、记忆库、会话文件和沙箱产物占用的空间。",
    unit: "GB",
    unitScale: 1,
    kind: "current",
    usedLabel: "已占用",
    limitPrefix: "最多",
    scopes: ["agent", "user"],
    exceed: [
      { value: "warn", title: "只提醒", description: "用满后发提醒，仍可写入" },
      { value: "block", title: "禁止写入", description: "不能再存新文件，已有文件照常读取" },
    ],
    format: (value) => `${number(value)} GB`,
  },
  {
    key: "concurrency",
    title: "并发",
    description: "同时进行的会话数，一次 API 调用也算一个。",
    unit: "个",
    unitScale: 1,
    kind: "current",
    usedLabel: "正在进行",
    limitPrefix: "同时",
    scopes: ["agent", "user", "apiKey"],
    exceed: [
      { value: "warn", title: "排队等待", description: "前面的会话结束后依次处理" },
      { value: "block", title: "直接拒绝", description: "提示当前繁忙，请稍后再试" },
    ],
    format: (value) => `${number(value)} 个`,
  },
];

export function findQuotaResource(key: string | null) {
  return QUOTA_RESOURCES.find((resource) => resource.key === key);
}

export const QUOTA_TARGET_SCOPES: Record<
  QuotaTargetScope,
  { label: string; inline: string; defaultLabel: string }
> = {
  agent: { label: "智能体", inline: "智能体", defaultLabel: "没有单独设置的智能体" },
  user: { label: "使用人", inline: "使用人", defaultLabel: "没有单独设置的使用人" },
  apiKey: { label: "API Key", inline: " API Key ", defaultLabel: "没有单独设置的 API Key" },
};

export interface QuotaItem extends Omit<QuotaRule, "period"> {
  resource: QuotaResourceKey;
  /** 看当前占用的资源没有周期 */
  period?: QuotaPeriod;
}

export type QuotaValues = Pick<QuotaItem, "period" | "limit" | "alertThreshold" | "onExceed">;

type StoredResource = Exclude<QuotaResourceKey, "token">;

const seed = (
  resource: QuotaResourceKey,
  scope: QuotaScopeKey,
  target: [id: string, name: string] | "default",
  limit: number,
  onExceed: QuotaExceedAction = "block",
  alertThreshold = 80
): QuotaItem => {
  const [targetId, targetName] = target === "default" ? ["default", "默认值"] : target;
  return {
    id: `${resource}-${scope}-${targetId}`,
    resource,
    scope,
    isDefault: target === "default",
    targetId,
    targetName,
    period: QUOTA_RESOURCES.find((item) => item.key === resource)?.kind === "period" ? "month" : undefined,
    limit,
    alertThreshold,
    onExceed,
    tempBoosts: [],
  };
};

const SPACE_TARGET: [string, string] = ["workspace", "本空间"];

const INITIAL_ITEMS: QuotaItem[] = [
  ...API_KEY_QUOTA_RECORDS.flatMap((record) =>
    record.limit ? [seed("token", "apiKey", [record.id, record.name], record.limit, record.onExceed, record.alertThreshold)] : []
  ),

  seed("budget", "space", SPACE_TARGET, 12_000, "warn"),
  seed("budget", "agent", "default", 1_500, "warn"),
  seed("budget", "agent", ["claw-research-pm", "研发生命周期 Claw"], 2_400),
  seed("budget", "agent", ["claw-ops-watch", "运维值守 Claw"], 2_000, "warn"),
  seed("budget", "apiKey", ["apikey-4", "生产环境主密钥"], 2_000),

  seed("compute", "space", SPACE_TARGET, 2_000),
  seed("compute", "agent", "default", 240, "warn"),
  seed("compute", "agent", ["claw-scientific-research", "科研 Claw"], 600),
  seed("compute", "agent", ["hosted-test", "回归测试 Agent"], 300),
  seed("compute", "user", "default", 400),

  seed("sandbox", "space", SPACE_TARGET, 60, "warn"),
  seed("sandbox", "agent", "default", 8, "warn"),
  seed("sandbox", "agent", ["claw-research-pm", "研发生命周期 Claw"], 16, "warn"),
  seed("sandbox", "agent", ["hosted-test", "回归测试 Agent"], 10, "warn"),
  seed("sandbox", "user", "default", 8, "warn"),

  seed("storage", "space", SPACE_TARGET, 500),
  seed("storage", "agent", "default", 60),
  seed("storage", "agent", ["claw-scientific-research", "科研 Claw"], 160),
  seed("storage", "user", "default", 30),
  seed("storage", "user", ["雷艳艳", "雷艳艳"], 50, "warn"),

  seed("concurrency", "space", SPACE_TARGET, 200, "warn"),
  seed("concurrency", "agent", "default", 30, "warn"),
  seed("concurrency", "agent", ["claw-office-assist", "办公助理 Claw"], 60, "warn"),
  seed("concurrency", "user", "default", 6),
  seed("concurrency", "apiKey", ["apikey-4", "生产环境主密钥"], 50),
];

const store = createBrowserStore<QuotaItem[]>("agentos.quotas.v1", INITIAL_ITEMS);

/** 空间合计。单个对象的用量按权重分，加起来等于合计。 */
const SPACE_USED: Record<StoredResource, number> = {
  budget: 9_360,
  compute: 1_318,
  sandbox: 37,
  storage: 342,
  concurrency: 96,
};

const AGENT_WEIGHTS: Record<StoredResource, Record<string, number>> = {
  budget: { "claw-research-pm": 24, "claw-ops-watch": 18, "claw-office-assist": 15, "claw-scientific-research": 13, "hosted-tender": 11, "claw-risk-review": 8, "hosted-test": 6, "legacy-faq": 5 },
  compute: { "claw-scientific-research": 39, "claw-research-pm": 14, "hosted-test": 21, "claw-ops-watch": 11, "hosted-tender": 8, "claw-office-assist": 7 },
  sandbox: { "claw-research-pm": 12, "hosted-test": 9, "claw-scientific-research": 6, "claw-ops-watch": 5, "hosted-tender": 3, "claw-office-assist": 2 },
  storage: { "claw-scientific-research": 33, "claw-research-pm": 11, "hosted-tender": 10, "claw-office-assist": 9, "legacy-faq": 8, "claw-ops-watch": 7, "claw-risk-review": 5 },
  concurrency: { "claw-office-assist": 38, "claw-ops-watch": 20, "claw-research-pm": 17, "hosted-tender": 9, "claw-scientific-research": 7, "legacy-faq": 5 },
};

const USER_WEIGHTS: Record<StoredResource, Record<string, number>> = {
  budget: {},
  compute: { 雷艳艳: 29, 周天野: 24, 赵士杰: 13, 邸若楠: 12, Rowan: 8, 刘浩然: 6, 陈雨桐: 4, 孙佳怡: 4 },
  sandbox: { 周天野: 5, 雷艳艳: 4, 邸若楠: 3, 赵士杰: 2, Rowan: 2 },
  storage: { 雷艳艳: 43, 周天野: 17, 赵士杰: 15, 邸若楠: 11, Rowan: 9, 陈雨桐: 7, 刘浩然: 4, 孙佳怡: 3 },
  concurrency: { 邸若楠: 3, 周天野: 4, 雷艳艳: 2, Rowan: 2, 赵士杰: 1, 孙佳怡: 1 },
};

const API_KEY_USED: Partial<Record<StoredResource, Record<string, number>>> = {
  budget: { "apikey-4": 1_520, "apikey-5": 868, "apikey-1": 556, "apikey-2": 141, "apikey-3": 37 },
  concurrency: { "apikey-4": 34, "apikey-5": 6, "apikey-1": 3 },
};

/** 本周、今天的用量占本月的比例 */
const PERIOD_RATIO: Record<QuotaPeriod, number> = { month: 1, week: 0.16, day: 0.05 };

function storedUsed(resource: StoredResource, scope: QuotaScopeKey, targetId: string) {
  if (scope === "space") return SPACE_USED[resource];
  if (scope === "apiKey") return API_KEY_USED[resource]?.[targetId] ?? 0;
  if (scope === "agent") {
    const weights = AGENT_WEIGHTS[resource];
    const total = Object.values(weights).reduce((sum, weight) => sum + weight, 0);
    const used = ((weights[targetId] ?? 0) / total) * SPACE_USED[resource];
    return Math.round(used);
  }
  return USER_WEIGHTS[resource][targetId] ?? 0;
}

export function getTargetUsed(
  resource: QuotaResourceKey,
  scope: QuotaScopeKey,
  targetId: string,
  period: QuotaPeriod | undefined
) {
  if (resource === "token") {
    return getRuleUsedTokens({
      id: "",
      scope,
      targetId,
      targetName: "",
      period: period ?? "month",
      limit: 0,
      alertThreshold: 80,
      onExceed: "warn",
      tempBoosts: [],
    });
  }
  const used = storedUsed(resource, scope, targetId);
  return period ? Math.round(used * PERIOD_RATIO[period]) : used;
}

export function getItemUsed(item: QuotaItem) {
  return getTargetUsed(item.resource, item.scope, item.targetId, item.period);
}

export function getItemLimit(item: Pick<QuotaItem, "limit" | "tempBoosts">) {
  return item.limit + item.tempBoosts.reduce((sum, boost) => sum + boost.amount, 0);
}

export function quotaLimitText(resource: QuotaResource, item: Pick<QuotaItem, "period" | "limit">) {
  const prefix = item.period ? QUOTA_PERIOD_LABEL[item.period] : resource.limitPrefix;
  return `${prefix} ${resource.format(item.limit)}`;
}

export type QuotaTone = "normal" | "warning" | "danger";

export function getItemTone(used: number, limit: number, alertThreshold: number): QuotaTone {
  const percent = limit > 0 ? (used / limit) * 100 : 0;
  if (percent >= 100) return "danger";
  return percent >= alertThreshold ? "warning" : "normal";
}

/** 全部配额。Token 的空间、智能体和使用人配额与“我的用量”共用一份。 */
export function useQuotaItems(): QuotaItem[] {
  const tokenRules = useQuotaRules();
  const stored = store.use();
  return useMemo(
    () => [...tokenRules.map((rule): QuotaItem => ({ ...rule, resource: "token" })), ...stored],
    [tokenRules, stored]
  );
}

export function listQuotaTargets(scope: QuotaTargetScope, agents: AgentRecord[]) {
  if (scope === "agent") return agents.map(({ id, name }) => ({ id, name }));
  if (scope === "user") return SPACE_USERS.map((name) => ({ id: name, name }));
  return API_KEY_QUOTA_RECORDS.map(({ id, name }) => ({ id, name }));
}

const isSharedToken = (item: Pick<QuotaItem, "resource" | "scope">) => item.resource === "token" && item.scope !== "apiKey";

export function addQuotaItem(
  input: QuotaValues & Pick<QuotaItem, "resource" | "scope" | "targetId" | "targetName">
) {
  if (isSharedToken(input)) {
    const { scope, targetId, targetName, period = "month", limit, alertThreshold, onExceed } = input;
    addQuotaRule({ scope, targetId, targetName, period, limit, alertThreshold, onExceed });
    return;
  }
  store.set((items) => [...items, { ...input, id: `${input.resource}-${input.scope}-${input.targetId}`, tempBoosts: [] }]);
}

function patchItem(id: string, patch: (item: QuotaItem) => QuotaItem) {
  store.set((items) => items.map((item) => (item.id === id ? patch(item) : item)));
}

export function updateQuotaItem(item: QuotaItem, values: QuotaValues) {
  if (isSharedToken(item)) {
    const { period = "month", limit, alertThreshold, onExceed } = values;
    updateQuotaRule(item.id, { period, limit, alertThreshold, onExceed });
    return;
  }
  patchItem(item.id, (current) => ({ ...current, ...values }));
}

export function removeQuotaItem(item: QuotaItem) {
  if (isSharedToken(item)) removeQuotaRule(item.id);
  else store.set((items) => items.filter((current) => current.id !== item.id));
}

export type QuotaBoostInput = Pick<QuotaTempBoost, "amount" | "expiresAt" | "reason">;

export function addQuotaItemBoost(item: QuotaItem, input: QuotaBoostInput) {
  if (isSharedToken(item)) {
    addQuotaTempBoost(item.id, input);
    return;
  }
  const boost: QuotaTempBoost = { ...input, id: `boost-${Date.now()}`, createdAt: currentTimestamp() };
  patchItem(item.id, (current) => ({ ...current, tempBoosts: [...current.tempBoosts, boost] }));
}

export function cancelQuotaItemBoost(item: QuotaItem, boostId: string) {
  if (isSharedToken(item)) {
    cancelQuotaTempBoost(item.id, boostId);
    return;
  }
  patchItem(item.id, (current) => ({
    ...current,
    tempBoosts: current.tempBoosts.filter((boost) => boost.id !== boostId),
  }));
}
