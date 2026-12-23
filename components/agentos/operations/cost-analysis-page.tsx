"use client";

import { useMemo, type ReactElement, type ReactNode } from "react";
import Link from "next/link";
import { Button, Radio, Select, type TableColumnProps } from "@arco-design/web-react";
import { DataTable } from "@/components/agentos/shared/data-table";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { TrendChart, type TrendSeries } from "@/components/agentos/shared/trend-chart";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { useCurrentWorkspace } from "@/components/layout/workspace-store";
import { useAgents } from "@/lib/agentos/agent-store";
import { formatPercent } from "@/lib/agentos/format";
import {
  heavyTasks,
  DAY_LABELS,
  groupUsage,
  MODEL_IDS,
  queryUsage,
  rangeWindows,
  SOURCE_OPTIONS,
  sourceName,
  splitByDay,
  sumUsage,
  type HeavyTask,
  type UsageFilter,
  type UsageRecord,
  type UsageTotals,
} from "@/lib/mock/agentos/operations";
import { SPACE_USERS } from "@/lib/mock/agentos/usage";
import { cn } from "@/lib/utils";
import {
  changeText,
  DrillName,
  formatHours,
  formatStorage,
  formatTokens,
  MetricSelector,
  RangeSwitch,
  readRange,
  TEXT_LINK_CLASS,
} from "./parts";
import { readList, useQueryState } from "./use-query-state";

type MetricKey = "tokens" | "average" | "sandbox" | "storage";
type Dimension = "agent" | "key" | "model" | "user";

const DIMENSIONS: Record<Dimension, { label: string; column: string; search: string; empty: string; keyOf: (record: UsageRecord) => string | undefined }> = {
  agent: { label: "按智能体", column: "智能体", search: "搜索智能体名称", empty: "未归属", keyOf: (record) => record.agentId },
  key: { label: "按 API Key", column: "来源", search: "搜索 API Key 名称", empty: "存储，不分来源", keyOf: (record) => record.source },
  model: { label: "按模型", column: "模型", search: "搜索模型名称", empty: "沙箱和存储，不分模型", keyOf: (record) => record.model },
  user: { label: "按使用人", column: "使用人", search: "搜索使用人", empty: "API Key 调用和存储，不分使用人", keyOf: (record) => record.user },
};

const PARAM_OF: Record<Dimension, string> = { agent: "agent", key: "key", model: "model", user: "user" };

const averageTokens = (totals: UsageTotals) => (totals.sessions > 0 ? totals.tokens / totals.sessions : 0);

const METRICS: Record<MetricKey, { label: string; valueOf: (totals: UsageTotals) => number; format: (value: number) => string }> = {
  tokens: { label: "Token 用量", valueOf: (totals) => totals.tokens, format: formatTokens },
  average: { label: "每次会话 Token", valueOf: averageTokens, format: formatTokens },
  sandbox: { label: "沙箱时长", valueOf: (totals) => totals.sandboxHours, format: formatHours },
  storage: { label: "存储占用", valueOf: (totals) => totals.storageGb, format: formatStorage },
};

const METRIC_KEYS = Object.keys(METRICS) as MetricKey[];

/** 没有用量，或者用量归不到当前维度时显示“—” */
const metricText = (metric: MetricKey, totals: UsageTotals) => {
  const value = METRICS[metric].valueOf(totals);
  return value > 0 ? METRICS[metric].format(value) : "—";
};

interface UsageRow {
  id: string;
  /** 归不到这个维度的用量没有 key，不能下钻 */
  key?: string;
  name: string;
  totals: UsageTotals;
  /** 下面三项都按选中的指标算 */
  value: number;
  previousValue: number;
  share: number;
}

