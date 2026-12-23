"use client";

import { useSyncExternalStore } from "react";
import { CURRENT_USER } from "@/lib/agentos/agent-store";
import { formatCompact } from "@/lib/agentos/format";
import type { LoggedRun } from "@/lib/agentos/run-log";
import { agentRecords, type AgentRecord } from "@/lib/mock/agentos/agents";
import { getOverviewUsage, type UsagePoint } from "@/lib/mock/agentos/overview";

export type QuotaScopeKey = "space" | "agent" | "user" | "apiKey";
export type QuotaScopeMode = "single" | "default-and-overrides" | "readonly-link";
export type QuotaPeriod = "day" | "week" | "month";
export type QuotaExceedAction = "warn" | "block";
export type UsageDimension = "agent" | "model" | "apiKey" | "user";

export interface QuotaTargetCandidate {
  id: string;
  name: string;
}

export interface QuotaScopeConfig {
  key: QuotaScopeKey;
  title: string;
  description: string;
  mode: QuotaScopeMode;
  itemLabel: string;
  defaultTargetLabel?: string;
  addButtonLabel?: string;
  readonlyHint?: string;
  manageHref?: string;
  manageLinkLabel?: string;
  /** 静态可选对象列表；动态对象（如 Agent）通过 getScopeTargetCandidates 提供 */
  candidates?: readonly QuotaTargetCandidate[];
}

export interface QuotaTempBoost {
  id: string;
  amount: number;
  expiresAt: string;
  reason: string;
  createdAt: string;
}

export interface QuotaRule {
  id: string;
  scope: QuotaScopeKey;
  isDefault?: boolean;
  targetId: string;
  targetName: string;
  period: QuotaPeriod;
  limit: number;
  alertThreshold: number;
  onExceed: QuotaExceedAction;
  tempBoosts: QuotaTempBoost[];
}

export interface QuotaRuleInput {
  scope: QuotaScopeKey;
  targetId: string;
  targetName: string;
  period: QuotaPeriod;
  limit: number;
  alertThreshold: number;
  onExceed: QuotaExceedAction;
}

export interface ApiKeyQuotaRecord {
  id: string;
  name: string;
  status: "enabled" | "disabled";
  usedTokens: number;
  inputTokens: number;
  outputTokens: number;
  period?: QuotaPeriod;
  limit?: number;
  alertThreshold?: number;
  onExceed?: QuotaExceedAction;
}

export interface UsageBreakdownRow {
  id: string;
  name: string;
  subtitle?: string;
  agent?: AgentRecord;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  share: number;
  quota?: {
    used: number;
    limit: number;
    alertThreshold: number;
    period: QuotaPeriod;
    isDefault?: boolean;
  };
}

export interface SpaceUsageSummary {
  monthUsedTokens: number;
  monthInputTokens: number;
  monthOutputTokens: number;
  baseQuota: number;
  boostTotal: number;
  effectiveQuota: number;
  usedRatio: number;
  usedPercentRounded: number;
  alertThreshold: number;
  dailyQuota: number;
  last7DailyAvg: number;
  estimatedRunOutText: string;
  estimatedRunOutNote: string;
  blockedCount: number;
  blockedNote: string;
  period: QuotaPeriod;
}

export interface MyUsageData {
  userName: string;
  period: QuotaPeriod;
  monthUsedTokens: number;
  monthInputTokens: number;
  monthOutputTokens: number;
  effectiveLimit: number;
  remainingTokens: number;
  usedRatio: number;
  alertThreshold: number;
  resetTimeLabel: string;
  resetNote: string;
  tempBoosts: QuotaTempBoost[];
  daily14Points: UsagePoint[];
  agentRows: {
    agent: AgentRecord;
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
    share: number;
  }[];
}

export const TODAY_DATE = "2026-12-23";
export const DEFAULT_BOOST_EXPIRES_AT = "2026-12-26";
const STAMP = "2026-12-23 09:42";
const NOW_UTC = Date.UTC(2026, 11, 23, 10);
const DAY_MS = 24 * 3_600_000;
const DAYS_IN_DECEMBER = 31;
export const SPACE_DEFAULT_MONTHLY_QUOTA = 420_000_000;

