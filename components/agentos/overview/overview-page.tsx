"use client";

import { useMemo, useState, type ComponentProps } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Radio, Table } from "@arco-design/web-react";
import { IconCodeBlock, IconCodeSandbox, IconLink, IconRobotAdd, IconSettings } from "@arco-design/web-react/icon";
import { EntryCard } from "@/components/agentos/shared/entry-card";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { AgentHealthDot, AgentKindBadge, AgentNameLink } from "@/components/agentos/shared/agent-fields";
import { MetricRow, SectionCard } from "@/components/agentos/shared/section-card";
import { TrendChart, type TrendSeries } from "@/components/agentos/shared/trend-chart";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { LIST_TABLE_NO_DATA_ELEMENT } from "@/components/aiux/patterns/listTableNoDataElement";
import { useCurrentWorkspace } from "@/components/layout/workspace-store";
import { formatCompact, formatPercent } from "@/lib/agentos/format";
import {
  agentHealthSummary,
  getOverviewUsage,
  OVERVIEW_RANGES,
  overviewTodos,
  recentAgents,
  type AgentUsageRow,
  type OverviewRange,
  type TodoLevel,
} from "@/lib/mock/agentos/overview";
import { cn } from "@/lib/utils";

const TODO_COLOR: Record<TodoLevel, string> = {
  danger: STATUS_DOT_COLOR.failed,
  warning: STATUS_DOT_COLOR.warning,
  info: STATUS_DOT_COLOR.processing,
};

type RankBy = "tokens" | "sessions" | "failRate";

const RANK_OPTIONS: { value: RankBy; label: string }[] = [
  { value: "tokens", label: "Token" },
  { value: "sessions", label: "会话数" },
  { value: "failRate", label: "失败率" },
];

const QUICK_START: ComponentProps<typeof EntryCard>[] = [
  { icon: <IconRobotAdd />, title: "新建 Agent", description: "配置好由平台运行", href: "/agents?create=1" },
  { icon: <IconLink />, title: "纳管 Agent", description: "接入平台外的 Agent", href: "/agents/connect" },
  { icon: <IconCodeSandbox />, title: "接入模型", description: "填写地址和凭证", href: "/model-connections" },
  { icon: <IconCodeBlock />, title: "从 API 创建技能", description: "用接口文档生成", href: "/skills-management/from-api" },
];

const linkClassName = "shrink-0 text-[14px] leading-[22px] text-[color:rgb(var(--primary-6))] no-underline hover:text-[color:rgb(var(--primary-5))]";

