"use client";

import { useMemo } from "react";
import Link from "next/link";
import type { TableColumnProps } from "@arco-design/web-react";
import { IconExclamationCircle } from "@arco-design/web-react/icon";
import { AgentNameLink, AgentSelect } from "@/components/agentos/shared/agent-fields";
import { DataTable } from "@/components/agentos/shared/data-table";
import { MetricRow, SectionCard } from "@/components/agentos/shared/section-card";
import { TrendChart } from "@/components/agentos/shared/trend-chart";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { useAgents } from "@/lib/agentos/agent-store";
import { analyzeAgent, EFFECT_LEVEL_ORDER, type EffectLevel } from "@/lib/agentos/effect-analysis";
import {
  effectScore,
  formatMetric,
  formatMetricChange,
  meetsTarget,
  metricValue,
  TARGET_SCORE,
  useEffectMetrics,
} from "@/lib/agentos/effect-metrics";
import { formatPercent } from "@/lib/agentos/format";
import type { AgentRecord } from "@/lib/mock/agentos/agents";
import {
  countActiveUsers,
  DAY_LABELS,
  effectDays,
  hasUsage,
  queryUsage,
  rangeWindows,
  SPACE_MEMBER_COUNT,
  sumEffect,
  type EffectCounts,
} from "@/lib/mock/agentos/operations";
import { cn } from "@/lib/utils";
import { changeText, EffectLevelDot, formatCount, formatScore, MetricSelector, RangeSwitch, readRange, TEXT_LINK_CLASS } from "./parts";
import { useQueryState } from "./use-query-state";

interface EffectRow {
  agent: AgentRecord;
  counts: EffectCounts;
  score?: number;
  level: EffectLevel;
}

