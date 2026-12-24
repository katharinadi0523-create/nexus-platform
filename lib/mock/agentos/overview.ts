import { agentRecords, findAgent, type AgentRecord } from "@/lib/mock/agentos/agents";

export type OverviewRange = "24h" | "7d" | "30d";

export const OVERVIEW_RANGES: { value: OverviewRange; label: string }[] = [
  { value: "24h", label: "近 24 小时" },
  { value: "7d", label: "近 7 天" },
  { value: "30d", label: "近 30 天" },
];

export interface UsagePoint {
  label: string;
  sessions: number;
  failed: number;
  inputTokens: number;
  outputTokens: number;
}

const NOW = Date.UTC(2026, 11, 23, 10);
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const MONTHLY_TOKEN_QUOTA = 420_000_000;

/** 固定种子，服务端和浏览器算出来一致。 */
function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

const pad = (value: number) => String(value).padStart(2, "0");

function createPoint(label: string, weight: number, random: () => number): UsagePoint {
  const sessions = Math.round(weight * (0.88 + random() * 0.24));
  return {
    label,
    sessions,
    failed: Math.round(sessions * (0.018 + random() * 0.022)),
    inputTokens: Math.round(sessions * (15_800 + random() * 2_600)),
    outputTokens: Math.round(sessions * (3_000 + random() * 800)),
  };
}

/** 最近 60 天，后 30 天用于展示，前 30 天用于环比。 */
const dailyPoints: UsagePoint[] = (() => {
  const random = createRandom(20261223);
  return Array.from({ length: 60 }, (_, index) => {
    const date = new Date(NOW - (59 - index) * DAY);
    const weekend = date.getUTCDay() === 0 || date.getUTCDay() === 6;
    const growth = 0.78 + (index / 59) * 0.26;
    return createPoint(
      `${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`,
      (weekend ? 290 : 960) * growth,
      random
    );
  });
})();

const HOUR_WEIGHT = [6, 4, 3, 3, 3, 4, 8, 20, 62, 96, 104, 88, 44, 70, 98, 102, 94, 72, 40, 30, 26, 20, 14, 9];

const hourlyPoints: UsagePoint[] = (() => {
  const random = createRandom(1223);
  return Array.from({ length: 48 }, (_, index) => {
    const hour = new Date(NOW - (47 - index) * HOUR).getUTCHours();
    return createPoint(`${pad(hour)}:00`, HOUR_WEIGHT[hour], random);
  });
})();

const SOURCE: Record<OverviewRange, { points: UsagePoint[]; size: number }> = {
  "24h": { points: hourlyPoints, size: 24 },
  "7d": { points: dailyPoints, size: 7 },
  "30d": { points: dailyPoints, size: 30 },
};

function sum(points: UsagePoint[]) {
  return points.reduce(
    (total, point) => ({
      sessions: total.sessions + point.sessions,
      failed: total.failed + point.failed,
      tokens: total.tokens + point.inputTokens + point.outputTokens,
    }),
    { sessions: 0, failed: 0, tokens: 0 }
  );
}

/** 各 Agent 占会话数的比例、单次会话的 Token 倍数、失败率。 */
const AGENT_PROFILE: { id: string; share: number; tokenRate: number; failRate: number }[] = [
  { id: "claw-office-assist", share: 0.27, tokenRate: 0.62, failRate: 0.011 },
  { id: "claw-ops-watch", share: 0.18, tokenRate: 0.95, failRate: 0.016 },
  { id: "claw-research-pm", share: 0.13, tokenRate: 1.72, failRate: 0.021 },
  { id: "claw-risk-review", share: 0.07, tokenRate: 1.18, failRate: 0.184 },
  { id: "hosted-tender", share: 0.06, tokenRate: 2.4, failRate: 0.024 },
  { id: "claw-scientific-research", share: 0.06, tokenRate: 1.55, failRate: 0.019 },
  { id: "hosted-test", share: 0.05, tokenRate: 1.3, failRate: 0.031 },
  { id: "api-ticket", share: 0.09, tokenRate: 0.21, failRate: 0.008 },
  { id: "a2a-supplier", share: 0.04, tokenRate: 0.35, failRate: 0.027 },
  { id: "cli-deploy", share: 0.03, tokenRate: 1.6, failRate: 0.022 },
  { id: "cli-code", share: 0.02, tokenRate: 1.9, failRate: 0.035 },
];