export const SPACE_USERS = ["邸若楠", "雷艳艳", "周天野", "赵士杰", "Rowan", "陈雨桐", "刘浩然", "孙佳怡"] as const;

export const QUOTA_PERIOD_LABEL: Record<QuotaPeriod, string> = {
  day: "每日",
  week: "每周",
  month: "每月",
};

export const QUOTA_PERIOD_OPTIONS: { value: QuotaPeriod; label: string }[] = [
  { value: "day", label: "日" },
  { value: "week", label: "周" },
  { value: "month", label: "月" },
];

export const QUOTA_EXCEED_LABEL: Record<QuotaExceedAction, string> = {
  warn: "只提醒",
  block: "拦截新任务",
};

export const QUOTA_EXCEED_OPTIONS: { value: QuotaExceedAction; title: string; description: string }[] = [
  { value: "warn", title: "只提醒", description: "用完后发送提醒，不阻止新任务继续执行" },
  { value: "block", title: "拦截新任务", description: "用完后拒绝新任务，正在运行的任务会继续完成" },
];

export const USAGE_DIMENSION_OPTIONS: { value: UsageDimension; label: string }[] = [
  { value: "agent", label: "按 Agent" },
  { value: "model", label: "按模型" },
  { value: "apiKey", label: "按 API Key" },
  { value: "user", label: "按使用人" },
];

/** 配额对象配置列表：后续新增“模型”或“项目”等对象时，只需在此追加一条配置。 */
export const QUOTA_SCOPES: QuotaScopeConfig[] = [
  {
    key: "space",
    title: "本空间",
    description: "本空间所有调用共享的总上限。",
    mode: "single",
    itemLabel: "空间",
  },
  {
    key: "agent",
    title: "单个 Agent",
    description: "未单独设置的 Agent 按默认值计算，可为重点或高消耗 Agent 单独设置配额。",
    mode: "default-and-overrides",
    itemLabel: "Agent",
    defaultTargetLabel: "所有未单独设置的 Agent",
    addButtonLabel: "添加 Agent 配额",
  },
  {
    key: "user",
    title: "使用人",
    description: "按空间成员分别统计，未单独设置的成员按每人默认值计算。",
    mode: "default-and-overrides",
    itemLabel: "使用人",
    defaultTargetLabel: "所有未单独设置的成员",
    addButtonLabel: "添加使用人配额",
    candidates: SPACE_USERS.map((name) => ({ id: name, name })),
  },
  {
    key: "apiKey",
    title: "API Key",
    description: "通过 API Key 发起的调用配额在 API Key 管理里设置。",
    mode: "readonly-link",
    itemLabel: "API Key",
    readonlyHint: "在 API Key 管理里设置",
    manageHref: "/api-key",
    manageLinkLabel: "去 API Key 管理",
  },
];

const overview30d = getOverviewUsage("30d");
export const DAILY_USAGE_30D: UsagePoint[] = overview30d.points;

function sumPoints(points: UsagePoint[]) {
  return points.reduce(
    (acc, item) => ({
      inputTokens: acc.inputTokens + item.inputTokens,
      outputTokens: acc.outputTokens + item.outputTokens,
      totalTokens: acc.totalTokens + item.inputTokens + item.outputTokens,
    }),
    { inputTokens: 0, outputTokens: 0, totalTokens: 0 }
  );
}

const decemberPoints = DAILY_USAGE_30D.filter((point) => point.label.startsWith("12-"));
const monthTotals = sumPoints(decemberPoints);
const last7Totals = sumPoints(DAILY_USAGE_30D.slice(-7));
const todayTotals = sumPoints(DAILY_USAGE_30D.slice(-1));

const PERIOD_FACTOR: Record<QuotaPeriod, number> = {
  month: 1,
  week: last7Totals.totalTokens / monthTotals.totalTokens,
  day: todayTotals.totalTokens / monthTotals.totalTokens,
};