function TodoList() {
  return (
    <SectionCard title={`待处理（${overviewTodos.length}）`}>
      <ul>
        {overviewTodos.map((todo) => (
          <li
            key={todo.id}
            className="flex min-w-0 items-center gap-4 border-t border-[color:var(--color-border-1)] py-3 first:border-t-0 first:pt-0 last:pb-0"
          >
            <span className="w-[104px] shrink-0">
              <ListTableStatusDot color={TODO_COLOR[todo.level]} label={todo.category} />
            </span>
            <span className="min-w-0 flex-1 truncate text-[14px] leading-[22px] text-[color:var(--color-text-1)]" title={todo.text}>
              {todo.text}
            </span>
            <span className="shrink-0 text-[12px] leading-[18px] text-[color:var(--color-text-3)] tabular-nums">{todo.time}</span>
            <Link href={todo.href} className={cn(linkClassName, "w-[84px] text-right")}>
              {todo.action}
            </Link>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}

function changeText(current: number, previous: number) {
  const ratio = (current - previous) / previous;
  if (Math.abs(ratio) < 0.001) return "和上一周期持平";
  return `较上一周期 ${ratio > 0 ? "+" : "−"}${formatPercent(Math.abs(ratio))}`;
}

function pointChangeText(current: number, previous: number) {
  const points = (current - previous) * 100;
  if (Math.abs(points) < 0.05) return "和上一周期持平";
  return `较上一周期 ${points > 0 ? "+" : "−"}${Math.abs(points).toFixed(1)} 个百分点`;
}

function RunSummary({ range, onRangeChange }: { range: OverviewRange; onRangeChange: (range: OverviewRange) => void }) {
  const { current, previous } = getOverviewUsage(range);
  const metrics = [
    {
      label: "Agent",
      value: String(agentHealthSummary.total),
      note: `${agentHealthSummary.running} 个运行中，${agentHealthSummary.abnormal} 个异常，${agentHealthSummary.offline} 个离线`,
    },
    { label: "会话数", value: current.sessions.toLocaleString("zh-CN"), note: changeText(current.sessions, previous.sessions) },
    { label: "成功率", value: formatPercent(current.successRate), note: pointChangeText(current.successRate, previous.successRate) },
    { label: "Token 消耗", value: formatCompact(current.tokens), note: changeText(current.tokens, previous.tokens) },
  ];

  return (
    <SectionCard
      title="运行情况"
      extra={
        <Radio.Group type="button" className="yb-radio-button-group" value={range} onChange={onRangeChange}>
          {OVERVIEW_RANGES.map((item) => (
            <Radio key={item.value} value={item.value}>
              {item.label}
            </Radio>
          ))}
        </Radio.Group>
      }
    >
      <MetricRow metrics={metrics} />
    </SectionCard>
  );
}

function UsageTrends({ range }: { range: OverviewRange }) {
  const { labels, sessionSeries, tokenSeries } = useMemo(() => {
    const { points } = getOverviewUsage(range);
    const sessions: TrendSeries[] = [
      { name: "成功", color: "#4073f5", type: "bar", stack: "sessions", data: points.map((point) => point.sessions - point.failed) },
      { name: "失败", color: "#ef4444", type: "bar", stack: "sessions", data: points.map((point) => point.failed) },
    ];
    const tokens: TrendSeries[] = [
      { name: "输入 Token", color: "#184ff2", data: points.map((point) => point.inputTokens) },
      { name: "输出 Token", color: "#13a8a8", data: points.map((point) => point.outputTokens) },
    ];
    return { labels: points.map((point) => point.label), sessionSeries: sessions, tokenSeries: tokens };
  }, [range]);

  return (
    <div className="grid shrink-0 grid-cols-2 gap-4">
      <SectionCard title="会话趋势">
        <TrendChart labels={labels} series={sessionSeries} ariaLabel="会话数趋势，分成功和失败" />
      </SectionCard>
      <SectionCard title="Token 趋势">
        <TrendChart labels={labels} series={tokenSeries} formatValue={formatCompact} ariaLabel="Token 消耗趋势，分输入和输出" />
      </SectionCard>
    </div>
  );
}

function AgentRanking({ range }: { range: OverviewRange }) {
  const [rankBy, setRankBy] = useState<RankBy>("tokens");
  const rows = useMemo(
    () => [...getOverviewUsage(range).agents].sort((a, b) => b[rankBy] - a[rankBy]).slice(0, 5),
    [range, rankBy]
  );

  return (
    <SectionCard
      title="Agent 排行"
      className="min-w-0"
      extra={
        <Radio.Group type="button" className="yb-radio-button-group" value={rankBy} onChange={setRankBy}>
          {RANK_OPTIONS.map((item) => (
            <Radio key={item.value} value={item.value}>
              {item.label}
            </Radio>
          ))}
        </Radio.Group>
      }
    >
      <Table
        className="service-manage-table service-manage-list-table--row48-flex"
        border={false}
        pagination={false}
        rowKey={(row: AgentUsageRow) => row.agent.id}
        noDataElement={LIST_TABLE_NO_DATA_ELEMENT}
        data={rows}
        columns={[
          {
            title: "名称",
            render: (_: unknown, row: AgentUsageRow) => (
              <AgentNameLink agent={row.agent} />
            ),
          },
          { title: "类型", width: 168, render: (_: unknown, row: AgentUsageRow) => <AgentKindBadge agent={row.agent} /> },
          {
            title: "状态",
            width: 100,
            render: (_: unknown, row: AgentUsageRow) => (
              <AgentHealthDot health={row.agent.health} />
            ),
          },
          { title: "会话数", width: 100, render: (_: unknown, row: AgentUsageRow) => row.sessions.toLocaleString("zh-CN") },
          { title: "Token", width: 110, render: (_: unknown, row: AgentUsageRow) => formatCompact(row.tokens) },
          { title: "失败率", width: 90, render: (_: unknown, row: AgentUsageRow) => formatPercent(row.failRate) },
        ]}
      />
    </SectionCard>
  );
}

function RecentAgents() {
  return (
    <SectionCard title="最近编辑" className="min-w-0">
      <ul>
        {recentAgents.map((agent) => (
          <li key={agent.id} className="border-t border-[color:var(--color-border-1)] py-2 first:border-t-0 first:pt-0 last:pb-0">
            <AgentNameLink agent={agent} />
            <div className="truncate text-[12px] leading-[18px] text-[color:var(--color-text-3)]">
              {agent.updatedBy} · {agent.updatedAt.slice(5)}
            </div>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}

function QuickStart() {
  return (
    <SectionCard title="快速开始">
      <div className="grid grid-cols-4 gap-4">
        {QUICK_START.map((entry) => (
          <EntryCard key={entry.title} {...entry} />
        ))}
      </div>
    </SectionCard>
  );
}

export function OverviewPage() {
  const router = useRouter();
  const workspace = useCurrentWorkspace();
  const [range, setRange] = useState<OverviewRange>("7d");

  return (
    <div className="flex min-h-full min-w-[1000px] flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader
        title="首页"
        extra={
          <Button type="secondary" icon={<IconSettings />} onClick={() => router.push("/overview/run-config")}>
            运行配置
          </Button>
        }
      />
      <div className="flex flex-1 flex-col gap-4 p-6">
        <QuickStart />
        {workspace.isNew ? null : (
          <>
            <TodoList />
            <RunSummary range={range} onRangeChange={setRange} />
            <UsageTrends range={range} />
            <div className="grid shrink-0 grid-cols-[minmax(0,1fr)_280px] gap-4">
              <AgentRanking range={range} />
              <RecentAgents />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
