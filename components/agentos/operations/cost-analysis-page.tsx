"use client";

import { useMemo, useState, type ReactElement, type ReactNode } from "react";
import Link from "next/link";
import {
  Button,
  Modal,
  Radio,
  Select,
  Table,
  type TableColumnProps,
} from "@arco-design/web-react";
import { DataTable } from "@/components/agentos/shared/data-table";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { TrendChart, type TrendSeries } from "@/components/agentos/shared/trend-chart";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { useCurrentWorkspace } from "@/components/layout/workspace-store";
import { useAgents } from "@/lib/agentos/agent-store";
import { formatCompact, formatPercent } from "@/lib/agentos/format";
import {
  COST_TYPES,
  costlyTasks,
  DAY_LABELS,
  groupUsage,
  MODEL_PRICES,
  queryUsage,
  rangeWindows,
  SANDBOX_PRICE_PER_HOUR,
  SOURCE_OPTIONS,
  sourceName,
  splitByDay,
  STORAGE_PRICE_PER_GB_DAY,
  sumUsage,
  type CostlyTask,
  type UsageFilter,
  type UsageRecord,
  type UsageTotals,
} from "@/lib/mock/agentos/operations";
import { SPACE_USERS } from "@/lib/mock/agentos/usage";
import { changeText, DrillName, formatMoney, formatUnitMoney, MetricSelector, RangeSwitch, readRange, TEXT_LINK_CLASS } from "./parts";
import { readList, useQueryState } from "./use-query-state";

type MetricKey = "cost" | "tokens" | "average";
type Dimension = "agent" | "key" | "model" | "user";

const DIMENSIONS: Record<Dimension, { label: string; column: string; search: string; empty: string; keyOf: (record: UsageRecord) => string | undefined }> = {
  agent: { label: "按智能体", column: "智能体", search: "搜索智能体名称", empty: "未归属", keyOf: (record) => record.agentId },
  key: { label: "按 API Key", column: "来源", search: "搜索 API Key 名称", empty: "存储，不分来源", keyOf: (record) => record.source },
  model: { label: "按模型", column: "模型", search: "搜索模型名称", empty: "沙箱和存储，不分模型", keyOf: (record) => record.model },
  user: { label: "按使用人", column: "使用人", search: "搜索使用人", empty: "API Key 调用和存储，不分使用人", keyOf: (record) => record.user },
};

const PARAM_OF: Record<Dimension, string> = { agent: "agent", key: "key", model: "model", user: "user" };

interface CostRow {
  id: string;
  /** 归不到这个维度的费用没有 key，不能下钻 */
  key?: string;
  name: string;
  totals: UsageTotals;
  previousCost: number;
  share: number;
}

const averageCost = (totals: UsageTotals) => (totals.sessions > 0 ? totals.cost / totals.sessions : 0);

function PriceModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <Modal title="计费口径" visible={visible} onCancel={onClose} footer={null} style={{ width: 600 }}>
      <Table
        className="service-manage-table service-manage-list-table--row48-flex"
        border={false}
        pagination={false}
        rowKey="id"
        data={MODEL_PRICES}
        columns={[
          { title: "模型", dataIndex: "id" },
          { title: "输入单价", dataIndex: "input", width: 180 },
          { title: "输出单价", dataIndex: "output", width: 180 },
        ]}
      />
      <ul className="mt-4 flex flex-col gap-1 text-[14px] leading-[22px] text-[color:var(--color-text-2)]">
        <li>模型单价的单位是元 / 百万 Token。</li>
        <li>沙箱：{SANDBOX_PRICE_PER_HOUR} 元 / 小时，按实际运行时长计算。</li>
        <li>存储：{STORAGE_PRICE_PER_GB_DAY} 元 / GB / 天，只能归到智能体，不分来源、模型和使用人。</li>
        <li>外部接入的智能体只计算经过平台的模型调用。</li>
        <li>以上都是示例单价。</li>
      </ul>
    </Modal>
  );
}