function distributeByWeight<T extends { weight: number }>(
  items: T[],
  totalInput: number,
  totalOutput: number
): (T & { inputTokens: number; outputTokens: number; totalTokens: number; share: number })[] {
  const weightSum = items.reduce((acc, item) => acc + item.weight, 0);
  const grandTotal = totalInput + totalOutput;
  let allocatedIn = 0;
  let allocatedOut = 0;

  return items.map((item, index) => {
    const isLast = index === items.length - 1;
    const ratio = weightSum > 0 ? item.weight / weightSum : 0;
    const inputTokens = isLast ? totalInput - allocatedIn : Math.round(totalInput * ratio);
    const outputTokens = isLast ? totalOutput - allocatedOut : Math.round(totalOutput * ratio);
    allocatedIn += inputTokens;
    allocatedOut += outputTokens;
    const totalTokens = inputTokens + outputTokens;
    return {
      ...item,
      inputTokens,
      outputTokens,
      totalTokens,
      share: grandTotal > 0 ? totalTokens / grandTotal : 0,
    };
  });
}

const AGENT_MONTH_USAGE = distributeByWeight(
  [...overview30d.agents]
    .sort((a, b) => b.tokens - a.tokens)
    .map((row) => ({ agentId: row.agent.id, weight: row.tokens })),
  monthTotals.inputTokens,
  monthTotals.outputTokens
);

const MODEL_SPECS: { id: string; name: string; subtitle: string; weight: number }[] = [
  { id: "qwen-plus", name: "qwen-plus", subtitle: "通义对话服务", weight: 34 },
  { id: "deepseek-chat", name: "deepseek-chat", subtitle: "DeepSeek 推理", weight: 24 },
  { id: "qwen-max", name: "qwen-max", subtitle: "通义对话服务", weight: 18 },
  { id: "moonshot-v1-128k", name: "moonshot-v1-128k", subtitle: "Kimi 长文本", weight: 11 },
  { id: "abab6.5s-chat", name: "abab6.5s-chat", subtitle: "MiniMax 办公模型", weight: 8 },
  { id: "embedding-3", name: "embedding-3", subtitle: "检索向量服务", weight: 5 },
];

const MODEL_MONTH_USAGE = distributeByWeight(MODEL_SPECS, monthTotals.inputTokens, monthTotals.outputTokens);

const USER_SPECS: { id: string; name: string; weight: number }[] = [
  { id: "周天野", name: "周天野", weight: 18.5 },
  { id: "邸若楠", name: "邸若楠", weight: 15.1 },
  { id: "雷艳艳", name: "雷艳艳", weight: 14.4 },
  { id: "赵士杰", name: "赵士杰", weight: 13.8 },
  { id: "Rowan", name: "Rowan", weight: 11.4 },
  { id: "刘浩然", name: "刘浩然", weight: 10.2 },
  { id: "陈雨桐", name: "陈雨桐", weight: 8.8 },
  { id: "孙佳怡", name: "孙佳怡", weight: 7.8 },
];

const USER_MONTH_USAGE = distributeByWeight(USER_SPECS, monthTotals.inputTokens, monthTotals.outputTokens);

const API_KEY_TOTAL_INPUT = 95_340_000;
const API_KEY_TOTAL_OUTPUT = 19_660_000;

const API_KEY_SPECS: {
  id: string;
  name: string;
  status: "enabled" | "disabled";
  weight: number;
  period?: QuotaPeriod;
  limit?: number;
  alertThreshold?: number;
  onExceed?: QuotaExceedAction;
}[] = [
  {
    id: "apikey-4",
    name: "生产环境主密钥",
    status: "enabled",
    weight: 48.7,
    period: "month",
    limit: 65_000_000,
    alertThreshold: 80,
    onExceed: "block",
  },
  {
    id: "apikey-5",
    name: "数据分析专用密钥",
    status: "enabled",
    weight: 27.8,
    period: "month",
    limit: 50_000_000,
    alertThreshold: 80,
    onExceed: "warn",
  },
  {
    id: "apikey-1",
    name: "ccx",
    status: "enabled",
    weight: 17.8,
    period: "month",
    limit: 20_000_000,
    alertThreshold: 80,
    onExceed: "block",
  },
  {
    id: "apikey-2",
    name: "测试",
    status: "enabled",
    weight: 4.5,
  },
  {
    id: "apikey-3",
    name: "测试apikey",
    status: "disabled",
    weight: 1.2,
  },
];

