"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Link as ArcoLink, Radio, type TableColumnProps } from "@arco-design/web-react";
import { AgentNameLink } from "@/components/agentos/shared/agent-fields";
import { DataTable } from "@/components/agentos/shared/data-table";
import { MetricRow, SectionCard, type Metric } from "@/components/agentos/shared/section-card";
import { TrendChart, type TrendSeries } from "@/components/agentos/shared/trend-chart";
import { useAgents } from "@/lib/agentos/agent-store";
import { useRunLog } from "@/lib/agentos/run-log";
import { formatCompact, formatPercent } from "@/lib/agentos/format";
import {
  DAILY_USAGE_30D,
  getSpaceUsageSummary,
  getUsageBreakdown,
  USAGE_DIMENSION_OPTIONS,
  useQuotaRules,
  type UsageBreakdownRow,
  type UsageDimension,
} from "@/lib/mock/agentos/usage";
import { cn } from "@/lib/utils";
import { getQuotaTone, QuotaProgressBar } from "./quota-progress";

const SEARCH_PLACEHOLDER: Record<UsageDimension, string> = {
  agent: "搜索 Agent 名称",
  model: "搜索模型名称",
  apiKey: "搜索 API Key 名称",
  user: "搜索使用人",
};

const NAME_COLUMN_TITLE: Record<UsageDimension, string> = {
  agent: "Agent 名称",
  model: "模型名称",
  apiKey: "API Key 名称",
  user: "使用人",
};