export interface AgentUsageRow {
  agent: AgentRecord;
  sessions: number;
  tokens: number;
  failRate: number;
}

export interface OverviewUsage {
  points: UsagePoint[];
  current: { sessions: number; successRate: number; tokens: number };
  previous: { sessions: number; successRate: number; tokens: number };
  agents: AgentUsageRow[];
}

export function getOverviewUsage(range: OverviewRange): OverviewUsage {
  const { points, size } = SOURCE[range];
  const shown = points.slice(-size);
  const current = sum(shown);
  const previous = sum(points.slice(-size * 2, -size));
  const withRate = (value: ReturnType<typeof sum>) => ({
    sessions: value.sessions,
    successRate: 1 - value.failed / value.sessions,
    tokens: value.tokens,
  });
  const averageTokens = current.tokens / current.sessions;

  return {
    points: shown,
    current: withRate(current),
    previous: withRate(previous),
    agents: AGENT_PROFILE.map((profile) => {
      const sessions = Math.round(current.sessions * profile.share);
      return {
        agent: findAgent(profile.id)!,
        sessions,
        tokens: Math.round(sessions * averageTokens * profile.tokenRate),
        failRate: profile.failRate,
      };
    }),
  };
}

export const agentHealthSummary = {
  total: agentRecords.length,
  running: agentRecords.filter((agent) => agent.health === "running").length,
  abnormal: agentRecords.filter((agent) => agent.health === "abnormal").length,
  offline: agentRecords.filter((agent) => agent.health === "offline").length,
};

export const recentAgents = [...agentRecords]
  .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  .slice(0, 6);

const monthlyQuota = (() => {
  const monthPoints = dailyPoints.filter((point) => point.label.startsWith("12-"));
  const used = sum(monthPoints).tokens;
  const perDay = sum(dailyPoints.slice(-7)).tokens / 7;
  const runOut = new Date(NOW + ((MONTHLY_TOKEN_QUOTA - used) / perDay) * DAY);
  return {
    percent: Math.round((used / MONTHLY_TOKEN_QUOTA) * 100),
    runOut: `${runOut.getUTCMonth() + 1} 月 ${runOut.getUTCDate()} 日`,
  };
})();

export type TodoLevel = "danger" | "warning" | "info";

export interface OverviewTodo {
  id: string;
  level: TodoLevel;
  category: string;
  text: string;
  time: string;
  action: string;
  href: string;
}

const pendingCount = agentRecords.filter((agent) => agent.publish === "pending").length;

export const overviewTodos: OverviewTodo[] = [
  { id: "abnormal", level: "danger", category: "智能体异常", text: "风控审核 Claw 最近 1 小时失败率 18.4%", time: "12-23 09:48", action: "查看链路", href: "/trace?agent=%E9%A3%8E%E6%8E%A7%E5%AE%A1%E6%A0%B8%20Claw&status=failed" },
  { id: "offline", level: "warning", category: "连接断开", text: "代码助手（DSH · MacBook Pro）离线超过 2 小时", time: "12-23 07:55", action: "查看智能体", href: "/agents/cli-code" },
  { id: "quota", level: "warning", category: "配额", text: `本空间本月 Token 已用 ${monthlyQuota.percent}%，预计 ${monthlyQuota.runOut}用完`, time: "12-23 09:00", action: "查看用量", href: "/cost-analysis?metric=tokens" },
  { id: "blocked", level: "info", category: "安全拦截", text: "今天拦截了 7 次工具调用，涉及 2 个智能体", time: "12-23 09:31", action: "查看防护", href: "/security?tab=logs" },
  { id: "approval", level: "info", category: "待审批", text: `${pendingCount} 个智能体提交了上架，等待审批`, time: "12-23 09:12", action: "去审批", href: "/approvals" },
];
