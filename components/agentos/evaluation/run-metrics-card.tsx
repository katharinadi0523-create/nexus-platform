"use client";

import { MetricRow, SectionCard, type Metric } from "@/components/agentos/shared/section-card";
import { formatCompact, formatPercent } from "@/lib/agentos/format";
import type { RunMetricSummary } from "./metrics";

function formatPointDelta(current: number, baseline: number, compareVersion: string) {
  const diff = (current - baseline) * 100;
  const sign = diff > 0 ? "+" : diff < 0 ? "−" : "";
  const deltaClass =
    diff > 0.05
      ? "text-[color:rgb(var(--success-6))]"
      : diff < -0.05
        ? "text-[color:rgb(var(--danger-6))]"
        : "text-[color:var(--color-text-3)]";
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1 tabular-nums">
      <span className="whitespace-nowrap">
        {compareVersion}：{formatPercent(baseline)}
      </span>
      <span className={`whitespace-nowrap ${deltaClass}`}>
        （{Math.abs(diff) < 0.05 ? "持平" : `${sign}${Math.abs(diff).toFixed(1)} 个百分点`}）
      </span>
    </span>
  );
}

function formatLowerBetterDelta(
  current: number,
  baseline: number,
  compareVersion: string,
  formatVal: (v: number) => string,
  formatDiff: (d: number) => string
) {
  const diff = current - baseline;
  const deltaClass =
    diff < -0.01
      ? "text-[color:rgb(var(--success-6))]"
      : diff > 0.01
        ? "text-[color:rgb(var(--danger-6))]"
        : "text-[color:var(--color-text-3)]";
  const sign = diff > 0 ? "+" : diff < 0 ? "−" : "";
  return (
    <span className="tabular-nums">
      {compareVersion}：{formatVal(baseline)}
      <span className={`ml-1 ${deltaClass}`}>
        （{Math.abs(diff) < 0.01 ? "持平" : `${sign}${formatDiff(Math.abs(diff))}`}）
      </span>
    </span>
  );
}

export function RunMetricsCard({
  metrics,
  compareVersion,
  blackBox,
}: {
  metrics: RunMetricSummary;
  compareVersion?: string;
  blackBox: boolean;
}) {
  const base = metrics.baseline;
  const ver = compareVersion ?? "";

  const items: Metric[] = [
    {
      label: "通过率",
      value: formatPercent(metrics.passRate),
      note: base ? formatPointDelta(metrics.passRate, base.passRate, ver) : undefined,
    },
    {
      label: "每次都通过的比例",
      value: formatPercent(metrics.allPassRate),
      note: base ? formatPointDelta(metrics.allPassRate, base.allPassRate, ver) : undefined,
    },
    {
      label: "平均耗时",
      value: `${(metrics.avgDurationMs / 1000).toFixed(1)} 秒`,
      note: base
        ? formatLowerBetterDelta(
            metrics.avgDurationMs,
            base.avgDurationMs,
            ver,
            (ms) => `${(ms / 1000).toFixed(1)} 秒`,
            (ms) => `${(ms / 1000).toFixed(1)} 秒`
          )
        : undefined,
    },
  ];

  if (!blackBox) {
    items.push({
      label: "平均步数",
      value: `${metrics.avgSteps.toFixed(1)} 步`,
      note: base
        ? formatLowerBetterDelta(
            metrics.avgSteps,
            base.avgSteps,
            ver,
            (v) => `${v.toFixed(1)} 步`,
            (v) => `${v.toFixed(1)} 步`
          )
        : undefined,
    });
  }

  items.push(
    {
      label: "平均 Token",
      value: formatCompact(metrics.avgTokens),
      note: base
        ? formatLowerBetterDelta(
            metrics.avgTokens,
            base.avgTokens,
            ver,
            formatCompact,
            formatCompact
          )
        : undefined,
    },
    {
      label: "安全不合格数",
      value: (
        <span
          className={metrics.safetyFailCount > 0 ? "text-[color:rgb(var(--danger-6))]" : undefined}
        >
          {metrics.safetyFailCount} 条
        </span>
      ),
      note: base
        ? formatLowerBetterDelta(
            metrics.safetyFailCount,
            base.safetyFailCount,
            ver,
            (v) => `${v} 条`,
            (v) => `${v} 条`
          )
        : undefined,
    }
  );

  const agreementText =
    metrics.agreementRate !== null
      ? `模型裁判和人工一致率 ${formatPercent(metrics.agreementRate)}（已复核 ${metrics.reviewedCount} 条）`
      : "模型裁判和人工一致率 —（已复核 0 条）";

  return (
    <SectionCard
      title="评测指标"
      extra={
        <span className="rounded-[4px] bg-[color:var(--color-fill-2)] px-3 py-1 text-[13px] leading-[20px] text-[color:var(--color-text-2)] tabular-nums">
          {agreementText}
        </span>
      }
    >
      <MetricRow metrics={items} />
    </SectionCard>
  );
}
