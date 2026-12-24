"use client";

import { useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Alert, Button, Tooltip } from "@arco-design/web-react";
import { IconCopy } from "@arco-design/web-react/icon";
import { AddToDatasetModal } from "@/components/agentos/evaluation/add-to-dataset-modal";
import { evaluationActions } from "@/components/agentos/evaluation/store";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { LIST_TABLE_NAME_LINK_CLASSNAME } from "@/components/aiux/patterns/listTableNameLink";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { useRunLog } from "@/lib/agentos/run-log";
import { findAgent } from "@/lib/mock/agentos/agents";
import { findStep, findTrace, flattenSteps, TRACE_STATUS_LABEL } from "@/lib/mock/agentos/traces";
import { formatDurationMs, formatTokenPair } from "./format";
import { safeBackHref } from "./query-state";
import { TraceStepPanel } from "./trace-step-panel";
import { TraceWaterfall } from "./trace-waterfall";

const emptySubscribe = () => () => {};

function useClientReady() {
  return useSyncExternalStore(emptySubscribe, () => true, () => false);
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    globalMessage.ok("复制");
  } catch {
    globalMessage.fail("复制");
  }
}

function SummaryItem({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex min-w-0 gap-3">
      <dt className="w-[72px] shrink-0 text-[14px] leading-[22px] text-[color:var(--color-text-3)]">{label}</dt>
      <dd className="min-w-0 flex-1 text-[14px] leading-[22px] text-[color:var(--color-text-1)]">{value}</dd>
    </div>
  );
}

export function TraceDetailPage({ id }: { id: string }) {
  const params = useSearchParams();
  const runs = useRunLog();
  const backHref = safeBackHref(params.get("from"));
  const trace = useMemo(() => findTrace(id, runs), [id, runs]);
  const [adding, setAdding] = useState(false);
  const [selectedId, setSelectedId] = useState<string>();
  const ready = useClientReady();

  if (!trace && !ready) {
    return (
      <div className="flex h-full min-h-0 flex-col bg-[color:var(--color-bg-2)]">
        <PageHeader title="链路追踪" backHref={backHref} />
      </div>
    );
  }

  if (!trace) {
    return (
      <div className="flex h-full min-h-0 flex-col bg-[color:var(--color-bg-2)]">
        <PageHeader title="链路追踪" backHref={backHref} />
        <PageLevelEmpty
          description="没有找到这条链路"
          actions={
            <Link href={backHref}>
              <Button type="primary">返回列表</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const agent = findAgent(trace.agentId);
  const steps = flattenSteps(trace.steps);
  const selected = findStep(trace.steps, selectedId ?? (trace.status === "failed" ? trace.failedStepId : undefined) ?? trace.steps[0]?.id ?? "") ?? trace.steps[0];
  const failed = trace.failedStepId ? findStep(trace.steps, trace.failedStepId) : undefined;
  const title = trace.input.length > 36 ? `${trace.input.slice(0, 36)}…` : trace.input;

  return (
    <div className="flex min-h-full min-w-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader
        title={title}
        backHref={backHref}
        status={
          <ListTableStatusDot
            color={trace.status === "success" ? STATUS_DOT_COLOR.success : STATUS_DOT_COLOR.failed}
            label={TRACE_STATUS_LABEL[trace.status]}
          />
        }
        extra={
          <Button type="secondary" onClick={() => setAdding(true)}>
            加入评测集
          </Button>
        }
      />
      <div className="min-h-0 flex-1 overflow-auto p-6">
        <div className="flex w-full min-w-0 flex-col gap-4">
          {trace.status === "failed" && failed ? (
            <Alert
              type="error"
              content={`停在「${failed.name}」：${trace.failReason ?? failed.error ?? "这一步没有完成"}`}
              action={
                <Button type="text" size="small" onClick={() => setSelectedId(failed.id)}>
                  查看这一步
                </Button>
              }
            />
          ) : null}
          <SectionCard title="概要">
            <dl className="grid grid-cols-1 gap-x-8 gap-y-3 min-[800px]:grid-cols-2 xl:grid-cols-3">
              <SummaryItem
                label="链路 ID"
                value={
                  <span className="flex min-w-0 items-center gap-1">
                    <Tooltip content={trace.id}>
                      <span className="min-w-0 truncate font-mono">{trace.id}</span>
                    </Tooltip>
                    <Button
                      type="text"
                      size="mini"
                      icon={<IconCopy />}
                      aria-label="复制链路 ID"
                      className="!h-[22px] !w-[22px] shrink-0"
                      onClick={() => void copyText(trace.id)}
                    />
                  </span>
                }
              />
              <SummaryItem
                label="智能体"
                value={
                  agent ? (
                    <Link href={agent.href} className={LIST_TABLE_NAME_LINK_CLASSNAME}>
                      {agent.name}
                    </Link>
                  ) : (
                    trace.agentName
                  )
                }
              />
              <SummaryItem label="来源" value={trace.source} />
              <SummaryItem label="使用人" value={trace.user} />
              <SummaryItem label="开始时间" value={<span className="whitespace-nowrap">{trace.startTime}</span>} />
              <SummaryItem label="总耗时" value={formatDurationMs(trace.durationMs)} />
              <SummaryItem label="首字耗时" value={trace.firstTokenMs === null ? "—" : formatDurationMs(trace.firstTokenMs)} />
              <SummaryItem label="Token" value={formatTokenPair(trace.inputTokens, trace.outputTokens)} />
              <SummaryItem label="步骤数" value={String(steps.length)} />
            </dl>
          </SectionCard>
          <div className="grid min-w-0 grid-cols-1 items-start gap-4 min-[1280px]:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.8fr)]">
            <SectionCard title="调用步骤">
              <TraceWaterfall
                steps={trace.steps}
                durationMs={trace.durationMs}
                selectedId={selected.id}
                onSelect={setSelectedId}
              />
            </SectionCard>
            <SectionCard title="步骤详情">
              <TraceStepPanel step={selected} />
            </SectionCard>
          </div>
        </div>
      </div>
      <AddToDatasetModal
        session={adding ? { title: trace.input, note: `${trace.agentName} · ${trace.startTime}` } : null}
        onClose={() => setAdding(false)}
        onConfirm={(datasetId) => {
          evaluationActions.addTraceToDataset(datasetId, trace.input);
          globalMessage.ok("加入");
        }}
      />
    </div>
  );
}
