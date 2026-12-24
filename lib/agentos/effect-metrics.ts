"use client";

import { createBrowserStore } from "@/lib/agentos/browser-store";
import { formatPercent } from "@/lib/agentos/format";
import type { EffectCountKey, EffectCounts } from "@/lib/mock/agentos/operations";

/** 效果指标 = 分子 ÷ 分母。内置和自定义指标用同一套结构。 */
export interface EffectMetric {
  id: string;
  name: string;
  description: string;
  numerator: EffectCountKey;
  denominator: EffectCountKey;
  unit: "percent" | "seconds";
  /** higher：越高越好 */
  better: "higher" | "lower";
  /** 比率存 0 到 1，时长存秒 */
  target: number;
  /** 在效果分里的权重，0 表示只展示、不计分 */
  weight: number;
  builtIn?: boolean;
}

export const COUNT_LABEL: Record<EffectCountKey, string> = {
  sessions: "全部会话",
  completed: "跑完的会话",
  failed: "失败的会话",
  resolved: "一次解决的会话",
  handoff: "人工介入的会话",
  rated: "有评价的会话",
  good: "好评的会话",
  seconds: "运行总时长",
};

/** 自定义指标只算比率，不开放时长。 */
export const COUNT_OPTIONS = (Object.keys(COUNT_LABEL) as EffectCountKey[]).filter((key) => key !== "seconds");

export const BUILT_IN_METRICS: EffectMetric[] = [
  { id: "completion", name: "完成率", description: "会话正常跑完、没有报错或中断", numerator: "completed", denominator: "sessions", unit: "percent", better: "higher", target: 0.95, weight: 30, builtIn: true },
  { id: "resolution", name: "一次解决率", description: "跑完后 24 小时内没有就同一问题再问，也没有转人工", numerator: "resolved", denominator: "completed", unit: "percent", better: "higher", target: 0.85, weight: 30, builtIn: true },
  { id: "handoff", name: "人工介入率", description: "运行中有人接管、改写结果或中止", numerator: "handoff", denominator: "sessions", unit: "percent", better: "lower", target: 0.1, weight: 15, builtIn: true },
  { id: "satisfaction", name: "满意度", description: "用户给出的评价里，好评所占的比例", numerator: "good", denominator: "rated", unit: "percent", better: "higher", target: 0.88, weight: 25, builtIn: true },
  { id: "duration", name: "平均耗时", description: "每个会话从开始到结束的时长，任务差别大，默认不计分", numerator: "seconds", denominator: "sessions", unit: "seconds", better: "lower", target: 120, weight: 0, builtIn: true },
];

const store = createBrowserStore<EffectMetric[]>("agentos.effect-metrics.v1", BUILT_IN_METRICS);

export const useEffectMetrics = store.use;

export function saveEffectMetric(metric: EffectMetric) {
  store.set((current) =>
    current.some((item) => item.id === metric.id)
      ? current.map((item) => (item.id === metric.id ? metric : item))
      : [...current, metric]
  );
}

export function removeEffectMetric(id: string) {
  store.set((current) => current.filter((item) => item.id !== id));
}

/** 分母为 0 时没有值，界面显示“—”。 */
export function metricValue(metric: EffectMetric, counts: EffectCounts): number | undefined {
  const denominator = counts[metric.denominator];
  return denominator > 0 ? counts[metric.numerator] / denominator : undefined;
}

export function formatMetric(metric: Pick<EffectMetric, "unit">, value: number | undefined): string {
  if (value === undefined) return "—";
  return metric.unit === "percent" ? formatPercent(value) : `${Math.round(value)} 秒`;
}

export function meetsTarget(metric: EffectMetric, value: number) {
  return metric.better === "higher" ? value >= metric.target : value <= metric.target;
}

/** 两个时段的差：比率用百分点，时长用百分比。 */
export function formatMetricChange(metric: Pick<EffectMetric, "unit">, current: number, previous: number): string {
  const change = metric.unit === "percent" ? (current - previous) * 100 : (current / previous - 1) * 100;
  if (Math.abs(change) < 0.05) return "持平";
  return `${change > 0 ? "+" : "−"}${Math.abs(change).toFixed(1)}${metric.unit === "percent" ? " 个百分点" : "%"}`;
}

/** 刚好达到目标的得分 */
export const TARGET_SCORE = 80;

/** 单项得分：刚好达标得 80，超过目标越多越接近 100，没达标按和目标的比例扣。 */
function metricScore(metric: EffectMetric, value: number) {
  if (!meetsTarget(metric, value)) {
    return TARGET_SCORE * (metric.better === "higher" ? value / metric.target : metric.target / value);
  }
  const room = metric.better === "higher" ? 1 - metric.target : metric.target;
  return room > 0 ? TARGET_SCORE + (100 - TARGET_SCORE) * (Math.abs(value - metric.target) / room) : 100;
}

/** 效果分：各项得分按权重平均。 */
export function effectScore(metrics: EffectMetric[], counts: EffectCounts): number | undefined {
  let sum = 0;
  let weight = 0;
  for (const metric of metrics) {
    const value = metricValue(metric, counts);
    if (value === undefined || metric.weight <= 0) continue;
    sum += metricScore(metric, value) * metric.weight;
    weight += metric.weight;
  }
  return weight > 0 ? sum / weight : undefined;
}
