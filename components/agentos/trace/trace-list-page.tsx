"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Link as ArcoLink, Select, Tooltip, type TableColumnProps } from "@arco-design/web-react";
import { IconCopy } from "@arco-design/web-react/icon";
import { AddToDatasetModal } from "@/components/agentos/evaluation/add-to-dataset-modal";
import { evaluationActions } from "@/components/agentos/evaluation/store";
import { DataTable } from "@/components/agentos/shared/data-table";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { LIST_TABLE_NAME_LINK_CLASSNAME } from "@/components/aiux/patterns/listTableNameLink";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { useRunLog } from "@/lib/agentos/run-log";
import { agentRecords } from "@/lib/mock/agentos/agents";
import {
  collectTraces,
  parseTraceClock,
  TRACE_NOW,
  TRACE_SOURCES,
  TRACE_STATUS_LABEL,
  type TraceRecord,
  type TraceSource,
  type TraceStatus,
} from "@/lib/mock/agentos/traces";
import { formatDurationMs, shortTraceId } from "./format";
import { currentListHref, useQueryState } from "./query-state";

const RANGE_OPTIONS = [
  { value: "1", label: "近 1 天" },
  { value: "3", label: "近 3 天" },
  { value: "7", label: "近 7 天" },
  { value: "30", label: "近 30 天" },
];

const DAY_MS = 86_400_000;

function inTimeRange(trace: TraceRecord, days: number) {
  const start = parseTraceClock(trace.startTime);
  const now = parseTraceClock(TRACE_NOW);
  if (start > now) return true;
  return start >= now - days * DAY_MS;
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    globalMessage.ok("复制");
  } catch {
    globalMessage.fail("复制");
  }
}

function EllipsisText({ text }: { text: string }) {
  return (
    <div className="w-full min-w-0 overflow-hidden">
      <TableEllipsisCell tooltip={text}>{text}</TableEllipsisCell>
    </div>
  );
}