export const API_KEY_QUOTA_RECORDS: ApiKeyQuotaRecord[] = distributeByWeight(
  API_KEY_SPECS,
  API_KEY_TOTAL_INPUT,
  API_KEY_TOTAL_OUTPUT
).map((item) => ({
  id: item.id,
  name: item.name,
  status: item.status,
  usedTokens: item.totalTokens,
  inputTokens: item.inputTokens,
  outputTokens: item.outputTokens,
  period: item.period,
  limit: item.limit,
  alertThreshold: item.alertThreshold,
  onExceed: item.onExceed,
}));

const INITIAL_QUOTA_RULES: QuotaRule[] = [
  {
    id: "quota-space",
    scope: "space",
    targetId: "workspace",
    targetName: "本空间总配额",
    period: "month",
    limit: SPACE_DEFAULT_MONTHLY_QUOTA,
    alertThreshold: 80,
    onExceed: "block",
    tempBoosts: [],
  },
  {
    id: "quota-agent-default",
    scope: "agent",
    isDefault: true,
    targetId: "default",
    targetName: "单个 Agent 默认值",
    period: "month",
    limit: 35_000_000,
    alertThreshold: 80,
    onExceed: "warn",
    tempBoosts: [],
  },
  {
    id: "quota-agent-research-pm",
    scope: "agent",
    targetId: "claw-research-pm",
    targetName: "研发生命周期 Claw",
    period: "month",
    limit: 75_000_000,
    alertThreshold: 80,
    onExceed: "block",
    tempBoosts: [
      {
        id: "boost-init-1",
        amount: 5_000_000,
        expiresAt: "2026-12-26",
        reason: "年底版本集中评审，临时放宽额度",
        createdAt: "2026-12-22 18:10",
      },
    ],
  },
  {
    id: "quota-agent-ops-watch",
    scope: "agent",
    targetId: "claw-ops-watch",
    targetName: "运维值守 Claw",
    period: "month",
    limit: 60_000_000,
    alertThreshold: 80,
    onExceed: "warn",
    tempBoosts: [],
  },
  {
    id: "quota-agent-office-assist",
    scope: "agent",
    targetId: "claw-office-assist",
    targetName: "办公助理 Claw",
    period: "month",
    limit: 80_000_000,
    alertThreshold: 80,
    onExceed: "warn",
    tempBoosts: [],
  },
  {
    id: "quota-agent-hosted-tender",
    scope: "agent",
    targetId: "hosted-tender",
    targetName: "标书审查 Agent",
    period: "month",
    limit: 45_000_000,
    alertThreshold: 80,
    onExceed: "block",
    tempBoosts: [],
  },
  {
    id: "quota-user-default",
    scope: "user",
    isDefault: true,
    targetId: "default",
    targetName: "使用人默认值",
    period: "month",
    limit: 50_000_000,
    alertThreshold: 80,
    onExceed: "block",
    tempBoosts: [],
  },
  {
    id: "quota-user-zhoutianye",
    scope: "user",
    targetId: "周天野",
    targetName: "周天野",
    period: "month",
    limit: 60_000_000,
    alertThreshold: 80,
    onExceed: "block",
    tempBoosts: [],
  },
  {
    id: "quota-user-diruonan",
    scope: "user",
    targetId: "邸若楠",
    targetName: "邸若楠",
    period: "month",
    limit: 60_000_000,
    alertThreshold: 80,
    onExceed: "block",
    tempBoosts: [],
  },
  {
    id: "quota-user-leiyanyan",
    scope: "user",
    targetId: "雷艳艳",
    targetName: "雷艳艳",
    period: "month",
    limit: 70_000_000,
    alertThreshold: 80,
    onExceed: "warn",
    tempBoosts: [],
  },
];

