import {
  formatMetric,
  formatMetricChange,
  metricValue,
  type EffectMetric,
} from "@/lib/agentos/effect-metrics";
import { formatCompact } from "@/lib/agentos/format";
import {
  AGENT_CHANGE_EVENTS,
  DAY_LABELS,
  DEFAULT_FAILURE_REASONS,
  effectDays,
  FAILURE_REASONS,
  hasUsage,
  queryUsage,
  splitByDay,
  sumEffect,
  sumUsage,
  TOTAL_DAYS,
  type AgentChangeEvent,
  type DayWindow,
} from "@/lib/mock/agentos/operations";

/** 异常判断：近 7 天和再往前 21 天比，不和别的智能体比。 */
export const RECENT_WINDOW: DayWindow = { start: TOTAL_DAYS - 7, end: TOTAL_DAYS };
export const BASELINE_WINDOW: DayWindow = { start: TOTAL_DAYS - 28, end: TOTAL_DAYS - 7 };
const FULL_WINDOW: DayWindow = { start: BASELINE_WINDOW.start, end: RECENT_WINDOW.end };
const BASELINE_DAYS = BASELINE_WINDOW.end - BASELINE_WINDOW.start;
const RECENT_DAYS = RECENT_WINDOW.end - RECENT_WINDOW.start;

export type EffectLevel = "normal" | "attention" | "abnormal" | "nodata";

export const EFFECT_LEVEL_LABEL: Record<EffectLevel, string> = {
  normal: "正常",
  attention: "需关注",
  abnormal: "异常",
  nodata: "数据不足",
};

export const EFFECT_LEVEL_ORDER: Record<EffectLevel, number> = { abnormal: 0, attention: 1, normal: 2, nodata: 3 };

/** 变差多少算需关注、多少算异常。比率按百分点，其余按相对变化。 */
export const EFFECT_THRESHOLDS = {
  percent: { attention: 0.05, abnormal: 0.1 },
  relative: { attention: 0.2, abnormal: 0.5 },
  usage: { attention: 0.3, abnormal: 0.8 },
} as const;

export interface EffectFinding {
  key: string;
  name: string;
  recentText: string;
  baselineText: string;
  changeText: string;
  /** 变差的幅度，负数是变好 */
  worse: number;
  level: Exclude<EffectLevel, "nodata">;
  /** 近 28 天每日数值，画图用 */
  series: number[];
  baseline: number;
  unit: "percent" | "seconds" | "tokens" | "count";
  /** 从哪天开始偏离，只有不正常时才有 */
  startedOn?: string;
}

export interface EffectAnalysis {
  level: EffectLevel;
  summary: string;
  findings: EffectFinding[];
  failureReasons: { reason: string; share: number }[];
  changes: AgentChangeEvent[];
  causes: string[];
  suggestions: string[];
}

export const ANALYSIS_DAY_LABELS = DAY_LABELS.slice(FULL_WINDOW.start, FULL_WINDOW.end);

function levelOf(worse: number, limits: { attention: number; abnormal: number }): EffectFinding["level"] {
  if (worse >= limits.abnormal) return "abnormal";
  return worse >= limits.attention ? "attention" : "normal";
}

/** 从最后一天往回找，连续偏离的第一天。允许中间有一天回落。 */
function findStart(series: number[], isOff: (value: number) => boolean): string | undefined {
  let start: number | undefined;
  let misses = 0;
  for (let index = series.length - 1; index >= 0; index -= 1) {
    if (isOff(series[index])) {
      start = index;
      misses = 0;
    } else {
      misses += 1;
      if (misses > 1) break;
    }
  }
  return start === undefined ? undefined : ANALYSIS_DAY_LABELS[start];
}

function relativeText(change: number) {
  if (Math.abs(change) < 0.0005) return "持平";
  return `${change > 0 ? "+" : "−"}${(Math.abs(change) * 100).toFixed(1)}%`;
}

function metricFinding(agentId: string, metric: EffectMetric): EffectFinding | undefined {
  const recent = metricValue(metric, sumEffect([agentId], RECENT_WINDOW));
  const baseline = metricValue(metric, sumEffect([agentId], BASELINE_WINDOW));
  if (recent === undefined || baseline === undefined) return undefined;

  const direction = metric.better === "higher" ? -1 : 1;
  const difference = metric.unit === "percent" ? recent - baseline : recent / baseline - 1;
  const worse = difference * direction;
  const limits = metric.unit === "percent" ? EFFECT_THRESHOLDS.percent : EFFECT_THRESHOLDS.relative;
  const level = levelOf(worse, limits);
  const series = effectDays([agentId], FULL_WINDOW).map((counts) => metricValue(metric, counts) ?? baseline);
  const isOff = (value: number) =>
    (metric.unit === "percent" ? value - baseline : value / baseline - 1) * direction > limits.attention / 2;

  return {
    key: metric.id,
    name: metric.name,
    recentText: formatMetric(metric, recent),
    baselineText: formatMetric(metric, baseline),
    changeText: formatMetricChange(metric, recent, baseline),
    worse,
    level,
    series,
    baseline,
    unit: metric.unit,
    startedOn: level === "normal" ? undefined : findStart(series, isOff),
  };
}

