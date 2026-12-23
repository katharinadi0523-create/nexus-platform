"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Link as ArcoLink, Table, type TableColumnProps } from "@arco-design/web-react";
import { BreakdownBars, changeText, EffectLevelDot, formatCount, formatTokens, MetricSelector, RangeSwitch, TEXT_LINK_CLASS } from "@/components/agentos/operations/parts";
import { AgentNameLink } from "@/components/agentos/shared/agent-fields";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { TrendChart } from "@/components/agentos/shared/trend-chart";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { formatPercent } from "@/lib/agentos/format";
import { failRate, ISSUE_STATE_LABEL, skillHealth, skillIssues, useIssueStates, type IssueState } from "@/lib/agentos/skill-insight";
import { findAgent, type AgentRecord } from "@/lib/mock/agentos/agents";
import { DAY_LABELS, rangeWindows, sumEffect, type OperationsRange } from "@/lib/mock/agentos/operations";
import {
  SKILL_FAILURE_REASONS,
  SKILL_RELEASES,
  skillAgentIds,
  skillDays,
  sumSkill,
  UNTRACKED_AGENT_NAMES,
  type SkillCounts,
  type SkillIssue,
} from "@/lib/mock/agentos/skill-usage";
import { SkillIssueDrawer } from "./skill-issue-drawer";

const ISSUE_COLOR: Record<IssueState, string> = {
  open: STATUS_DOT_COLOR.warning,
  resolved: STATUS_DOT_COLOR.success,
  ignored: STATUS_DOT_COLOR.stopped,
};

type MetricKey = "calls" | "failRate" | "seconds" | "tokens";

const perCall = (total: number, counts: SkillCounts) => (counts.calls > 0 ? total / counts.calls : 0);

const METRICS: { key: MetricKey; label: string; value: (counts: SkillCounts) => number; format: (value: number) => string }[] = [
  { key: "calls", label: "调用次数", value: (counts) => counts.calls, format: formatCount },
  { key: "failRate", label: "失败率", value: (counts) => failRate(counts) ?? 0, format: (value) => formatPercent(value) },
  { key: "seconds", label: "平均耗时", value: (counts) => perCall(counts.seconds, counts), format: (value) => `${value.toFixed(1)} 秒` },
  { key: "tokens", label: "平均 Token", value: (counts) => perCall(counts.tokens, counts), format: formatTokens },
];

interface AgentRow {
  agent: AgentRecord;
  counts: SkillCounts;
  sessions: number;
}