export function CostAnalysisPage() {
  const workspace = useCurrentWorkspace();
  const agents = useAgents();
  const { params, setQuery } = useQueryState();
  const [priceVisible, setPriceVisible] = useState(false);

  const range = readRange(params.get("range"));
  const requestedMetric = params.get("metric");
  const metric: MetricKey = requestedMetric === "tokens" || requestedMetric === "average" ? requestedMetric : "cost";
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

  const rows = useMemo<CostRow[]>(() => {
    const { keyOf, empty } = DIMENSIONS[dimension];
    const previous = groupUsage(data.previousRecords, keyOf);
    return [...groupUsage(data.records, keyOf)]
      .map(([key, records]) => {
        const totals = sumUsage(records);
        return {
          id: key ?? "none",
          key,
          name: key === undefined ? empty : nameOf(dimension, key),
          totals,
          previousCost: sumUsage(previous.get(key) ?? []).cost,
          share: data.totals.cost > 0 ? totals.cost / data.totals.cost : 0,
        };
      })
      .sort((a, b) => Number(a.key === undefined) - Number(b.key === undefined) || b.totals.cost - a.totals.cost);
  }, [data, dimension, nameOf]);

  const trend = useMemo(() => {
    const labels = DAY_LABELS.slice(data.window.start, data.window.end);
    let series: TrendSeries[];
    if (metric === "cost") {
      series = COST_TYPES.filter((type) => data.totals.costByType[type.value] > 0).map((type) => ({
        name: type.label,
        color: type.color,
        type: "bar",
        stack: "cost",
        data: data.days.map((day) => day.costByType[type.value]),
      }));
    } else if (metric === "tokens") {
      series = [
        { name: "输入 Token", color: "#184ff2", type: "bar", stack: "tokens", data: data.days.map((day) => day.inputTokens) },
        { name: "输出 Token", color: "#13a8a8", type: "bar", stack: "tokens", data: data.days.map((day) => day.outputTokens) },
      ];
    } else {
      series = [{ name: "每次会话费用", color: "#184ff2", data: data.days.map(averageCost) }];
    }
    return { labels, series };
  }, [data, metric]);

  if (workspace.isNew) {
    return (
      <div className="flex h-full min-h-0 flex-col bg-[color:var(--color-bg-2)]">
        <PageHeader title="成本分析" />
        <PageLevelEmpty description="这个空间还没有智能体，使用后才有费用" />
      </div>
    );
  }

  const hasFilter = Object.values(filter).some((list) => list.length > 0);
  const { totals, previousTotals } = data;

  const tasks = costlyTasks.filter(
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

  const columns: TableColumnProps<CostRow>[] = [
    {
      title: DIMENSIONS[dimension].column,
      width: 220,
      render: (_: unknown, row: CostRow) =>
        row.key === undefined ? (
          <span className="text-[color:var(--color-text-3)]">{row.name}</span>
        ) : (
          <DrillName onClick={() => drillInto(row.key!)}>{row.name}</DrillName>
        ),
    },
    {
      title: "费用",
      width: 110,
      render: (_: unknown, row: CostRow) => (
        <span className="font-medium text-[color:var(--color-text-1)] tabular-nums">{formatMoney(row.totals.cost)}</span>
      ),
    },
    { title: "占比", width: 80, render: (_: unknown, row: CostRow) => formatPercent(row.share) },
    {
      title: "较上一周期",
      width: 110,
      render: (_: unknown, row: CostRow) => {
        if (row.previousCost <= 0) return "—";
        const ratio = row.totals.cost / row.previousCost - 1;
        return `${ratio > 0 ? "+" : "−"}${formatPercent(Math.abs(ratio))}`;
      },
    },
    ...COST_TYPES.map((type) => ({
      title: `${type.label}费用`,
      width: 110,
      render: (_: unknown, row: CostRow) =>
        row.totals.costByType[type.value] > 0 ? formatMoney(row.totals.costByType[type.value]) : "—",
    })),
    {
      title: "Token",
      width: 110,
      render: (_: unknown, row: CostRow) => (row.totals.tokens > 0 ? formatCompact(Math.round(row.totals.tokens)) : "—"),
    },
    {
      title: "每次会话",
      width: 100,
      render: (_: unknown, row: CostRow) => (row.totals.sessions > 0 ? formatUnitMoney(averageCost(row.totals)) : "—"),
    },
  ];

  const taskColumns: TableColumnProps<CostlyTask>[] = [
    { title: "任务", width: 300, render: (_: unknown, row: CostlyTask) => <TableEllipsisCell tooltip={row.title}>{row.title}</TableEllipsisCell> },
    { title: "智能体", width: 160, render: (_: unknown, row: CostlyTask) => nameOf("agent", row.agentId) },
    { title: "来源", width: 140, render: (_: unknown, row: CostlyTask) => (row.user ? `平台内 · ${row.user}` : sourceName(row.source)) },
    { title: "模型", dataIndex: "model", width: 150 },
    { title: "Token", width: 90, render: (_: unknown, row: CostlyTask) => formatCompact(row.tokens) },
    { title: "模型费用", width: 100, render: (_: unknown, row: CostlyTask) => formatMoney(row.cost) },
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
      <PageHeader
        title="成本分析"
        extra={
          <Button type="secondary" onClick={() => setPriceVisible(true)}>
            计费口径
          </Button>
        }
      />
      <div className="flex flex-1 flex-col gap-4 p-6">
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <RangeSwitch value={range} onChange={(next) => setQuery({ range: next })} />
          {multiSelect("agent", filter.agentIds, "全部智能体", agents)}
          {multiSelect("key", filter.sources, "全部来源和 API Key", SOURCE_OPTIONS)}
          {multiSelect("model", filter.models, "全部模型", MODEL_PRICES.map((item) => ({ id: item.id, name: item.id })))}
          {multiSelect("user", filter.users, "全部使用人", SPACE_USERS.map((name) => ({ id: name, name })))}
          {hasFilter ? (
            <Button type="text" onClick={() => setQuery({ agent: undefined, key: undefined, model: undefined, user: undefined })}>
              清空筛选
            </Button>
          ) : null}
        </div>

        {totals.cost === 0 ? (
          <SectionCard title="费用概况">
            <PageLevelEmpty layout="inline" description="没有符合筛选条件的费用" />
          </SectionCard>
        ) : (
          <>
            <SectionCard
              title="费用概况"
              description={
                filter.models.length > 0
                  ? "筛选了模型，沙箱和存储费用不计入。"
                  : filter.sources.length > 0 || filter.users.length > 0
                    ? "筛选了来源或使用人，存储费用不计入。"
                    : undefined
              }
            >
              <MetricSelector
                value={metric}
                onChange={(key) => setQuery({ metric: key })}
                options={[
                  { key: "cost", label: "总费用", value: formatMoney(totals.cost), note: changeText(totals.cost, previousTotals.cost) },
                  {
                    key: "tokens",
                    label: "Token 用量",
                    value: formatCompact(Math.round(totals.tokens)),
                    note: `输入 ${formatCompact(Math.round(totals.inputTokens))}，输出 ${formatCompact(Math.round(totals.outputTokens))}`,
                  },
                  {
                    key: "average",
                    label: "每次会话费用",
                    value: formatUnitMoney(averageCost(totals)),
                    note: changeText(averageCost(totals), averageCost(previousTotals)),
                  },
                ]}
              />
              <div className="mt-6">
                <TrendChart
                  labels={trend.labels}
                  series={trend.series}
                  formatValue={metric === "tokens" ? formatTokens : metric === "average" ? formatUnitMoney : formatMoney}
                  ariaLabel={{ cost: "每日费用，分模型、沙箱和存储", tokens: "每日 Token 用量，分输入和输出", average: "每日平均每次会话费用" }[metric]}
                  height={260}
                />
              </div>
            </SectionCard>

            <SectionCard
              title="费用明细"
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
              <DataTable<CostRow>
                key={dimension}
                rows={rows}
                columns={columns}
                rowKey={(row) => row.id}
                searchPlaceholder={DIMENSIONS[dimension].search}
                searchText={(row) => row.name}
                scrollX={1060}
              />
            </SectionCard>

            <SectionCard title="费用最高的任务">
              <DataTable<CostlyTask> rows={tasks} columns={taskColumns} rowKey={(row) => row.id} scrollX={1160} />
            </SectionCard>
          </>
        )}
      </div>
      <PriceModal visible={priceVisible} onClose={() => setPriceVisible(false)} />
    </div>
  );
}

const formatTokens = (value: number) => formatCompact(Math.round(value));