const STORAGE_KEY = "agentos.usage-quotas.v2";

let cachedRules: QuotaRule[] | undefined;
let nextSeq = 1;
const listeners = new Set<() => void>();

function loadRules(): QuotaRule[] {
  if (cachedRules) return cachedRules;
  if (typeof window === "undefined") return INITIAL_QUOTA_RULES;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      cachedRules = INITIAL_QUOTA_RULES;
      return cachedRules;
    }
    const parsed = JSON.parse(raw) as QuotaRule[];
    cachedRules = Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_QUOTA_RULES;
  } catch {
    cachedRules = INITIAL_QUOTA_RULES;
  }
  return cachedRules;
}

function commitRules(next: QuotaRule[]) {
  cachedRules = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore storage errors */
    }
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getServerSnapshot() {
  return INITIAL_QUOTA_RULES;
}

export function useQuotaRules(): QuotaRule[] {
  return useSyncExternalStore(subscribe, loadRules, getServerSnapshot);
}

export function addQuotaRule(input: QuotaRuleInput): QuotaRule {
  const current = loadRules();
  const created: QuotaRule = {
    id: `quota-${input.scope}-${nextSeq++}`,
    ...input,
    tempBoosts: [],
  };
  commitRules([...current, created]);
  return created;
}

export function updateQuotaRule(
  id: string,
  patch: Pick<QuotaRule, "period" | "limit" | "alertThreshold" | "onExceed">
) {
  const current = loadRules();
  commitRules(current.map((rule) => (rule.id === id ? { ...rule, ...patch } : rule)));
}

export function removeQuotaRule(id: string) {
  const current = loadRules();
  commitRules(current.filter((rule) => rule.id !== id));
}

export function addQuotaTempBoost(
  ruleId: string,
  input: { amount: number; expiresAt: string; reason: string }
) {
  const current = loadRules();
  const boost: QuotaTempBoost = {
    id: `boost-${nextSeq++}`,
    amount: input.amount,
    expiresAt: input.expiresAt,
    reason: input.reason,
    createdAt: STAMP,
  };
  commitRules(
    current.map((rule) =>
      rule.id === ruleId ? { ...rule, tempBoosts: [...rule.tempBoosts, boost] } : rule
    )
  );
}

export function cancelQuotaTempBoost(ruleId: string, boostId: string) {
  const current = loadRules();
  commitRules(
    current.map((rule) =>
      rule.id === ruleId
        ? { ...rule, tempBoosts: rule.tempBoosts.filter((boost) => boost.id !== boostId) }
        : rule
    )
  );
}

export function getBoostTotal(rule: Pick<QuotaRule, "tempBoosts">): number {
  return rule.tempBoosts.reduce((acc, boost) => acc + boost.amount, 0);
}

export function getEffectiveLimit(rule: Pick<QuotaRule, "limit" | "tempBoosts">): number {
  return rule.limit + getBoostTotal(rule);
}

export function formatBoostBadge(boost: QuotaTempBoost): string {
  const md = boost.expiresAt.length >= 10 ? boost.expiresAt.slice(5, 10) : boost.expiresAt;
  return `+${formatCompact(boost.amount)}，${md} 失效`;
}

export function getMonthlyUsedForTarget(scope: QuotaScopeKey, targetId: string): number {
  if (scope === "space") return monthTotals.totalTokens;
  if (scope === "agent") {
    return AGENT_MONTH_USAGE.find((row) => row.agentId === targetId)?.totalTokens ?? 0;
  }
  if (scope === "user") {
    return USER_MONTH_USAGE.find((row) => row.id === targetId)?.totalTokens ?? 0;
  }
  if (scope === "apiKey") {
    return API_KEY_QUOTA_RECORDS.find((row) => row.id === targetId)?.usedTokens ?? 0;
  }
  return 0;
}

export function getRuleUsedTokens(rule: QuotaRule): number {
  const monthly = getMonthlyUsedForTarget(rule.scope, rule.targetId);
  return Math.round(monthly * PERIOD_FACTOR[rule.period]);
}

