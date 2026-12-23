"use client";

import { useMemo } from "react";
import { Table, type TableColumnProps } from "@arco-design/web-react";
import { IconInfoCircle } from "@arco-design/web-react/icon";
import { AgentNameLink } from "@/components/agentos/shared/agent-fields";
import { MetricRow, SectionCard, type Metric } from "@/components/agentos/shared/section-card";
import { TrendChart, type TrendSeries } from "@/components/agentos/shared/trend-chart";
import { LIST_TABLE_NO_DATA_ELEMENT } from "@/components/aiux/patterns/listTableNoDataElement";
import { CURRENT_USER, useAgents } from "@/lib/agentos/agent-store";
import { formatCompact, formatPercent } from "@/lib/agentos/format";
import {
  getMyUsageData,
  useQuotaRules,
  type MyUsageData,
} from "@/lib/mock/agentos/usage";
import { cn } from "@/lib/utils";
import { getQuotaTone, QuotaProgressBar, TempBoostList } from "./quota-progress";

type MyAgentRow = MyUsageData["agentRows"][number];

export function MyUsagePanel({ userName = CURRENT_USER }: { userName?: string }) {
  const agents = useAgents();
  const rules = useQuotaRules();

  const data = useMemo(
    () => getMyUsageData(rules, agents, userName),
    [rules, agents, userName]
  );

  const tone = getQuotaTone(data.monthUsedTokens, data.effectiveLimit, data.alertThreshold);
  const usedPercent = Math.round(data.usedRatio * 100);

  const metrics: Metric[] = [
    {
      label: "本月已用",
      value: (
        <span className="inline-flex items-baseline gap-2">
          <span>{formatCompact(data.monthUsedTokens)}</span>
          <span
            className={cn(
              "text-[14px] leading-[22px] font-medium",
              tone === "danger"
                ? "text-[color:rgb(var(--danger-6))]"
                : tone === "warning"
                  ? "text-[color:rgb(var(--warning-6))]"
                  : "text-[color:var(--color-text-3)]"
            )}
          >
            {usedPercent}%
          </span>
        </span>
      ),
      note: `输入 ${formatCompact(data.monthInputTokens)} · 输出 ${formatCompact(data.monthOutputTokens)}`,
    },
    {
      label: "本月剩余",
      value: (
        <span
          className={cn(
            data.remainingTokens === 0
              ? "text-[color:rgb(var(--danger-6))]"
              : "text-[color:var(--color-text-1)]"
          )}
        >
          {formatCompact(data.remainingTokens)}
        </span>
      ),
      note: `个人配额 ${formatCompact(data.effectiveLimit)}`,
    },
    {
      label: "重置时间",
      value: data.resetTimeLabel,
      note: data.resetNote,
    },
  ];

  const { labels, series } = useMemo(() => {
    const chartLabels = data.daily14Points.map((point) => point.label);
    const chartSeries: TrendSeries[] = [
      {
        name: "输入 Token",
        color: "#184ff2",
        type: "bar",
        stack: "tokens",
        data: data.daily14Points.map((point) => point.inputTokens),
      },
      {
        name: "输出 Token",
        color: "#13a8a8",
        type: "bar",
        stack: "tokens",
        data: data.daily14Points.map((point) => point.outputTokens),
      },
    ];
    return { labels: chartLabels, series: chartSeries };
  }, [data.daily14Points]);

  const columns: TableColumnProps<MyAgentRow>[] = [
    {
      title: "Agent",
      render: (_: unknown, row: MyAgentRow) => <AgentNameLink agent={row.agent} />,
    },
    {
      title: "输入 Token",
      width: 120,
      render: (_: unknown, row: MyAgentRow) => (
        <span className="tabular-nums">{formatCompact(row.inputTokens)}</span>
      ),
    },
    {
      title: "输出 Token",
      width: 120,
      render: (_: unknown, row: MyAgentRow) => (
        <span className="tabular-nums">{formatCompact(row.outputTokens)}</span>
      ),
    },
    {
      title: "合计",
      width: 96,
      render: (_: unknown, row: MyAgentRow) => (
        <span className="font-medium text-[color:var(--color-text-1)] tabular-nums">
          {formatCompact(row.totalTokens)}
        </span>
      ),
    },
    {
      title: "占比",
      width: 200,
      render: (_: unknown, row: MyAgentRow) => (
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-[color:var(--color-fill-3)]">
            <div
              className="h-full rounded-full bg-[color:rgb(var(--primary-6))]"
              style={{ width: `${Math.min(100, Math.round(row.share * 100))}%` }}
            />
          </div>
          <span className="w-11 shrink-0 text-right text-[12px] text-[color:var(--color-text-2)] tabular-nums">
            {formatPercent(row.share)}
          </span>
        </div>
      ),
    },
  ];

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <SectionCard title="本月用量">
        <div className="flex flex-col gap-4">
          <MetricRow metrics={metrics} />

          <div className="border-t border-[color:var(--color-border-1)] pt-4">
            <QuotaProgressBar
              used={data.monthUsedTokens}
              limit={data.effectiveLimit}
              alertThreshold={data.alertThreshold}
            />
          </div>

          {data.tempBoosts.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12px] leading-[18px] text-[color:var(--color-text-3)]">
                生效中的临时加额
              </span>
              <TempBoostList boosts={data.tempBoosts} />
            </div>
          ) : null}

          <div className="flex items-start gap-2 rounded-[4px] border border-[color:var(--yb-border-2)] bg-[color:var(--color-fill-1)] px-3.5 py-2.5 text-[13px] leading-[20px] text-[color:var(--color-text-2)]">
            <IconInfoCircle className="mt-0.5 shrink-0 text-[color:rgb(var(--primary-6))]" style={{ fontSize: 15 }} />
            <span>用完后不能再开始新任务，正在运行的会做完。需要更多额度请联系空间管理员。</span>
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title="近 14 天趋势"
        extra={
          <span className="text-[12px] leading-[18px] text-[color:var(--color-text-3)] tabular-nums">
            {data.daily14Points[0]?.label} 至 {data.daily14Points[data.daily14Points.length - 1]?.label}
          </span>
        }
      >
        <TrendChart
          labels={labels}
          series={series}
          formatValue={formatCompact}
          ariaLabel="本人近 14 天 Token 用量趋势"
          height={200}
        />
      </SectionCard>

      <SectionCard title="按 Agent 用量">
        <div className="min-w-0 overflow-x-auto">
          <Table<MyAgentRow>
            className="service-manage-table service-manage-list-table--row48-flex"
            border={false}
            pagination={false}
            rowKey={(row) => row.agent.id}
            noDataElement={LIST_TABLE_NO_DATA_ELEMENT}
            columns={columns}
            data={data.agentRows}
          />
        </div>
      </SectionCard>
    </div>
  );
}