export function SkillInsightTab({ skillId, onEditSkill }: { skillId: string; onEditSkill: () => void }) {
  const [range, setRange] = useState<OperationsRange>("30d");
  const [metricKey, setMetricKey] = useState<string>("calls");
  const [activeIssueId, setActiveIssueId] = useState<string>();
  const issueStates = useIssueStates();

  const window = rangeWindows(range).current;
  const agentIds = skillAgentIds(skillId);
  const current = sumSkill(skillId, window);
  const previous = sumSkill(skillId, rangeWindows(range).previous);
  const metric = METRICS.find((item) => item.key === metricKey) ?? METRICS[0];
  const health = skillHealth(skillId);
  const issues = skillIssues(skillId);
  const stateOf = (issue: SkillIssue): IssueState => issueStates[issue.id] ?? "open";
  const activeIssue = issues.find((item) => item.id === activeIssueId);
  const releases = SKILL_RELEASES.filter((item) => item.skillId === skillId && item.day >= window.start);

  const trend = useMemo(() => {
    const { current: days } = rangeWindows(range);
    return {
      labels: DAY_LABELS.slice(days.start, days.end),
      series: [{ name: metric.label, color: "#184ff2", data: skillDays(skillId, days).map(metric.value) }],
    };
  }, [metric, range, skillId]);

  const scopeNote = `${UNTRACKED_AGENT_NAMES.join("、")} 不回传执行步骤，它们的调用不在统计里。`;

  if (agentIds.length === 0) {
    return (
      <div className="p-6">
        <PageLevelEmpty title="还没有智能体调用过" description="技能发布并加到智能体里之后，这里会显示调用情况和发现的问题" />
      </div>
    );
  }

  const rows: AgentRow[] = agentIds
    .flatMap((id) => {
      const agent = findAgent(id);
      return agent ? [{ agent, counts: sumSkill(skillId, window, id), sessions: sumEffect([id], window).sessions }] : [];
    })
    .sort((a, b) => b.counts.calls - a.counts.calls);

  const agentColumns: TableColumnProps<AgentRow>[] = [
    { title: "智能体", width: 180, render: (_: unknown, row: AgentRow) => <AgentNameLink agent={row.agent} /> },
    { title: "调用次数", width: 100, render: (_: unknown, row: AgentRow) => formatCount(row.counts.calls) },
    { title: "每百次会话调用", width: 140, render: (_: unknown, row: AgentRow) => `${formatCount((row.counts.calls / Math.max(1, row.sessions)) * 100)} 次` },
    { title: "失败率", width: 90, render: (_: unknown, row: AgentRow) => formatPercent(failRate(row.counts) ?? 0) },
    { title: "平均耗时", width: 100, render: (_: unknown, row: AgentRow) => `${perCall(row.counts.seconds, row.counts).toFixed(1)} 秒` },
    {
      title: "操作",
      width: 100,
      render: (_: unknown, row: AgentRow) => (
        <Link href={`/trace?q=${encodeURIComponent(row.agent.name)}`} className={TEXT_LINK_CLASS}>
          链路追踪
        </Link>
      ),
    },
  ];

  const issueColumns: TableColumnProps<SkillIssue>[] = [
    {
      title: "问题",
      render: (_: unknown, row: SkillIssue) => (
        <button
          type="button"
          onClick={() => setActiveIssueId(row.id)}
          className="cursor-pointer border-0 bg-transparent p-0 text-left text-[14px] leading-[22px] font-semibold text-[color:var(--color-text-1)] hover:text-[color:rgb(var(--primary-6))]"
        >
          {row.title}
        </button>
      ),
    },
    { title: "近 7 天受影响会话", width: 160, render: (_: unknown, row: SkillIssue) => `${row.sessionCount} 个` },
    { title: "出现版本", width: 90, dataIndex: "version" },
    { title: "最近出现", width: 120, dataIndex: "lastSeen" },
    { title: "状态", width: 100, render: (_: unknown, row: SkillIssue) => <ListTableStatusDot color={ISSUE_COLOR[stateOf(row)]} label={ISSUE_STATE_LABEL[stateOf(row)]} /> },
    { title: "操作", width: 80, render: (_: unknown, row: SkillIssue) => <ArcoLink onClick={() => setActiveIssueId(row.id)}>查看</ArcoLink> },
  ];

  return (
    <div className="flex min-h-full min-w-[900px] flex-col gap-4 p-6">
      <div className="flex shrink-0 items-center gap-4">
        <RangeSwitch value={range} onChange={setRange} />
        <span className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">{scopeNote}</span>
      </div>

      <SectionCard
        title={
          <span className="flex items-center gap-3">
            调用情况
            <EffectLevelDot level={health.level} />
          </span>
        }
        description={
          health.recentRate !== undefined && health.beforeRate !== undefined
            ? `近 7 天失败率 ${formatPercent(health.recentRate)}，之前 21 天是 ${formatPercent(health.beforeRate)}。`
            : undefined
        }
      >
        <MetricSelector
          value={metric.key}
          onChange={setMetricKey}
          options={METRICS.map((item) => ({
            key: item.key,
            label: item.label,
            value: item.format(item.value(current)),
            note: item.key === "failRate" ? `上一周期 ${item.format(item.value(previous))}` : changeText(item.value(current), item.value(previous)),
          }))}
        />
        <div className="mt-6">
          <TrendChart labels={trend.labels} series={trend.series} formatValue={metric.format} ariaLabel={`每日${metric.label}`} height={240} />
        </div>
        {releases.length > 0 ? (
          <p className="mt-3 text-[14px] leading-[22px] text-[color:var(--color-text-2)]">
            {releases.map((item) => `${item.time} 发布 ${item.version}：${item.note}`).join("；")}
          </p>
        ) : null}
      </SectionCard>

      <SectionCard title="发现的问题" description="从失败和被用户改写的会话里归纳，修改前请先核对相关会话。">
        {issues.length > 0 ? (
          <Table<SkillIssue> className="service-manage-table service-manage-list-table--row48-flex" border={false} pagination={false} rowKey="id" columns={issueColumns} data={issues} scroll={{ x: 820 }} />
        ) : (
          <p className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">没有发现重复出现的问题</p>
        )}
      </SectionCard>

      <div className="grid shrink-0 grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-4">
        <SectionCard title="哪些智能体在用" className="min-w-0">
          <Table<AgentRow>
            className="service-manage-table service-manage-list-table--row48-flex"
            border={false}
            pagination={false}
            rowKey={(row) => row.agent.id}
            columns={agentColumns}
            data={rows}
            scroll={{ x: 710 }}
          />
        </SectionCard>
        <SectionCard title="失败原因" className="min-w-0">
          <BreakdownBars
            emptyText="没有失败的调用"
            items={(current.failed > 0 ? SKILL_FAILURE_REASONS[skillId] ?? [] : []).map((item) => ({
              key: item.reason,
              label: item.reason,
              value: item.share,
              text: formatPercent(item.share, 0),
            }))}
          />
        </SectionCard>
      </div>

      <SkillIssueDrawer
        issue={activeIssue}
        state={activeIssue ? stateOf(activeIssue) : "open"}
        onClose={() => setActiveIssueId(undefined)}
        onEditSkill={() => {
          setActiveIssueId(undefined);
          onEditSkill();
        }}
      />
    </div>
  );
}