export function getScopeTargetCandidates(
  scope: QuotaScopeConfig,
  agents: AgentRecord[]
): QuotaTargetCandidate[] {
  if (scope.key === "agent") {
    return agents.map((agent) => ({ id: agent.id, name: agent.name }));
  }
  return [...(scope.candidates ?? [])];
}

export function getDefaultScopeStats(
  scope: QuotaScopeConfig,
  rules: QuotaRule[],
  agents: AgentRecord[]
): {
  applicableCount: number;
  highestTargetName: string;
  highestUsedTokens: number;
} {
  const defaultRule = rules.find((item) => item.scope === scope.key && item.isDefault);
  const period = defaultRule?.period ?? "month";
  const overrideIds = new Set(
    rules.filter((item) => item.scope === scope.key && !item.isDefault).map((item) => item.targetId)
  );
  const candidates = getScopeTargetCandidates(scope, agents).filter(
    (item) => !overrideIds.has(item.id)
  );

  let highestTargetName = "—";
  let highestUsedTokens = 0;
  for (const candidate of candidates) {
    const used = Math.round(
      getMonthlyUsedForTarget(scope.key, candidate.id) * PERIOD_FACTOR[period]
    );
    if (used > highestUsedTokens) {
      highestUsedTokens = used;
      highestTargetName = candidate.name;
    }
  }
  return { applicableCount: candidates.length, highestTargetName, highestUsedTokens };
}

function toMonthlyEquivalent(limit: number, period: QuotaPeriod): number {
  if (period === "day") return limit * DAYS_IN_DECEMBER;
  if (period === "week") return Math.round((limit / 7) * DAYS_IN_DECEMBER);
  return limit;
}

export function getSpaceUsageSummary(rules: QuotaRule[]): SpaceUsageSummary {
  const spaceRule = rules.find((rule) => rule.scope === "space") ?? INITIAL_QUOTA_RULES[0];
  const baseQuota = toMonthlyEquivalent(spaceRule.limit, spaceRule.period);
  const boostTotal = getBoostTotal(spaceRule);
  const effectiveQuota = baseQuota + boostTotal;
  const monthUsedTokens = monthTotals.totalTokens;
  const usedRatio = effectiveQuota > 0 ? monthUsedTokens / effectiveQuota : 0;
  const usedPercentRounded = Math.round(usedRatio * 100);
  const last7DailyAvg = last7Totals.totalTokens / 7;
  const dailyQuota = Math.round(effectiveQuota / DAYS_IN_DECEMBER);
  const remaining = effectiveQuota - monthUsedTokens;

  let estimatedRunOutText: string;
  let estimatedRunOutNote: string;

  if (remaining <= 0) {
    estimatedRunOutText = "已用完";
    estimatedRunOutNote = `已超出本月配额 ${formatCompact(Math.abs(remaining))}`;
  } else {
    const runOut = new Date(NOW_UTC + (remaining / last7DailyAvg) * DAY_MS);
    if (runOut.getUTCFullYear() === 2026 && runOut.getUTCMonth() === 11) {
      estimatedRunOutText = `${runOut.getUTCMonth() + 1} 月 ${runOut.getUTCDate()} 日`;
      estimatedRunOutNote = `按近 7 天日均 ${formatCompact(Math.round(last7DailyAvg))} 测算`;
    } else {
      estimatedRunOutText = "本月内充足";
      const remainingDays = DAYS_IN_DECEMBER - 23;
      const projectedLeft = Math.max(0, Math.round(remaining - last7DailyAvg * remainingDays));
      estimatedRunOutNote = `按近 7 天日均测算，月底预计剩余 ${formatCompact(projectedLeft)}`;
    }
  }

  return {
    monthUsedTokens,
    monthInputTokens: monthTotals.inputTokens,
    monthOutputTokens: monthTotals.outputTokens,
    baseQuota,
    boostTotal,
    effectiveQuota,
    usedRatio,
    usedPercentRounded,
    alertThreshold: spaceRule.alertThreshold,
    dailyQuota,
    last7DailyAvg,
    estimatedRunOutText,
    estimatedRunOutNote,
    blockedCount: 23,
    blockedNote: "涉及 1 个 Agent、1 名成员、1 个 API Key",
    period: spaceRule.period,
  };
}