export function EffectOverviewTab() {
  const agents = useAgents();
  const metrics = useEffectMetrics();
  const { params, setQuery } = useQueryState();
  const range = readRange(params.get("range"));
  const agentId = params.get("agent") ?? undefined;
  const metric = metrics.find((item) => item.id === params.get("metric")) ?? metrics[0];

  const data = useMemo(() => {
    const { current, previous } = rangeWindows(range);
    const ids = agentId ? [agentId] : agents.map((agent) => agent.id);
    const users = (window: typeof current) => countActiveUsers(queryUsage(window, { agentIds: ids }));
    return {
      counts: sumEffect(ids, current),
      previous: sumEffect(ids, previous),
      users: users(current),
      window: current,
      ids,
    };
  }, [agentId, agents, range]);

  const rows = useMemo<EffectRow[]>(
    () =>
      agents
        .filter((agent) => !agentId || agent.id === agentId)
        .map((agent) => {
          const counts = sumEffect([agent.id], data.window);
          return { agent, counts, score: effectScore(metrics, counts), level: analyzeAgent(agent.id, metrics).level };
        })
        .sort((a, b) => EFFECT_LEVEL_ORDER[a.level] - EFFECT_LEVEL_ORDER[b.level] || (a.score ?? 0) - (b.score ?? 0)),
    [agentId, agents, data, metrics]
  );

  const trend = useMemo(() => {
    const days = effectDays(data.ids, data.window);
    return {
      labels: DAY_LABELS.slice(data.window.start, data.window.end),
      series: [
        { name: metric.name, color: "#184ff2", data: days.map((counts) => metricValue(metric, counts) ?? 0) },
        { name: "目标", color: "#ff7d00", dashed: true, data: days.map(() => metric.target) },
      ],
      format: (value: number) => formatMetric(metric, value),
    };
  }, [data, metric]);

  const { counts, previous, users } = data;
  const score = effectScore(metrics, counts);
  const previousScore = effectScore(metrics, previous);
  const usedAgents = agents.filter((agent) => hasUsage(agent.id)).length;

  const columns: TableColumnProps<EffectRow>[] = [
    { title: "智能体", width: 180, render: (_: unknown, row: EffectRow) => <AgentNameLink agent={row.agent} /> },
    { title: "判断", width: 100, render: (_: unknown, row: EffectRow) => <EffectLevelDot level={row.level} /> },
    { title: "效果分", width: 80, render: (_: unknown, row: EffectRow) => <span className="font-medium">{formatScore(row.score)}</span> },
    { title: "会话数", width: 90, render: (_: unknown, row: EffectRow) => (row.counts.sessions > 0 ? formatCount(row.counts.sessions) : "—") },
    ...metrics.map((item) => ({
      title: item.name,
      width: 110,
      render: (_: unknown, row: EffectRow) => {
        const value = metricValue(item, row.counts);
        const missed = value !== undefined && item.weight > 0 && !meetsTarget(item, value);
        return (
          <span className={cn("inline-flex items-center gap-1 whitespace-nowrap tabular-nums", missed && "text-[color:rgb(var(--danger-6))]")}>
            {formatMetric(item, value)}
            {missed ? <IconExclamationCircle aria-label="未达标" /> : null}
          </span>
        );
      },
    })),
    {
      title: "操作",
      width: 90,
      fixed: "right",
      render: (_: unknown, row: EffectRow) => (
        <Link href={`/usage-effect?tab=analysis&agent=${row.agent.id}`} className={TEXT_LINK_CLASS}>
          分析
        </Link>
      ),
    },
  ];

  return (
    <>
      <div className="flex shrink-0 items-center gap-2">
        <RangeSwitch value={range} onChange={(next) => setQuery({ range: next })} />
        <AgentSelect
          agents={agents}
          value={agentId}
          allowClear
          placeholder="全部智能体"
          style={{ width: 280 }}
          onChange={(id) => setQuery({ agent: id })}
        />
      </div>

      {counts.sessions === 0 ? (
        <SectionCard title="使用情况">
          <PageLevelEmpty layout="inline" description="这段时间没有会话" />
        </SectionCard>
      ) : (
        <>
          <SectionCard title="使用情况">
            <MetricRow
              metrics={[
                { label: "会话数", value: formatCount(counts.sessions), note: changeText(counts.sessions, previous.sessions) },
                {
                  label: "成员覆盖率",
                  value: formatPercent(users / SPACE_MEMBER_COUNT, 0),
                  note: `空间 ${SPACE_MEMBER_COUNT} 人，${users} 人用过`,
                },
                {
                  label: "日均会话",
                  value: formatCount(counts.sessions / (data.window.end - data.window.start)),
                  note: "含 API Key 调用",
                },
                agentId
                  ? { label: "有评价的会话", value: formatCount(counts.rated), note: `占全部会话 ${formatPercent(counts.rated / counts.sessions, 0)}` }
                  : { label: "有人使用的智能体", value: `${usedAgents} / ${agents.length}`, note: `${agents.length - usedAgents} 个没有会话` },
              ]}
            />
          </SectionCard>

          <SectionCard
            title={
              <>
                效果分 <span className="tabular-nums">{formatScore(score)}</span>
              </>
            }
            description={`${
              score !== undefined && previousScore !== undefined ? `上一周期 ${formatScore(previousScore)}。` : ""
            }满分 100，各项刚好达标是 ${TARGET_SCORE} 分。目标和权重在“指标定义”里改。`}
          >
            <MetricSelector
              value={metric.id}
              onChange={(id) => setQuery({ metric: id })}
              options={metrics.map((item) => {
                const value = metricValue(item, counts);
                const before = metricValue(item, previous);
                const change = value !== undefined && before !== undefined ? formatMetricChange(item, value, before) : undefined;
                return {
                  key: item.id,
                  label: item.name,
                  value: formatMetric(item, value),
                  note: (
                    <>
                      <span className="block">
                        目标 {item.better === "higher" ? "≥" : "≤"} {formatMetric(item, item.target)}
                      </span>
                      <span className="block">
                        {change === undefined ? "没有数据" : change === "持平" ? "和上一周期持平" : `较上一周期 ${change}`}
                      </span>
                    </>
                  ),
                };
              })}
            />
            <div className="mt-6">
              <TrendChart
                labels={trend.labels}
                series={trend.series}
                formatValue={trend.format}
                fitRange
                ariaLabel={`每日${metric.name}和目标`}
                height={260}
              />
            </div>
          </SectionCard>
        </>
      )}

      <SectionCard title="各智能体效果" description="红色带感叹号的是没有达标的计分指标。">
        <DataTable<EffectRow>
          rows={rows}
          columns={columns}
          rowKey={(row) => row.agent.id}
          searchPlaceholder="搜索智能体名称"
          searchText={(row) => row.agent.name}
          scrollX={540 + metrics.length * 110}
        />
      </SectionCard>
    </>
  );
}
