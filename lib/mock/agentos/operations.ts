import { AGENT_KINDS } from "@/lib/agentos/agent-kinds";
import type { AgentRecord } from "@/lib/mock/agentos/agents";
import { getOverviewUsage, type UsagePoint } from "@/lib/mock/agentos/overview";
import { API_KEY_QUOTA_RECORDS, SPACE_USERS } from "@/lib/mock/agentos/usage";

/**
 * 运营分析三个页面共用的示例数据。
 * 每天的会话数、失败数和 Token 总量取自首页，再拆到智能体、来源、使用人和模型，所以各页合计一致。
 */

export type OperationsRange = "7d" | "30d";

export const OPERATIONS_RANGES: { value: OperationsRange; label: string; days: number }[] = [
  { value: "7d", label: "近 7 天", days: 7 },
  { value: "30d", label: "近 30 天", days: 30 },
];

export const TOTAL_DAYS = 60;
const DAY_MS = 86_400_000;
const LAST_DAY = Date.UTC(2026, 11, 23);
const pad = (value: number) => String(value).padStart(2, "0");

/** 第 0 天是 60 天前，最后一天是 12-23。 */
export const DAY_LABELS = Array.from({ length: TOTAL_DAYS }, (_, index) => {
  const date = new Date(LAST_DAY - (TOTAL_DAYS - 1 - index) * DAY_MS);
  return `${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
});

const isWeekend = (day: number) => {
  const weekday = new Date(LAST_DAY - (TOTAL_DAYS - 1 - day) * DAY_MS).getUTCDay();
  return weekday === 0 || weekday === 6;
};

export interface DayWindow {
  /** 包含 */
  start: number;
  /** 不包含 */
  end: number;
}

export function rangeWindows(range: OperationsRange): { current: DayWindow; previous: DayWindow } {
  const days = range === "7d" ? 7 : 30;
  return {
    current: { start: TOTAL_DAYS - days, end: TOTAL_DAYS },
    previous: { start: TOTAL_DAYS - days * 2, end: TOTAL_DAYS - days },
  };
}

// ---- 维度 ----

/** 示例单价，元 / 百万 Token */
export const MODEL_PRICES: { id: string; input: number; output: number }[] = [
  { id: "qwen-plus", input: 0.8, output: 2 },
  { id: "deepseek-chat", input: 2, output: 8 },
  { id: "qwen-max", input: 2.4, output: 9.6 },
  { id: "moonshot-v1-128k", input: 10, output: 30 },
  { id: "abab6.5s-chat", input: 1, output: 1 },
];
/** 示例单价，元 / 沙箱小时 */
export const SANDBOX_PRICE_PER_HOUR = 0.36;
/** 示例单价，元 / GB / 天 */
export const STORAGE_PRICE_PER_GB_DAY = 0.012;

/** 在平台里直接使用，不经过 API Key */
export const PLATFORM_SOURCE = "platform";

export const SOURCE_OPTIONS = [
  { id: PLATFORM_SOURCE, name: "平台内使用" },
  ...API_KEY_QUOTA_RECORDS.map((key) => ({ id: key.id, name: key.name })),
];

export function sourceName(id: string) {
  return SOURCE_OPTIONS.find((item) => item.id === id)?.name ?? id;
}

export type HostingMode = "hosted" | "connected";

export const HOSTING_LABEL: Record<HostingMode, string> = {
  hosted: "平台运行",
  connected: "外部接入",
};

export function hostingMode(agent: Pick<AgentRecord, "kind">): HostingMode {
  return AGENT_KINDS[agent.kind].entry === "connect" ? "connected" : "hosted";
}

// ---- 智能体画像 ----

interface Quality {
  failed: number;
  /** 一次解决，占跑完的会话 */
  resolved: number;
  handoff: number;
  good: number;
  seconds: number;
}

interface AgentProfile extends Quality {
  id: string;
  share: number;
  tokenRate: number;
  users: string[];
  /** 经 API Key 调用的占比 */
  keys?: Record<string, number>;
  models: Record<string, number>;
  sandboxMinutes?: number;
  storageGb?: number;
  /** 从某天起的变化，progress 是 0 到 1 的进度 */
  shift?: { from: number; over: number; to: Partial<Quality>; sessions?: number; tokens?: number };
}

const [DI, LEI, ZHOU, ZHAO, ROWAN, CHEN, LIU, SUN] = SPACE_USERS;

const PROFILES: AgentProfile[] = [
  { id: "claw-office-assist", share: 0.27, tokenRate: 0.62, users: [...SPACE_USERS], models: { "abab6.5s-chat": 0.55, "qwen-plus": 0.45 }, sandboxMinutes: 2.4, storageGb: 46, failed: 0.011, resolved: 0.88, handoff: 0.05, good: 0.93, seconds: 34 },
  { id: "claw-ops-watch", share: 0.18, tokenRate: 0.95, users: [DI, LIU, ZHOU], keys: { "apikey-4": 0.42 }, models: { "qwen-plus": 0.7, "deepseek-chat": 0.3 }, sandboxMinutes: 5.2, storageGb: 38, failed: 0.016, resolved: 0.86, handoff: 0.09, good: 0.9, seconds: 78 },
  { id: "claw-research-pm", share: 0.13, tokenRate: 1.6, users: [ZHOU, ROWAN, CHEN, SUN], models: { "deepseek-chat": 0.62, "qwen-max": 0.38 }, sandboxMinutes: 7.5, storageGb: 64, failed: 0.021, resolved: 0.83, handoff: 0.11, good: 0.88, seconds: 142, shift: { from: 53, over: 1, to: {}, tokens: 1.42 } },
  { id: "claw-risk-review", share: 0.07, tokenRate: 1.18, users: [ZHAO, LIU], keys: { "apikey-4": 0.35 }, models: { "qwen-max": 0.8, "deepseek-chat": 0.2 }, sandboxMinutes: 4.1, storageGb: 22, failed: 0.034, resolved: 0.84, handoff: 0.12, good: 0.89, seconds: 96, shift: { from: 53, over: 1, to: { failed: 0.184, resolved: 0.69, handoff: 0.27, good: 0.74, seconds: 151 } } },
  { id: "hosted-tender", share: 0.06, tokenRate: 2.4, users: [ZHAO, SUN, CHEN], models: { "moonshot-v1-128k": 0.45, "qwen-max": 0.55 }, sandboxMinutes: 11, storageGb: 58, failed: 0.024, resolved: 0.85, handoff: 0.1, good: 0.9, seconds: 236, shift: { from: 49, over: 6, to: { resolved: 0.765, handoff: 0.17, good: 0.85 } } },
  { id: "claw-scientific-research", share: 0.06, tokenRate: 1.55, users: [LEI, CHEN], models: { "deepseek-chat": 0.75, "moonshot-v1-128k": 0.25 }, sandboxMinutes: 9.2, storageGb: 71, failed: 0.019, resolved: 0.82, handoff: 0.1, good: 0.91, seconds: 188 },
  { id: "hosted-test", share: 0.05, tokenRate: 1.3, users: [ZHOU, ROWAN], keys: { "apikey-1": 0.55, "apikey-2": 0.15 }, models: { "deepseek-chat": 1 }, sandboxMinutes: 13, storageGb: 27, failed: 0.031, resolved: 0.87, handoff: 0.08, good: 0.87, seconds: 264 },
  { id: "api-ticket", share: 0.09, tokenRate: 0.21, users: [DI], keys: { "apikey-4": 0.94 }, models: { "qwen-plus": 1 }, failed: 0.008, resolved: 0.94, handoff: 0.03, good: 0.95, seconds: 6 },
  { id: "a2a-supplier", share: 0.04, tokenRate: 0.35, users: [ROWAN, SUN], keys: { "apikey-5": 0.4 }, models: { "qwen-plus": 1 }, failed: 0.027, resolved: 0.81, handoff: 0.13, good: 0.86, seconds: 52 },
  { id: "cli-deploy", share: 0.03, tokenRate: 1.6, users: [DI, LIU], keys: { "apikey-1": 0.3 }, models: { "deepseek-chat": 1 }, failed: 0.022, resolved: 0.9, handoff: 0.07, good: 0.92, seconds: 118 },
  { id: "cli-code", share: 0.02, tokenRate: 1.9, users: [ZHOU], models: { "deepseek-chat": 1 }, failed: 0.035, resolved: 0.84, handoff: 0.09, good: 0.9, seconds: 164, shift: { from: 56, over: 1, to: {}, sessions: 0.12 } },
];

// ---- 事件计数 ----

/** 每个效果指标都由两个计数相除得到。 */
export interface EffectCounts {
  sessions: number;
  completed: number;
  failed: number;
  resolved: number;
  handoff: number;
  rated: number;
  good: number;
  seconds: number;
}

export type EffectCountKey = keyof EffectCounts;

export const EMPTY_COUNTS: EffectCounts = { sessions: 0, completed: 0, failed: 0, resolved: 0, handoff: 0, rated: 0, good: 0, seconds: 0 };

export function addCounts(a: EffectCounts, b: EffectCounts): EffectCounts {
  return {
    sessions: a.sessions + b.sessions,
    completed: a.completed + b.completed,
    failed: a.failed + b.failed,
    resolved: a.resolved + b.resolved,
    handoff: a.handoff + b.handoff,
    rated: a.rated + b.rated,
    good: a.good + b.good,
    seconds: a.seconds + b.seconds,
  };
}

export type CostType = "model" | "sandbox" | "storage";

export const COST_TYPES: { value: CostType; label: string; color: string }[] = [
  { value: "model", label: "模型", color: "#184ff2" },
  { value: "sandbox", label: "沙箱", color: "#13a8a8" },
  { value: "storage", label: "存储", color: "#ff7d00" },
];

/** 一条用量。沙箱没有模型，存储没有模型、来源和使用人。 */
export interface UsageRecord {
  day: number;
  agentId: string;
  type: CostType;
  source?: string;
  user?: string;
  model?: string;
  sessions: number;
  inputTokens: number;
  outputTokens: number;
  cost: number;
}

/** 固定种子，服务端和浏览器算出来一致。 */
function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

/** 首页只给近 30 天的明细；再往前按同样的星期分布和上一周期的总量推算。 */
const dailyTotals: UsagePoint[] = (() => {
  const { points, current, previous } = getOverviewUsage("30d");
  const sessionScale = previous.sessions / current.sessions;
  const tokenScale = previous.tokens / current.tokens;
  const earlier = points.map((_, index) => {
    const base = points[index >= 2 ? index - 2 : index + 5];
    return {
      label: DAY_LABELS[index],
      sessions: base.sessions * sessionScale,
      failed: base.failed * sessionScale,
      inputTokens: base.inputTokens * tokenScale,
      outputTokens: base.outputTokens * tokenScale,
    };
  });
  return [...earlier, ...points];
})();

const priceOf = new Map(MODEL_PRICES.map((item) => [item.id, item]));

const { usageRecords, effectByAgent } = (() => {
  const random = createRandom(1224);
  const records: UsageRecord[] = [];
  const effects: Record<string, EffectCounts[]> = Object.fromEntries(PROFILES.map((profile) => [profile.id, []]));

  dailyTotals.forEach((total, day) => {
    const absent = new Set<string>(SPACE_USERS.filter(() => random() < (isWeekend(day) ? 0.45 : 0.1)));

    const today = PROFILES.map((profile) => {
      const progress = profile.shift ? Math.min(1, Math.max(0, (day - profile.shift.from + 1) / profile.shift.over)) : 0;
      const shifted = (key: keyof Quality) => profile[key] + ((profile.shift?.to[key] ?? profile[key]) - profile[key]) * progress;
      const weight = profile.share * (0.9 + random() * 0.2) * (1 + ((profile.shift?.sessions ?? 1) - 1) * progress);
      return { profile, shifted, weight, tokenRate: profile.tokenRate * (1 + ((profile.shift?.tokens ?? 1) - 1) * progress) };
    });

    const weightSum = today.reduce((sum, item) => sum + item.weight, 0);
    const failSum = today.reduce((sum, item) => sum + item.weight * item.shifted("failed"), 0);
    const tokenSum = today.reduce((sum, item) => sum + item.weight * item.tokenRate, 0);

    today.forEach(({ profile, shifted, weight, tokenRate }) => {
      const sessions = (total.sessions * weight) / weightSum;
      const failed = Math.min(sessions, (total.failed * weight * shifted("failed")) / failSum);
      const completed = sessions - failed;
      const rated = sessions * 0.32;
      effects[profile.id].push({
        sessions,
        completed,
        failed,
        resolved: completed * Math.min(0.99, shifted("resolved") + (random() - 0.5) * 0.03),
        handoff: sessions * Math.max(0.01, shifted("handoff") + (random() - 0.5) * 0.02),
        rated,
        good: rated * Math.min(0.99, shifted("good") + (random() - 0.5) * 0.03),
        seconds: sessions * shifted("seconds") * (0.95 + random() * 0.1),
      });

      const keyShare = Object.values(profile.keys ?? {}).reduce((sum, value) => sum + value, 0);
      const present = profile.users.filter((user) => !absent.has(user));
      const users = present.length > 0 ? present : profile.users.slice(0, 1);
      const callers: { source: string; user?: string; share: number }[] = [
        ...users.map((user) => ({ source: PLATFORM_SOURCE, user, share: (1 - keyShare) / users.length })),
        ...Object.entries(profile.keys ?? {}).map(([source, share]) => ({ source, share })),
      ];
      const tokenPart = (weight * tokenRate) / tokenSum;

      callers.forEach(({ source, user, share }) => {
        Object.entries(profile.models).forEach(([model, modelShare]) => {
          const inputTokens = total.inputTokens * tokenPart * share * modelShare;
          const outputTokens = total.outputTokens * tokenPart * share * modelShare;
          const price = priceOf.get(model)!;
          records.push({
            day,
            agentId: profile.id,
            type: "model",
            source,
            user,
            model,
            sessions: sessions * share * modelShare,
            inputTokens,
            outputTokens,
            cost: (inputTokens * price.input + outputTokens * price.output) / 1_000_000,
          });
        });
        if (profile.sandboxMinutes) {
          const hours = (sessions * share * profile.sandboxMinutes) / 60;
          records.push({ day, agentId: profile.id, type: "sandbox", source, user, sessions: 0, inputTokens: 0, outputTokens: 0, cost: hours * SANDBOX_PRICE_PER_HOUR });
        }
      });
      if (profile.storageGb) {
        const cost = profile.storageGb * (0.8 + (day / TOTAL_DAYS) * 0.2) * STORAGE_PRICE_PER_GB_DAY;
        records.push({ day, agentId: profile.id, type: "storage", sessions: 0, inputTokens: 0, outputTokens: 0, cost });
      }
    });
  });

  return { usageRecords: records, effectByAgent: effects };
})();

// ---- 查询 ----

export interface UsageFilter {
  agentIds?: string[];
  sources?: string[];
  models?: string[];
  users?: string[];
}

const matches = (selected: string[] | undefined, value: string | undefined) =>
  !selected?.length || (value !== undefined && selected.includes(value));

/** 筛了某个维度，就只算能归到这个维度的费用。 */
export function queryUsage(window: DayWindow, filter: UsageFilter = {}): UsageRecord[] {
  return usageRecords.filter(
    (record) =>
      record.day >= window.start &&
      record.day < window.end &&
      matches(filter.agentIds, record.agentId) &&
      matches(filter.sources, record.source) &&
      matches(filter.models, record.model) &&
      matches(filter.users, record.user)
  );
}

export interface UsageTotals {
  sessions: number;
  inputTokens: number;
  outputTokens: number;
  tokens: number;
  cost: number;
  costByType: Record<CostType, number>;
}

export function sumUsage(records: UsageRecord[]): UsageTotals {
  const totals: UsageTotals = { sessions: 0, inputTokens: 0, outputTokens: 0, tokens: 0, cost: 0, costByType: { model: 0, sandbox: 0, storage: 0 } };
  for (const record of records) {
    totals.sessions += record.sessions;
    totals.inputTokens += record.inputTokens;
    totals.outputTokens += record.outputTokens;
    totals.cost += record.cost;
    totals.costByType[record.type] += record.cost;
  }
  totals.tokens = totals.inputTokens + totals.outputTokens;
  return totals;
}

export function groupUsage(records: UsageRecord[], keyOf: (record: UsageRecord) => string | undefined) {
  const groups = new Map<string | undefined, UsageRecord[]>();
  for (const record of records) {
    const key = keyOf(record);
    const group = groups.get(key);
    if (group) group.push(record);
    else groups.set(key, [record]);
  }
  return groups;
}

/** 按天分开，没有记录的那天是空数组。 */
export function splitByDay(window: DayWindow, records: UsageRecord[]): UsageRecord[][] {
  const days: UsageRecord[][] = Array.from({ length: window.end - window.start }, () => []);
  for (const record of records) days[record.day - window.start]?.push(record);
  return days;
}

export function countActiveUsers(records: UsageRecord[]) {
  return new Set(records.filter((record) => record.user && record.sessions > 0).map((record) => record.user)).size;
}

/** 一个或多个智能体的每日事件计数。 */
export function effectDays(agentIds: string[], window: DayWindow): EffectCounts[] {
  const rows = agentIds.map((id) => effectByAgent[id]).filter(Boolean);
  return Array.from({ length: window.end - window.start }, (_, index) =>
    rows.reduce((sum, days) => addCounts(sum, days[window.start + index]), EMPTY_COUNTS)
  );
}

export function sumEffect(agentIds: string[], window: DayWindow): EffectCounts {
  return effectDays(agentIds, window).reduce(addCounts, EMPTY_COUNTS);
}

export function hasUsage(agentId: string) {
  return agentId in effectByAgent;
}

// ---- 变更和失败原因，供异常分析引用 ----

export interface AgentChangeEvent {
  agentId: string;
  day: number;
  time: string;
  text: string;
  by: string;
}

export const AGENT_CHANGE_EVENTS: AgentChangeEvent[] = [
  { agentId: "claw-risk-review", day: 53, time: "12-17 08:40", text: "审核规则知识库重新导入，规则从 126 条增加到 214 条", by: "刘浩然" },
  { agentId: "claw-research-pm", day: 53, time: "12-17 10:15", text: "上下文保留轮数从 10 轮改为 30 轮", by: "周天野" },
  { agentId: "hosted-tender", day: 49, time: "12-13 14:20", text: "启用新版招标文件模板，标书知识库还是 11-20 的版本", by: "赵士杰" },
  { agentId: "cli-code", day: 56, time: "12-20 16:30", text: "MacBook Pro 上的连接开始间断离线", by: "系统" },
];

export const FAILURE_REASONS: Record<string, { reason: string; share: number }[]> = {
  "claw-risk-review": [
    { reason: "规则检索超时", share: 0.61 },
    { reason: "上下文超出长度", share: 0.22 },
    { reason: "工具返回格式错误", share: 0.17 },
  ],
};

export const DEFAULT_FAILURE_REASONS = [
  { reason: "工具调用超时", share: 0.46 },
  { reason: "模型服务限流", share: 0.31 },
  { reason: "输入文件无法解析", share: 0.23 },
];

// ---- 费用最高的任务 ----

export interface CostlyTask {
  id: string;
  agentId: string;
  title: string;
  source: string;
  user?: string;
  model: string;
  day: number;
  time: string;
  tokens: number;
  cost: number;
}

const TASK_SPECS: [agentId: string, title: string, model: string, day: number, clock: string, millions: number, source?: string][] = [
  ["hosted-tender", "审查智慧园区项目投标文件（3 卷，412 页）", "moonshot-v1-128k", 58, "15:26", 1.84],
  ["hosted-tender", "比对数据中心扩容标书和招标要求", "moonshot-v1-128k", 55, "10:08", 1.52],
  ["claw-scientific-research", "整理固态电池近三年综述并生成对比表", "moonshot-v1-128k", 57, "16:42", 1.31],
  ["claw-research-pm", "把 12 月需求池拆成迭代计划", "qwen-max", 57, "11:19", 1.46],
  ["claw-research-pm", "汇总四个项目的周报并标出延期风险", "qwen-max", 54, "17:35", 1.12],
  ["claw-risk-review", "复核 12 月第二批供应商准入材料", "qwen-max", 58, "09:52", 0.94, "apikey-4"],
  ["hosted-test", "全量回归：支付与结算模块", "deepseek-chat", 56, "22:04", 1.28, "apikey-1"],
  ["claw-ops-watch", "排查订单库慢查询并给出索引建议", "deepseek-chat", 53, "02:17", 0.88, "apikey-4"],
  ["cli-deploy", "灰度发布 7 个服务并核对配置", "deepseek-chat", 51, "20:31", 0.76],
  ["claw-scientific-research", "复现论文实验并整理参数差异", "deepseek-chat", 48, "14:10", 1.05],
  ["hosted-tender", "审查政务云运维服务标书", "qwen-max", 44, "09:47", 1.37],
  ["hosted-test", "全量回归：账号与权限模块", "deepseek-chat", 40, "23:12", 1.19, "apikey-1"],
];

export const costlyTasks: CostlyTask[] = TASK_SPECS.map(([agentId, title, model, day, clock, millions, source], index) => {
  const price = priceOf.get(model)!;
  return {
    id: `task-${index + 1}`,
    agentId,
    title,
    model,
    day,
    source: source ?? PLATFORM_SOURCE,
    user: source ? undefined : PROFILES.find((profile) => profile.id === agentId)?.users[0],
    time: `${DAY_LABELS[day]} ${clock}`,
    tokens: millions * 1_000_000,
    cost: millions * (price.input * 0.85 + price.output * 0.15),
  };
}).sort((a, b) => b.cost - a.cost);

export const SPACE_MEMBER_COUNT = SPACE_USERS.length;