/** 把使用端刚跑完的任务计入各 Agent 的本月用量；第一次有用量的 Agent 排在最后。 */
function withLoggedRuns(usage: typeof AGENT_MONTH_USAGE, runs: LoggedRun[]): typeof AGENT_MONTH_USAGE {
  if (!runs.length) return usage;
  const byAgent = new Map(usage.map((item) => [item.agentId, { ...item }]));
  for (const run of runs) {
    const item = byAgent.get(run.agentId) ?? { agentId: run.agentId, weight: 0, inputTokens: 0, outputTokens: 0, totalTokens: 0, share: 0 };
    item.inputTokens += run.inputTokens;
    item.outputTokens += run.outputTokens;
    item.totalTokens += run.inputTokens + run.outputTokens;
    item.share = item.totalTokens / monthTotals.totalTokens;
    byAgent.set(run.agentId, item);
  }
  return [...byAgent.values()];
}

export function getUsageBreakdown(
  dimension: UsageDimension,
  rules: QuotaRule[],
  agents: AgentRecord[],
  runs: LoggedRun[]
): UsageBreakdownRow[] {
  if (dimension === "agent") {
    const defaultRule = rules.find((rule) => rule.scope === "agent" && rule.isDefault);
    const agentById = new Map(agents.map((agent) => [agent.id, agent]));

    return withLoggedRuns(AGENT_MONTH_USAGE, runs).map((item) => {
      const agent =
        agentById.get(item.agentId) ?? agentRecords.find((record) => record.id === item.agentId);
      const override = rules.find(
        (rule) => rule.scope === "agent" && !rule.isDefault && rule.targetId === item.agentId
      );
      const applied = override ?? defaultRule;
      const quota = applied
        ? {
            used: Math.round(item.totalTokens * PERIOD_FACTOR[applied.period]),
            limit: getEffectiveLimit(applied),
            alertThreshold: applied.alertThreshold,
            period: applied.period,
            isDefault: Boolean(applied.isDefault),
          }
        : undefined;

      return {
        id: item.agentId,
        name: agent?.name ?? item.agentId,
        agent,
        inputTokens: item.inputTokens,
        outputTokens: item.outputTokens,
        totalTokens: item.totalTokens,
        share: item.share,
        quota,
      };
    });
  }

  if (dimension === "model") {
    return MODEL_MONTH_USAGE.map((item) => ({
      id: item.id,
      name: item.name,
      subtitle: item.subtitle,
      inputTokens: item.inputTokens,
      outputTokens: item.outputTokens,
      totalTokens: item.totalTokens,
      share: item.share,
    }));
  }

  if (dimension === "apiKey") {
    const total = API_KEY_QUOTA_RECORDS.reduce((acc, item) => acc + item.usedTokens, 0);
    return API_KEY_QUOTA_RECORDS.map((item) => ({
      id: item.id,
      name: item.name,
      subtitle: item.status === "enabled" ? "启用中" : "已禁用",
      inputTokens: item.inputTokens,
      outputTokens: item.outputTokens,
      totalTokens: item.usedTokens,
      share: total > 0 ? item.usedTokens / total : 0,
      quota:
        item.limit && item.period && item.alertThreshold
          ? {
              used: Math.round(item.usedTokens * PERIOD_FACTOR[item.period]),
              limit: item.limit,
              alertThreshold: item.alertThreshold,
              period: item.period,
            }
          : undefined,
    }));
  }

  const defaultUserRule = rules.find((rule) => rule.scope === "user" && rule.isDefault);
  return USER_MONTH_USAGE.map((item) => {
    const override = rules.find(
      (rule) => rule.scope === "user" && !rule.isDefault && rule.targetId === item.id
    );
    const applied = override ?? defaultUserRule;
    const quota = applied
      ? {
          used: Math.round(item.totalTokens * PERIOD_FACTOR[applied.period]),
          limit: getEffectiveLimit(applied),
          alertThreshold: applied.alertThreshold,
          period: applied.period,
          isDefault: Boolean(applied.isDefault),
        }
      : undefined;

    return {
      id: item.id,
      name: item.name,
      inputTokens: item.inputTokens,
      outputTokens: item.outputTokens,
      totalTokens: item.totalTokens,
      share: item.share,
      quota,
    };
  });
}