function usageFindings(agentId: string): EffectFinding[] {
  const records = queryUsage(FULL_WINDOW, { agentIds: [agentId] });
  const days = splitByDay(FULL_WINDOW, records).map(sumUsage);
  const recent = sumUsage(records.filter((record) => record.day >= RECENT_WINDOW.start));
  const baseline = sumUsage(records.filter((record) => record.day < RECENT_WINDOW.start));

  const sessionsNow = recent.sessions / RECENT_DAYS;
  const sessionsBefore = baseline.sessions / BASELINE_DAYS;
  const sessionsChange = sessionsNow / sessionsBefore - 1;
  const sessionsLevel = levelOf(-sessionsChange, EFFECT_THRESHOLDS.usage);
  const sessionSeries = days.map((day) => day.sessions);

  const tokensNow = recent.tokens / recent.sessions;
  const tokensBefore = baseline.tokens / baseline.sessions;
  const tokensChange = tokensNow / tokensBefore - 1;
  const tokensLevel = levelOf(tokensChange, EFFECT_THRESHOLDS.relative);
  const tokenSeries = days.map((day) => (day.sessions > 0 ? day.tokens / day.sessions : tokensBefore));

  return [
    {
      key: "sessions",
      name: "日均会话数",
      recentText: String(Math.round(sessionsNow)),
      baselineText: String(Math.round(sessionsBefore)),
      changeText: relativeText(sessionsChange),
      worse: -sessionsChange,
      level: sessionsLevel,
      series: sessionSeries,
      baseline: sessionsBefore,
      unit: "count",
      startedOn:
        sessionsLevel === "normal"
          ? undefined
          : findStart(sessionSeries, (value) => 1 - value / sessionsBefore > EFFECT_THRESHOLDS.usage.attention),
    },
    {
      key: "tokens",
      name: "单次会话 Token 数",
      recentText: formatCompact(Math.round(tokensNow)),
      baselineText: formatCompact(Math.round(tokensBefore)),
      changeText: relativeText(tokensChange),
      worse: tokensChange,
      level: tokensLevel,
      series: tokenSeries,
      baseline: tokensBefore,
      unit: "tokens",
      startedOn:
        tokensLevel === "normal"
          ? undefined
          : findStart(tokenSeries, (value) => value / tokensBefore - 1 > EFFECT_THRESHOLDS.relative.attention / 2),
    },
  ];
}

const SUGGESTIONS: Record<string, string> = {
  completion: "先看失败会话的 Trace，确认是哪一步报错；需要尽快恢复时，回退最近一次改动。",
  resolution: "抽查没有一次解决的会话，核对知识库内容是否过期或缺失。",
  handoff: "看人工介入集中在哪些步骤，把常见的改写补进提示词或知识库。",
  satisfaction: "把差评会话加入评测集，改动后重新评测再发布。",
  duration: "看 Trace 里耗时最长的步骤，检查外部工具和检索的响应时间。",
  tokens: "检查上下文保留轮数和检索返回条数，减少重复带入的内容。",
  sessions: "确认智能体的连接状态和可用范围，再问主要使用人是否改用了别的工具。",
};

export function analyzeAgent(agentId: string, metrics: EffectMetric[]): EffectAnalysis {
  if (!hasUsage(agentId)) {
    return {
      level: "nodata",
      summary: "近 28 天没有会话，无法判断效果。",
      findings: [],
      failureReasons: [],
      changes: [],
      causes: [],
      suggestions: ["确认是否已经发布并对使用人开放；长期不用可以下架。"],
    };
  }

  const findings = [
    ...metrics.map((metric) => metricFinding(agentId, metric)).filter((item): item is EffectFinding => Boolean(item)),
    ...usageFindings(agentId),
  ];
  const problems = findings
    .filter((item) => item.level !== "normal")
    .sort((a, b) => EFFECT_LEVEL_ORDER[a.level] - EFFECT_LEVEL_ORDER[b.level]);
  const level: EffectLevel = problems[0]?.level ?? "normal";
  const changes = AGENT_CHANGE_EVENTS.filter((event) => event.agentId === agentId && event.day >= FULL_WINDOW.start);
  const failureReasons = FAILURE_REASONS[agentId] ?? DEFAULT_FAILURE_REASONS;

  const summary =
    problems.length === 0
      ? "近 7 天各项指标和之前 21 天相比没有明显变差。"
      : `${problems
          .slice(0, 3)
          .map((item) => `${item.name}从 ${item.baselineText} 变为 ${item.recentText}`)
          .join("，")}${problems.length > 3 ? `，另有 ${problems.length - 3} 项变差` : ""}。`;

  const causes: string[] = [];
  if (problems.length > 0) {
    changes.forEach((event) => {
      const near = problems.filter((item) => {
        const day = item.startedOn ? DAY_LABELS.indexOf(item.startedOn) : -1;
        return day >= event.day - 1 && day <= event.day + 3;
      });
      if (near.length > 0) {
        causes.push(`${event.time} ${event.text}（${event.by}）。${near.map((item) => item.name).join("、")}在这之后开始变差。`);
      }
    });
    if (problems.some((item) => item.key === "completion")) {
      const [top] = failureReasons;
      causes.push(`失败会话里，${Math.round(top.share * 100)}% 是${top.reason}。`);
    }
    if (causes.length === 0) causes.push("没有找到时间上吻合的改动，需要看具体会话。");
  }

  return {
    level,
    summary,
    findings,
    failureReasons,
    changes,
    causes,
    suggestions:
      problems.length === 0
        ? ["暂时不用处理。"]
        : problems.slice(0, 3).map((item) => SUGGESTIONS[item.key] ?? `抽查影响“${item.name}”的会话，确认具体原因。`),
  };
}
