"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Breadcrumb, Button, Link as ArcoLink, type TableColumnProps } from "@arco-design/web-react";
import { AgentHealthDot, AgentKindBadge, AgentPublishDot, AgentSelect } from "@/components/agentos/shared/agent-fields";
import { DataTable } from "@/components/agentos/shared/data-table";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { MetricRow, SectionCard } from "@/components/agentos/shared/section-card";
import { TrendChart } from "@/components/agentos/shared/trend-chart";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { useCurrentWorkspace } from "@/components/layout/workspace-store";
import { AGENT_KINDS, type AgentKind } from "@/lib/agentos/agent-kinds";
import { useAgents } from "@/lib/agentos/agent-store";
import { analyzeAgent, EFFECT_LEVEL_ORDER } from "@/lib/agentos/effect-analysis";
import { effectScore, useEffectMetrics } from "@/lib/agentos/effect-metrics";
import { formatPercent } from "@/lib/agentos/format";
import type { AgentRecord } from "@/lib/mock/agentos/agents";
import {
  countActiveUsers,
  DAY_LABELS,
  effectDays,
  groupUsage,
  hasUsage,
  HOSTING_LABEL,
  hostingMode,
  queryUsage,
  rangeWindows,
  sourceName,
  splitByDay,
  sumEffect,
  sumUsage,
  type UsageRecord,
} from "@/lib/mock/agentos/operations";
import {
  BreakdownBars,
  changeText,
  DrillName,
  EffectLevelDot,
  formatCount,
  formatMoney,
  formatScore,
  MetricSelector,
  RangeSwitch,
  readRange,
  TEXT_LINK_CLASS,
  type BreakdownItem,
} from "./parts";
import { useQueryState } from "./use-query-state";

type MetricKey = "sessions" | "users" | "completion" | "cost";

const METRIC_LABEL: Record<MetricKey, string> = {
  sessions: "会话数",
  users: "使用人数",
  completion: "完成率",
  cost: "费用",
};

const METRIC_FORMAT: Record<MetricKey, (value: number) => string> = {
  sessions: formatCount,
  users: (value) => `${formatCount(value)} 人`,
  completion: (value) => formatPercent(value),
  cost: formatMoney,
};

function readMetric(value: string | null): MetricKey {
  return value !== null && value in METRIC_LABEL ? (value as MetricKey) : "sessions";
}

const completionOf = (counts: { completed: number; sessions: number }) =>
  counts.sessions > 0 ? counts.completed / counts.sessions : 0;