export function TraceListPage() {
  const router = useRouter();
  const { params, setQuery } = useQueryState();
  const runs = useRunLog();
  const traces = useMemo(() => collectTraces(runs), [runs]);
  const [adding, setAdding] = useState<TraceRecord | null>(null);

  const range = RANGE_OPTIONS.some((item) => item.value === params.get("range")) ? (params.get("range") as string) : "7";
  const status = params.get("status") === "failed" || params.get("status") === "success" ? (params.get("status") as TraceStatus) : undefined;
  const agent = params.get("agent") ?? undefined;
  const source = TRACE_SOURCES.includes(params.get("source") as TraceSource) ? (params.get("source") as TraceSource) : undefined;
  const keyword = params.get("q") ?? "";

  const rows = useMemo(
    () =>
      traces.filter(
        (trace) =>
          inTimeRange(trace, Number(range)) &&
          (!status || trace.status === status) &&
          (!agent || trace.agentName === agent) &&
          (!source || trace.source === source)
      ),
    [traces, range, status, agent, source]
  );

  const openDetail = (trace: TraceRecord) => {
    const from = encodeURIComponent(currentListHref());
    router.push(`/trace/${trace.id}?from=${from}`);
  };

  const columns: TableColumnProps<TraceRecord>[] = [
    {
      title: "链路 ID",
      width: 152,
      render: (_, trace) => (
        <span className="flex min-w-0 items-center gap-1">
          <Tooltip content={trace.id}>
            <span className="min-w-0">
              <Link
                href={`/trace/${trace.id}`}
                className={`${LIST_TABLE_NAME_LINK_CLASSNAME} font-mono`}
                onClick={(event) => {
                  event.preventDefault();
                  openDetail(trace);
                }}
              >
                {shortTraceId(trace.id)}
              </Link>
            </span>
          </Tooltip>
          <Tooltip content="复制链路 ID">
            <span className="inline-flex shrink-0">
              <Button
                type="text"
                size="mini"
                icon={<IconCopy />}
                aria-label="复制链路 ID"
                className="!h-[22px] !w-[22px] shrink-0"
                onClick={(event) => {
                  event.stopPropagation();
                  void copyText(trace.id);
                }}
              />
            </span>
          </Tooltip>
        </span>
      ),
    },
    {
      title: "状态",
      width: 72,
      render: (_, trace) => (
        <ListTableStatusDot
          color={trace.status === "success" ? STATUS_DOT_COLOR.success : STATUS_DOT_COLOR.failed}
          label={TRACE_STATUS_LABEL[trace.status]}
        />
      ),
    },
    {
      title: "智能体",
      width: 128,
      ellipsis: true,
      render: (_, trace) => <EllipsisText text={trace.agentName} />,
    },
    {
      title: "输入",
      width: 148,
      ellipsis: true,
      render: (_, trace) => <EllipsisText text={trace.input} />,
    },
    {
      title: "输出",
      width: 148,
      ellipsis: true,
      render: (_, trace) => (trace.output ? <EllipsisText text={trace.output} /> : "—"),
    },
    { title: "Token", width: 72, render: (_, trace) => trace.tokens.toLocaleString("zh-CN") },
    {
      title: "总耗时",
      width: 84,
      render: (_, trace) => <span className="whitespace-nowrap">{formatDurationMs(trace.durationMs)}</span>,
    },
    {
      title: "开始时间",
      width: 180,
      render: (_, trace) => <span className="whitespace-nowrap">{trace.startTime}</span>,
    },
    {
      title: "首字耗时",
      width: 88,
      render: (_, trace) => (
        <span className="whitespace-nowrap">{trace.firstTokenMs === null ? "—" : formatDurationMs(trace.firstTokenMs)}</span>
      ),
    },
    {
      title: "操作",
      width: 156,
      fixed: "right",
      render: (_, trace) => (
        <span className="service-manage-actions inline-flex items-center gap-3">
          <ArcoLink onClick={() => openDetail(trace)}>查看详情</ArcoLink>
          <ArcoLink onClick={() => setAdding(trace)}>加入评测集</ArcoLink>
        </span>
      ),
    },
  ];

  return (
    <div className="flex min-h-full min-w-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader title="链路追踪" />
      <div className="p-6">
        <DataTable<TraceRecord>
          rows={rows}
          rowKey={(trace) => trace.id}
          searchPlaceholder="搜索链路 ID、输入、输出或智能体"
          searchText={(trace) => `${trace.id} ${trace.input} ${trace.output} ${trace.agentName}`}
          initialKeyword={keyword}
          onKeywordChange={(value) => setQuery({ q: value })}
          scrollX={1228}
          filters={
            <>
              <label htmlFor="trace-filter-range" className="sr-only">
                时间范围
              </label>
              <Select
                id="trace-filter-range"
                value={range}
                onChange={(value: string) => setQuery({ range: value === "7" ? undefined : value })}
                options={RANGE_OPTIONS}
                style={{ width: 120 }}
                aria-label="时间范围"
              />
              <label htmlFor="trace-filter-status" className="sr-only">
                状态
              </label>
              <Select
                id="trace-filter-status"
                placeholder="全部状态"
                allowClear
                value={status}
                onChange={(value: TraceStatus | undefined) => setQuery({ status: value })}
                options={[
                  { value: "success", label: "成功" },
                  { value: "failed", label: "失败" },
                ]}
                style={{ width: 120 }}
                aria-label="状态"
              />
              <label htmlFor="trace-filter-agent" className="sr-only">
                智能体
              </label>
              <Select
                id="trace-filter-agent"
                placeholder="全部智能体"
                allowClear
                showSearch
                value={agent}
                onChange={(value: string | undefined) => setQuery({ agent: value })}
                options={agentRecords.map((item) => ({ value: item.name, label: item.name }))}
                style={{ width: 184 }}
                aria-label="智能体"
              />
              <label htmlFor="trace-filter-source" className="sr-only">
                来源
              </label>
              <Select
                id="trace-filter-source"
                placeholder="全部来源"
                allowClear
                value={source}
                onChange={(value: TraceSource | undefined) => setQuery({ source: value })}
                options={TRACE_SOURCES.map((item) => ({ value: item, label: item }))}
                style={{ width: 120 }}
                aria-label="来源"
              />
            </>
          }
          columns={columns}
        />
      </div>
      <AddToDatasetModal
        session={adding && { title: adding.input, note: `${adding.agentName} · ${adding.startTime}` }}
        onClose={() => setAdding(null)}
        onConfirm={(datasetId) => {
          if (!adding) return;
          evaluationActions.addTraceToDataset(datasetId, adding.input);
          globalMessage.ok("加入");
        }}
      />
    </div>
  );
}