export function CostAnalysisPage() {
  const workspace = useCurrentWorkspace();
  const agents = useAgents();
  const { params, setQuery } = useQueryState();

  const range = readRange(params.get("range"));
  const requestedMetric = params.get("metric");
  const metric: MetricKey = requestedMetric !== null && requestedMetric in METRICS ? (requestedMetric as MetricKey) : "tokens";
  const requestedDimension = params.get("by");
  const dimension: Dimension =
    requestedDimension !== null && requestedDimension in DIMENSIONS ? (requestedDimension as Dimension) : "agent";

  const agentParam = params.get("agent");
  const keyParam = params.get("key");
  const modelParam = params.get("model");
  const userParam = params.get("user");
  const filter = useMemo<Required<UsageFilter>>(
    () => ({
      agentIds: readList(agentParam),
      sources: readList(keyParam),
      models: readList(modelParam),
      users: readList(userParam),
    }),
    [agentParam, keyParam, modelParam, userParam]
  );

  const nameOf = useMemo(() => {
    const names = new Map(agents.map((agent) => [agent.id, agent.name]));
    return (by: Dimension, key: string) => (by === "agent" ? (names.get(key) ?? key) : by === "key" ? sourceName(key) : key);
  }, [agents]);

  const data = useMemo(() => {
    const { current, previous } = rangeWindows(range);
    const records = queryUsage(current, filter);
    const previousRecords = queryUsage(previous, filter);
    return {
      window: current,
      records,
      previousRecords,
      totals: sumUsage(records),
      previousTotals: sumUsage(previousRecords),
      days: splitByDay(current, records).map(sumUsage),
    };
  }, [filter, range]);

  const rows = useMemo<UsageRow[]>(() => {
    const { keyOf, empty } = DIMENSIONS[dimension];
    const { valueOf } = METRICS[metric];
    const total = valueOf(data.totals);
    const previous = groupUsage(data.previousRecords, keyOf);
    return [...groupUsage(data.records, keyOf)]
      .map(([key, records]) => {
        const totals = sumUsage(records);
        const value = valueOf(totals);
        return {
          id: key ?? "none",
          key,
          name: key === undefined ? empty : nameOf(dimension, key),
          totals,
          value,
          previousValue: valueOf(sumUsage(previous.get(key) ?? [])),
          share: total > 0 ? value / total : 0,
        };
      })
      .sort((a, b) => Number(a.key === undefined) - Number(b.key === undefined) || b.value - a.value || b.totals.tokens - a.totals.tokens);
  }, [data, dimension, metric, nameOf]);

  const trend = useMemo(() => {
    const labels = DAY_LABELS.slice(data.window.start, data.window.end);
    const series: TrendSeries[] =
      metric === "tokens"
        ? [
            { name: "输入 Token", color: "#184ff2", type: "bar", stack: "tokens", data: data.days.map((day) => day.inputTokens) },
            { name: "输出 Token", color: "#13a8a8", type: "bar", stack: "tokens", data: data.days.map((day) => day.outputTokens) },
          ]
        : [
            {
              name: METRICS[metric].label,
              color: "#184ff2",
              type: metric === "sandbox" ? "bar" : "line",
              data: data.days.map(METRICS[metric].valueOf),
            },
          ];
    return { labels, series };
  }, [data, metric]);

  if (workspace.isNew) {
    return (
      <div className="flex h-full min-h-0 flex-col bg-[color:var(--color-bg-2)]">
        <PageHeader title="成本分析" />
        <PageLevelEmpty description="这个空间还没有智能体，使用后才有用量" />
      </div>
    );
  }

  const hasFilter = Object.values(filter).some((list) => list.length > 0);
  const { totals, previousTotals } = data;

  const tasks = heavyTasks.filter(
    (task) =>
      task.day >= data.window.start &&
      (filter.agentIds.length === 0 || filter.agentIds.includes(task.agentId)) &&
      (filter.sources.length === 0 || filter.sources.includes(task.source)) &&
      (filter.models.length === 0 || filter.models.includes(task.model)) &&
      (filter.users.length === 0 || (task.user !== undefined && filter.users.includes(task.user)))
  );

  /** 点了某一行就筛出它，接着按还没筛过的维度看 */
  const drillInto = (key: string) => {
    const next = (Object.keys(DIMENSIONS) as Dimension[]).find((item) => item !== dimension && !params.get(PARAM_OF[item]));
    setQuery({ [PARAM_OF[dimension]]: key, by: next ?? dimension }, "push");
  };

  const columns: TableColumnProps<UsageRow>[] = [
    {
      title: DIMENSIONS[dimension].column,
      width: 220,
      render: (_: unknown, row: UsageRow) =>
        row.key === undefined ? (
          <span className="text-[color:var(--color-text-3)]">{row.name}</span>
        ) : (
          <DrillName onClick={() => drillInto(row.key!)}>{row.name}</DrillName>
        ),
    },
    ...METRIC_KEYS.map((key) => ({
      title: METRICS[key].label,
      width: 130,
      render: (_: unknown, row: UsageRow) => (
        <span className={cn("tabular-nums", key === metric && "font-medium text-[color:var(--color-text-1)]")}>
          {metricText(key, row.totals)}
        </span>
      ),
    })),
    // 平均值不能相加，没有占比
    ...(metric === "average"
      ? []
      : [
          {
            title: `${METRICS[metric].label}占比`,
            width: 130,
            render: (_: unknown, row: UsageRow) => (row.value > 0 ? formatPercent(row.share) : "—"),
          },
        ]),
    {
      title: "较上一周期",
      width: 110,
      render: (_: unknown, row: UsageRow) => {
        if (row.value <= 0 || row.previousValue <= 0) return "—";
        const ratio = row.value / row.previousValue - 1;
        return `${ratio > 0 ? "+" : "−"}${formatPercent(Math.abs(ratio))}`;
      },
    },
  ];

  const taskColumns: TableColumnProps<HeavyTask>[] = [
    { title: "任务", width: 300, render: (_: unknown, row: HeavyTask) => <TableEllipsisCell tooltip={row.title}>{row.title}</TableEllipsisCell> },
    { title: "智能体", width: 160, render: (_: unknown, row: HeavyTask) => nameOf("agent", row.agentId) },
    { title: "来源", width: 140, render: (_: unknown, row: HeavyTask) => (row.user ? `平台内 · ${row.user}` : sourceName(row.source)) },
    { title: "模型", dataIndex: "model", width: 150 },
    { title: "Token", width: 90, render: (_: unknown, row: HeavyTask) => formatTokens(row.tokens) },
    { title: "时间", dataIndex: "time", width: 120 },
    {
      title: "操作",
      width: 100,
      render: () => (
        <Link href="/trace" className={TEXT_LINK_CLASS}>
          查看链路
        </Link>
      ),
    },
  ];

  const multiSelect = (param: string, value: string[], placeholder: string, options: { id: string; name: string }[]) => (
    <Select
      mode="multiple"
      allowClear
      maxTagCount={{ count: 1, render: (hidden) => `+${hidden}` }}
      placeholder={placeholder}
      aria-label={placeholder}
      value={value}
      style={{ width: 220 }}
      onChange={(next: string[]) => setQuery({ [param]: next })}
      filterOption={(input, option) =>
        String((option as ReactElement<{ children?: ReactNode }>).props.children).toLowerCase().includes(input.toLowerCase())
      }
    >
      {options.map((option) => (
        <Select.Option key={option.id} value={option.id}>
          {option.name}
        </Select.Option>
      ))}
    </Select>
  );

  return (
    <div className="flex min-h-full min-w-[1000px] flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader title="成本分析" />
      <div className="flex flex-1 flex-col gap-4 p-6">
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <RangeSwitch value={range} onChange={(next) => setQuery({ range: next })} />
          {multiSelect("agent", filter.agentIds, "全部智能体", agents)}
          {multiSelect("key", filter.sources, "全部来源和 API Key", SOURCE_OPTIONS)}
          {multiSelect("model", filter.models, "全部模型", MODEL_IDS.map((id) => ({ id, name: id })))}
          {multiSelect("user", filter.users, "全部使用人", SPACE_USERS.map((name) => ({ id: name, name })))}
          {hasFilter ? (
            <Button type="text" onClick={() => setQuery({ agent: undefined, key: undefined, model: undefined, user: undefined })}>
              清空筛选
            </Button>
          ) : null}
        </div>

        {data.records.length === 0 ? (
          <SectionCard title="用量概况">
            <PageLevelEmpty layout="inline" description="没有符合筛选条件的用量" />
          </SectionCard>
        ) : (
          <>
            <SectionCard
              title="用量概况"
              description={
                filter.models.length > 0
                  ? "筛选了模型，沙箱时长和存储占用不计入。"
                  : filter.sources.length > 0 || filter.users.length > 0
                    ? "筛选了来源或使用人，存储占用不计入。"
                    : "外部接入的智能体只统计经过平台的模型调用，存储占用取最后一天的值。"
              }
            >
              <MetricSelector
                value={metric}
                onChange={(key) => setQuery({ metric: key })}
                options={METRIC_KEYS.map((key) => {
                  const value = METRICS[key].valueOf(totals);
                  return {
                    key,
                    label: METRICS[key].label,
                    value: metricText(key, totals),
                    note: value > 0 ? changeText(value, METRICS[key].valueOf(previousTotals)) : "当前筛选下没有用量",
                  };
                })}
              />
              <div className="mt-6">
                {METRICS[metric].valueOf(totals) > 0 ? (
                  <TrendChart
                    labels={trend.labels}
                    series={trend.series}
                    formatValue={METRICS[metric].format}
                    ariaLabel={`每日${METRICS[metric].label}趋势`}
                    height={260}
                  />
                ) : (
                  <PageLevelEmpty layout="inline" description={`当前筛选下没有${METRICS[metric].label}`} />
                )}
              </div>
            </SectionCard>

            <SectionCard
              title="用量明细"
              extra={
                <Radio.Group
                  type="button"
                  className="yb-radio-button-group"
                  value={dimension}
                  onChange={(next: Dimension) => setQuery({ by: next })}
                >
                  {(Object.keys(DIMENSIONS) as Dimension[]).map((key) => (
                    <Radio key={key} value={key}>
                      {DIMENSIONS[key].label}
                    </Radio>
                  ))}
                </Radio.Group>
              }
            >
              <DataTable<UsageRow>
                key={dimension}
                rows={rows}
                columns={columns}
                rowKey={(row) => row.id}
                searchPlaceholder={DIMENSIONS[dimension].search}
                searchText={(row) => row.name}
                scrollX={1060}
              />
            </SectionCard>

            <SectionCard title="Token 用量最高的任务">
              <DataTable<HeavyTask> rows={tasks} columns={taskColumns} rowKey={(row) => row.id} scrollX={1060} />
            </SectionCard>
          </>
        )}
      </div>
    </div>
  );
}