export function OperationsOverviewPage() {
  const router = useRouter();
  const workspace = useCurrentWorkspace();
  const agents = useAgents();
  const metrics = useEffectMetrics();
  const { params, setQuery } = useQueryState();

  const range = readRange(params.get("range"));
  const metric = readMetric(params.get("metric"));
  const agent = agents.find((item) => item.id === params.get("agent"));
  const requestedKind = agent?.kind ?? params.get("kind");
  const kind = requestedKind && requestedKind in AGENT_KINDS ? (requestedKind as AgentKind) : undefined;

  const scoped = useMemo(
    () => (agent ? [agent] : kind ? agents.filter((item) => item.kind === kind) : agents),
    [agent, agents, kind]
  );

  const data = useMemo(() => {
    const { current, previous } = rangeWindows(range);
    const agentIds = scoped.map((item) => item.id);
    const records = agentIds.length > 0 ? queryUsage(current, { agentIds }) : [];
    const previousRecords = agentIds.length > 0 ? queryUsage(previous, { agentIds }) : [];
    return {
      window: current,
      records,
      totals: sumUsage(records),
      previousTotals: sumUsage(previousRecords),
      users: countActiveUsers(records),
      previousUsers: countActiveUsers(previousRecords),
      effect: sumEffect(agentIds, current),
      previousEffect: sumEffect(agentIds, previous),
      byAgent: groupUsage(records, (record) => record.agentId),
    };
  }, [range, scoped]);

  const analyses = useMemo(
    () => new Map(agents.map((item) => [item.id, analyzeAgent(item.id, metrics)])),
    [agents, metrics]
  );

  const trend = useMemo(() => {
    const days = splitByDay(data.window, data.records);
    const values =
      metric === "completion"
        ? effectDays(scoped.map((item) => item.id), data.window).map(completionOf)
        : days.map((records) =>
            metric === "users" ? countActiveUsers(records) : metric === "cost" ? sumUsage(records).cost : sumUsage(records).sessions
          );
    return {
      labels: DAY_LABELS.slice(data.window.start, data.window.end),
      series: [
        {
          name: METRIC_LABEL[metric],
          color: "#184ff2",
          type: metric === "completion" ? ("line" as const) : ("bar" as const),
          data: values,
        },
      ],
    };
  }, [data, metric, scoped]);

  if (workspace.isNew) {
    return (
      <div className="flex h-full min-h-0 flex-col bg-[color:var(--color-bg-2)]">
        <PageHeader title="运营总览" />
        <PageLevelEmpty description="这个空间还没有智能体，新建并使用后才有运营数据" />
      </div>
    );
  }

  const measure = (records: UsageRecord[], agentIds: string[]) => {
    if (metric === "users") return countActiveUsers(records);
    if (metric === "completion") return completionOf(sumEffect(agentIds, data.window));
    return metric === "cost" ? sumUsage(records).cost : sumUsage(records).sessions;
  };

  const toItem = (key: string, label: string, value: number, onClick?: () => void): BreakdownItem => ({
    key,
    label,
    value,
    text: METRIC_FORMAT[metric](value),
    onClick,
  });

  const openAgent = (id: string) => setQuery({ agent: id, kind: undefined }, "push");

  const breakdown = (): { title: string; items: BreakdownItem[] } => {
    if (agent) {
      // 完成率没有按来源记录，改看会话数
      const bySource = groupUsage(
        data.records.filter((record) => record.source || metric === "cost"),
        (record) => record.source
      );
      const key = metric === "cost" ? "cost" : "sessions";
      return {
        title: `${METRIC_LABEL[key]}按来源`,
        items: [...bySource]
          .map(([source, records]) => {
            const value = sumUsage(records)[key];
            return { key: source ?? "storage", label: source ? sourceName(source) : "存储，不分来源", value, text: METRIC_FORMAT[key](value) };
          })
          .sort((a, b) => b.value - a.value),
      };
    }
    if (kind) {
      return {
        title: `${METRIC_LABEL[metric]}按智能体`,
        items: scoped
          .filter((item) => hasUsage(item.id))
          .map((item) => toItem(item.id, item.name, measure(data.byAgent.get(item.id) ?? [], [item.id]), () => openAgent(item.id)))
          .sort((a, b) => b.value - a.value),
      };
    }
    const kinds = [...new Set(agents.filter((item) => hasUsage(item.id)).map((item) => item.kind))];
    return {
      title: `${METRIC_LABEL[metric]}按类型`,
      items: kinds
        .map((item) => {
          const ids = agents.filter((record) => record.kind === item).map((record) => record.id);
          const records = ids.flatMap((id) => data.byAgent.get(id) ?? []);
          return toItem(item, AGENT_KINDS[item].label, measure(records, ids), () => setQuery({ kind: item }, "push"));
        })
        .sort((a, b) => b.value - a.value),
    };
  };

  const { title: breakdownTitle, items: breakdownItems } = breakdown();
  const completion = completionOf(data.effect);
  const previousCompletion = completionOf(data.previousEffect);
  const completionChange = (completion - previousCompletion) * 100;
  const noUsage = data.totals.sessions === 0;

  const watchList = scoped
    .map((item) => ({ agent: item, analysis: analyses.get(item.id)! }))
    .filter(({ analysis }) => analysis.level === "abnormal" || analysis.level === "attention")
    .sort((a, b) => EFFECT_LEVEL_ORDER[a.analysis.level] - EFFECT_LEVEL_ORDER[b.analysis.level]);

  const inUse = scoped.filter((item) => hasUsage(item.id)).length;
  const hosted = scoped.filter((item) => hostingMode(item) === "hosted").length;

  const columns: TableColumnProps<AgentRecord>[] = [
    {
      title: "名称",
      width: 200,
      render: (_: unknown, row: AgentRecord) => (
        <DrillName onClick={() => openAgent(row.id)}>{row.name}</DrillName>
      ),
    },
    { title: "类型", width: 170, render: (_: unknown, row: AgentRecord) => <AgentKindBadge agent={row} /> },
    { title: "运行状态", width: 100, render: (_: unknown, row: AgentRecord) => <AgentHealthDot health={row.health} /> },
    {
      title: "会话数",
      width: 100,
      render: (_: unknown, row: AgentRecord) =>
        hasUsage(row.id) ? formatCount(sumUsage(data.byAgent.get(row.id) ?? []).sessions) : "—",
    },
    {
      title: "使用人数",
      width: 90,
      render: (_: unknown, row: AgentRecord) => (hasUsage(row.id) ? countActiveUsers(data.byAgent.get(row.id) ?? []) : "—"),
    },
    {
      title: "完成率",
      width: 90,
      render: (_: unknown, row: AgentRecord) =>
        hasUsage(row.id) ? formatPercent(completionOf(sumEffect([row.id], data.window))) : "—",
    },
    {
      title: "效果分",
      width: 80,
      render: (_: unknown, row: AgentRecord) => formatScore(effectScore(metrics, sumEffect([row.id], data.window))),
    },
    {
      title: "费用",
      width: 110,
      render: (_: unknown, row: AgentRecord) =>
        hasUsage(row.id) ? formatMoney(sumUsage(data.byAgent.get(row.id) ?? []).cost) : "—",
    },
    { title: "效果判断", width: 110, render: (_: unknown, row: AgentRecord) => <EffectLevelDot level={analyses.get(row.id)!.level} /> },
  ];

  const tableRows = [...scoped].sort(
    (a, b) => sumUsage(data.byAgent.get(b.id) ?? []).sessions - sumUsage(data.byAgent.get(a.id) ?? []).sessions
  );

  return (
    <div className="flex min-h-full min-w-[1000px] flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader
        title="运营总览"
        extra={<RangeSwitch value={range} onChange={(next) => setQuery({ range: next })} />}
      />
      <div className="flex flex-1 flex-col gap-4 p-6">
        <div className="flex min-h-8 shrink-0 items-center justify-between gap-4">
          <Breadcrumb>
            <Breadcrumb.Item key="all">
              {kind ? (
                <ArcoLink onClick={() => setQuery({ kind: undefined, agent: undefined }, "push")}>全部智能体</ArcoLink>
              ) : (
                "全部智能体"
              )}
            </Breadcrumb.Item>
            {kind ? (
              <Breadcrumb.Item key="kind">
                {agent ? (
                  <ArcoLink onClick={() => setQuery({ kind, agent: undefined }, "push")}>{AGENT_KINDS[kind].label}</ArcoLink>
                ) : (
                  AGENT_KINDS[kind].label
                )}
              </Breadcrumb.Item>
            ) : null}
            {agent ? <Breadcrumb.Item key="agent">{agent.name}</Breadcrumb.Item> : null}
          </Breadcrumb>
          <AgentSelect
            agents={agents}
            value={agent?.id}
            allowClear
            placeholder="直接查看某个智能体"
            style={{ width: 280 }}
            onChange={(id) => (id ? openAgent(id) : setQuery({ agent: undefined, kind }, "push"))}
          />
        </div>

        {agent ? (
          <SectionCard
            title={agent.name}
            extra={
              <div className="flex items-center gap-2">
                <Button type="secondary" onClick={() => router.push(`/cost-analysis?agent=${agent.id}&range=${range}`)}>
                  查看成本
                </Button>
                <Button type="secondary" onClick={() => router.push(`/usage-effect?tab=analysis&agent=${agent.id}`)}>
                  分析效果
                </Button>
                <Button type="secondary" onClick={() => router.push(agent.href)}>
                  打开智能体
                </Button>
              </div>
            }
          >
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[14px] leading-[22px] text-[color:var(--color-text-2)]">
              <AgentKindBadge agent={agent} />
              <AgentHealthDot health={agent.health} />
              <AgentPublishDot publish={agent.publish} />
              <span>负责人 {agent.owner}</span>
              <span>运行位置 {agent.location}</span>
            </div>
          </SectionCard>
        ) : (
          <SectionCard title="智能体规模">
            <MetricRow
              metrics={[
                {
                  label: "总数",
                  value: scoped.length,
                  note: `${HOSTING_LABEL.hosted} ${hosted} 个，${HOSTING_LABEL.connected} ${scoped.length - hosted} 个`,
                },
                {
                  label: "已发布",
                  value: scoped.filter((item) => item.publish === "published").length,
                  note: `${scoped.filter((item) => item.publish === "pending").length} 个审批中`,
                },
                { label: "有人使用", value: inUse, note: `${scoped.length - inUse} 个没有会话` },
                {
                  label: "需要处理",
                  value: watchList.length,
                  note: `${watchList.filter((item) => item.analysis.level === "abnormal").length} 个异常，${
                    watchList.filter((item) => item.analysis.level === "attention").length
                  } 个需关注`,
                },
              ]}
            />
          </SectionCard>
        )}

        {noUsage ? (
          <SectionCard title="运行情况">
            <PageLevelEmpty layout="inline" description="这段时间没有会话" />
          </SectionCard>
        ) : (
          <>
            <SectionCard title="运行情况">
              <MetricSelector
                value={metric}
                onChange={(key) => setQuery({ metric: key })}
                options={[
                  {
                    key: "sessions",
                    label: METRIC_LABEL.sessions,
                    value: formatCount(data.totals.sessions),
                    note: changeText(data.totals.sessions, data.previousTotals.sessions),
                  },
                  {
                    key: "users",
                    label: METRIC_LABEL.users,
                    value: `${data.users} 人`,
                    note: `上一周期 ${data.previousUsers} 人，不含 API Key 调用`,
                  },
                  {
                    key: "completion",
                    label: METRIC_LABEL.completion,
                    value: formatPercent(completion),
                    note:
                      Math.abs(completionChange) < 0.05
                        ? "和上一周期持平"
                        : `较上一周期 ${completionChange > 0 ? "+" : "−"}${Math.abs(completionChange).toFixed(1)} 个百分点`,
                  },
                  {
                    key: "cost",
                    label: METRIC_LABEL.cost,
                    value: formatMoney(data.totals.cost),
                    note: changeText(data.totals.cost, data.previousTotals.cost),
                  },
                ]}
              />
              <div className="mt-6 grid grid-cols-[minmax(0,1fr)_360px] gap-8">
                <div className="min-w-0">
                  <h3 className="mb-2 text-[14px] leading-[22px] font-semibold text-[color:var(--color-text-1)]">
                    每日{METRIC_LABEL[metric]}
                  </h3>
                  <TrendChart
                    labels={trend.labels}
                    series={trend.series}
                    formatValue={METRIC_FORMAT[metric]}
                    fitRange={metric === "completion"}
                    ariaLabel={`每日${METRIC_LABEL[metric]}趋势`}
                    height={260}
                  />
                </div>
                <div className="min-w-0">
                  <h3 className="mb-2 px-2 text-[14px] leading-[22px] font-semibold text-[color:var(--color-text-1)]">
                    {breakdownTitle}
                  </h3>
                  <BreakdownBars items={breakdownItems} />
                </div>
              </div>
            </SectionCard>

            <SectionCard title={agent ? "效果判断" : `需要处理（${watchList.length}）`}>
              {watchList.length === 0 ? (
                <p className="text-[14px] leading-[22px] text-[color:var(--color-text-2)]">
                  近 7 天各项指标和之前 21 天相比没有明显变差。
                </p>
              ) : (
                <ul>
                  {watchList.map(({ agent: item, analysis }) => (
                    <li
                      key={item.id}
                      className="flex min-w-0 items-center gap-4 border-t border-[color:var(--color-border-1)] py-3 first:border-t-0 first:pt-0 last:pb-0"
                    >
                      <span className="w-[80px] shrink-0">
                        <EffectLevelDot level={analysis.level} />
                      </span>
                      <span className="w-[160px] shrink-0 truncate text-[14px] leading-[22px] font-medium text-[color:var(--color-text-1)]">
                        {item.name}
                      </span>
                      <span
                        className="min-w-0 flex-1 truncate text-[14px] leading-[22px] text-[color:var(--color-text-2)]"
                        title={analysis.summary}
                      >
                        {analysis.summary}
                      </span>
                      <Link href={`/usage-effect?tab=analysis&agent=${item.id}`} className={`${TEXT_LINK_CLASS} shrink-0`}>
                        查看分析
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </>
        )}

        {agent ? null : (
          <SectionCard title="智能体明细">
            <DataTable<AgentRecord>
              key={kind ?? "all"}
              rows={tableRows}
              columns={columns}
              rowKey={(row) => row.id}
              searchPlaceholder="搜索智能体名称"
              searchText={(row) => row.name}
              scrollX={1050}
            />
          </SectionCard>
        )}
      </div>
    </div>
  );
}