const MY_AGENT_WEIGHTS: { id: string; weight: number }[] = [
  { id: "claw-ops-watch", weight: 36 },
  { id: "claw-research-pm", weight: 25 },
  { id: "claw-office-assist", weight: 19 },
  { id: "cli-deploy", weight: 12 },
  { id: "api-ticket", weight: 8 },
];

export function getMyUsageData(
  rules: QuotaRule[],
  agents: AgentRecord[],
  userName: string = CURRENT_USER
): MyUsageData {
  const userRow =
    USER_MONTH_USAGE.find((row) => row.name === userName) ??
    USER_MONTH_USAGE.find((row) => row.name === CURRENT_USER) ??
    USER_MONTH_USAGE[0];
  const userShare = userRow.share;

  const override = rules.find(
    (rule) => rule.scope === "user" && !rule.isDefault && rule.targetId === userRow.id
  );
  const defaultRule = rules.find((rule) => rule.scope === "user" && rule.isDefault);
  const applied = override ?? defaultRule;
  const period: QuotaPeriod = applied?.period ?? "month";
  const factor = PERIOD_FACTOR[period];
  const monthInputTokens = Math.round(userRow.inputTokens * factor);
  const monthOutputTokens = Math.round(userRow.outputTokens * factor);
  const monthUsedTokens = monthInputTokens + monthOutputTokens;
  const effectiveLimit = applied ? getEffectiveLimit(applied) : 50_000_000;
  const remainingTokens = Math.max(0, effectiveLimit - monthUsedTokens);
  const usedRatio = effectiveLimit > 0 ? monthUsedTokens / effectiveLimit : 0;

  const resetInfo: Record<QuotaPeriod, { label: string; note: string }> = {
    month: { label: "2027-01-01", note: "每月 1 日 00:00 自动重置" },
    week: { label: "2026-12-28", note: "每周一 00:00 自动重置" },
    day: { label: "2026-12-24", note: "每日 00:00 自动重置" },
  };

  const daily14Points: UsagePoint[] = DAILY_USAGE_30D.slice(-14).map((point, index) => {
    const variance = 0.86 + ((index * 7 + 3) % 11) * 0.028;
    const scale = userShare * variance;
    return {
      label: point.label,
      sessions: Math.max(1, Math.round(point.sessions * scale)),
      failed: Math.round(point.failed * scale),
      inputTokens: Math.round(point.inputTokens * scale),
      outputTokens: Math.round(point.outputTokens * scale),
    };
  });

  const agentById = new Map(agents.map((agent) => [agent.id, agent]));
  const agentRows = distributeByWeight(
    MY_AGENT_WEIGHTS.map((item) => ({
      agent: agentById.get(item.id) ?? agentRecords.find((record) => record.id === item.id)!,
      weight: item.weight,
    })),
    userRow.inputTokens,
    userRow.outputTokens
  ).map(({ agent, inputTokens, outputTokens, totalTokens, share }) => ({
    agent,
    inputTokens,
    outputTokens,
    totalTokens,
    share,
  }));

  return {
    userName: userRow.name,
    period,
    monthUsedTokens,
    monthInputTokens,
    monthOutputTokens,
    effectiveLimit,
    remainingTokens,
    usedRatio,
    alertThreshold: applied?.alertThreshold ?? 80,
    resetTimeLabel: resetInfo[period].label,
    resetNote: resetInfo[period].note,
    tempBoosts: applied?.tempBoosts ?? [],
    daily14Points,
    agentRows,
  };
}