export function TokenUsageTab() {
  const router = useRouter();
  const agents = useAgents();
  const rules = useQuotaRules();
  const runs = useRunLog();
  const [dimension, setDimension] = useState<UsageDimension>("agent");

  const summary = useMemo(() => getSpaceUsageSummary(rules), [rules]);
  const rows = useMemo(
    () => getUsageBreakdown(dimension, rules, agents, runs),
    [dimension, rules, agents, runs]
  );

  const usedTone = getQuotaTone(
    summary.monthUsedTokens,
    summary.effectiveQuota,
    summary.alertThreshold
  );

  const metrics: Metric[] = [
    {
      label: "本月已用",
      value: (
        <span className="inline-flex items-baseline gap-2">
          <span>{formatCompact(summary.monthUsedTokens)}</span>
          <span
            className={cn(
              "text-[14px] leading-[22px] font-medium",
              usedTone === "danger"
                ? "text-[color:rgb(var(--danger-6))]"
                : usedTone === "warning"
                  ? "text-[color:rgb(var(--warning-6))]"
                  : "text-[color:var(--color-text-3)]"
            )}
          >
            {summary.usedPercentRounded}%
          </span>
        </span>
      ),
      note: `输入 ${formatCompact(summary.monthInputTokens)} · 输出 ${formatCompact(summary.monthOutputTokens)}`,
    },
    {
      label: "本月配额",
      value: formatCompact(summary.effectiveQuota),
      note:
        summary.boostTotal > 0
          ? `基础 ${formatCompact(summary.baseQuota)}，含临时加额 +${formatCompact(summary.boostTotal)}`
          : `每月 1 日 00:00 重置 · 提醒线 ${summary.alertThreshold}%`,
    },
    {
      label: "预计用完日期",
      value: (
        <span
          className={cn(
            summary.estimatedRunOutText === "已用完"
              ? "text-[color:rgb(var(--danger-6))]"
              : summary.estimatedRunOutText !== "本月内充足"
                ? "text-[color:rgb(var(--warning-6))]"
                : "text-[color:var(--color-text-1)]"
          )}
        >
          {summary.estimatedRunOutText}
        </span>
      ),
      note: summary.estimatedRunOutNote,
    },
    {
      label: "本月被拦截次数",
      value: `${summary.blockedCount.toLocaleString("zh-CN")} 次`,
      note: summary.blockedNote,
    },
  ];

  const { labels, series } = useMemo(() => {
    const chartLabels = DAILY_USAGE_30D.map((point) => point.label);
    const chartSeries: TrendSeries[] = [
      {
        name: "输入 Token",
        color: "#184ff2",
        type: "bar",
        stack: "tokens",
        data: DAILY_USAGE_30D.map((point) => point.inputTokens),
      },
      {
        name: "输出 Token",
        color: "#13a8a8",
        type: "bar",
        stack: "tokens",
        data: DAILY_USAGE_30D.map((point) => point.outputTokens),
      },
      {
        name: "日均配额参考线",
        color: "#ff7d00",
        type: "line",
        data: DAILY_USAGE_30D.map(() => summary.dailyQuota),
      },
    ];
    return { labels: chartLabels, series: chartSeries };
  }, [summary.dailyQuota]);

  const columns: TableColumnProps<UsageBreakdownRow>[] = [
    {
      title: NAME_COLUMN_TITLE[dimension],
      width: 210,
      render: (_: unknown, row: UsageBreakdownRow) =>
        dimension === "agent" && row.agent ? (
          <AgentNameLink agent={row.agent} />
        ) : (
          <div className="min-w-0">
            <div className="truncate font-medium text-[color:var(--color-text-1)]">{row.name}</div>
            {row.subtitle ? (
              <div className="truncate text-[12px] leading-[18px] text-[color:var(--color-text-3)]">
                {row.subtitle}
              </div>
            ) : null}
          </div>
        ),
    },
    {
      title: "输入 Token",
      width: 120,
      render: (_: unknown, row: UsageBreakdownRow) => (
        <span className="tabular-nums">{formatCompact(row.inputTokens)}</span>
      ),
    },
    {
      title: "输出 Token",
      width: 120,
      render: (_: unknown, row: UsageBreakdownRow) => (
        <span className="tabular-nums">{formatCompact(row.outputTokens)}</span>
      ),
    },
    {
      title: "合计",
      width: 120,
      render: (_: unknown, row: UsageBreakdownRow) => (
        <span className="font-medium text-[color:var(--color-text-1)] tabular-nums">
          {formatCompact(row.totalTokens)}
        </span>
      ),
    },
    {
      title: "占比",
      width: 90,
      render: (_: unknown, row: UsageBreakdownRow) => (
        <span className="tabular-nums">{formatPercent(row.share)}</span>
      ),
    },
    {
      title: "配额已用",
      width: 220,
      render: (_: unknown, row: UsageBreakdownRow) =>
        row.quota ? (
          <QuotaProgressBar
            used={row.quota.used}
            limit={row.quota.limit}
            alertThreshold={row.quota.alertThreshold}
            caption={row.quota.isDefault ? "默认" : undefined}
            compact
          />
        ) : (
          <span className="text-[color:var(--color-text-4)]">未设置</span>
        ),
    },
    {
      title: "操作",
      width: 110,
      fixed: "right",
      render: () => (
        <span className="service-manage-actions inline-flex items-center gap-3">
          <ArcoLink onClick={() => router.push("/trace")}>查看 Trace</ArcoLink>
        </span>
      ),
    },
  ];

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <SectionCard title="本月概览">
        <MetricRow metrics={metrics} />
      </SectionCard>

      <SectionCard
        title="每日 Token 趋势"
        extra={
          <span className="text-[12px] leading-[18px] text-[color:var(--color-text-3)] tabular-nums">
            近 30 天（{DAILY_USAGE_30D[0]?.label} 至 {DAILY_USAGE_30D[DAILY_USAGE_30D.length - 1]?.label}）· 日均配额{" "}
            {formatCompact(summary.dailyQuota)}/天
          </span>
        }
      >
        <TrendChart
          labels={labels}
          series={series}
          formatValue={formatCompact}
          ariaLabel="近 30 天每日 Token 消耗趋势及日均配额参考线"
          height={260}
        />
      </SectionCard>

      <SectionCard
        title="用量明细"
        extra={
          <Radio.Group
            type="button"
            className="yb-radio-button-group"
            value={dimension}
            onChange={(next) => setDimension(next as UsageDimension)}
          >
            {USAGE_DIMENSION_OPTIONS.map((item) => (
              <Radio key={item.value} value={item.value}>
                {item.label}
              </Radio>
            ))}
          </Radio.Group>
        }
      >
        <DataTable<UsageBreakdownRow>
          key={dimension}
          rows={rows}
          columns={columns}
          rowKey={(row) => row.id}
          searchPlaceholder={SEARCH_PLACEHOLDER[dimension]}
          searchText={(row) => `${row.name} ${row.subtitle ?? ""}`}
          scrollX={980}
        />
      </SectionCard>
    </div>
  );
}
