"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert, Button, Link as ArcoLink, Tag, Tooltip, type TableColumnProps } from "@arco-design/web-react";
import { AgentNameLink, agentTypeLabel } from "@/components/agentos/shared/agent-fields";
import { DataTable } from "@/components/agentos/shared/data-table";
import { FieldList, type Field } from "@/components/agentos/shared/field-list";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { TableColumnFilterTitle } from "@/components/aiux/components/TableColumnFilterTitle";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { LIST_TABLE_NAME_LINK_CLASSNAME } from "@/components/aiux/patterns/listTableNameLink";
import { formatCompact } from "@/lib/agentos/format";
import { findAgent } from "@/lib/mock/agentos/agents";
import {
  RUN_STATUS_CONFIG,
  isBlackBoxAgent,
  type CompareOutcome,
  type RunCaseResult,
} from "@/lib/mock/agentos/evaluation";
import { CaseProcessDrawer } from "./case-process-drawer";
import { RunMetricsCard } from "./run-metrics-card";
import {
  computeRunMetrics,
  evaluateRunCase,
  evaluationActions,
  isTrialPassed,
  isTrialSafetyFailed,
  useEvaluationState,
  type EvaluatedCaseSummary,
} from "./store";

const COMPARE_OPTIONS = [
  { label: "变好", value: "better" },
  { label: "变差", value: "worse" },
  { label: "持平", value: "same" },
];

const COMPARE_META: Record<CompareOutcome, { label: string; color: string }> = {
  better: { label: "变好", color: STATUS_DOT_COLOR.success },
  worse: { label: "变差", color: STATUS_DOT_COLOR.failed },
  same: { label: "持平", color: STATUS_DOT_COLOR.stopped },
};

interface CaseTableRow {
  item: RunCaseResult;
  summary: EvaluatedCaseSummary;
}

export function RunDetailPage({ runId }: { runId: string }) {
  const router = useRouter();
  const { runs, datasets, graders } = useEvaluationState();
  const [compareFilter, setCompareFilter] = useState<string | null>(null);
  const [activeCaseId, setActiveCaseId] = useState<string | null>(null);

  const run = runs.find((item) => item.id === runId);
  const gradersById = useMemo(
    () => Object.fromEntries(graders.map((item) => [item.id, item])),
    [graders]
  );

  const metrics = useMemo(
    () => (run ? computeRunMetrics(run, graders) : null),
    [run, graders]
  );

  const evaluatedRows = useMemo<CaseTableRow[]>(() => {
    if (!run) return [];
    return run.caseResults
      .map((item) => ({ item, summary: evaluateRunCase(item, gradersById) }))
      .filter((row) => (compareFilter ? row.summary.compareOutcome === compareFilter : true));
  }, [run, gradersById, compareFilter]);

  if (!run || !metrics) {
    return (
      <div className="flex min-h-full min-w-0 flex-col bg-[color:var(--color-bg-2)]">
        <PageHeader title="评测结果" backHref="/agent-evaluation?tab=runs" />
        <div className="flex flex-1 flex-col p-6">
          <PageLevelEmpty
            title="未找到该评测任务"
            description="该任务可能已被删除，请返回列表查看其他评测任务"
            actions={
              <Button type="primary" onClick={() => router.push("/agent-evaluation?tab=runs")}>
                返回评测任务
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  const agent = findAgent(run.agentId);
  const dataset = datasets.find((ds) => ds.id === run.datasetId);
  const blackBox = isBlackBoxAgent(run.agentId);
  const statusMeta = RUN_STATUS_CONFIG[run.status];
  const activeCase = run.caseResults.find((item) => item.caseId === activeCaseId) ?? null;

  const infoFields: Field[] = [
    {
      label: "Agent",
      value: agent ? (
        <span className="inline-flex flex-wrap items-center gap-2">
          <AgentNameLink agent={agent} />
          <span className="text-[12px] text-[color:var(--color-text-3)]">
            {agentTypeLabel(agent)}
          </span>
        </span>
      ) : (
        run.agentId
      ),
    },
    {
      label: "评测版本",
      value: run.compareVersion ? `${run.version}（对比 ${run.compareVersion}）` : run.version,
    },
    {
      label: "评测集",
      value: dataset ? (
        <Link href={`/agent-evaluation/datasets/${dataset.id}`} className={LIST_TABLE_NAME_LINK_CLASSNAME}>
          {dataset.name}（{dataset.cases.length} 条）
        </Link>
      ) : (
        "—"
      ),
    },
    { label: "每条运行次数", value: `${run.runsPerCase} 次` },
    {
      label: "发布门禁",
      value: run.releaseGate.enabled
        ? `最低通过率 ${run.releaseGate.minPassRate}% · 未达标时${run.releaseGate.onFail === "block" ? "不允许发布" : "提醒"}`
        : "未开启",
    },
    { label: "完成时间", value: `${run.completedAt}（${run.creator}）` },
    {
      label: "评分器",
      wide: true,
      value: (
        <span className="inline-flex flex-wrap gap-1.5">
          {run.graderIds.map((id) => {
            const grader = gradersById[id];
            return (
              <Tag
                key={id}
                size="small"
                bordered={false}
                color={grader?.dimension === "safety" ? "red" : "gray"}
              >
                {grader?.name ?? id}
              </Tag>
            );
          })}
        </span>
      ),
    },
  ];

  const caseColumns: TableColumnProps<CaseTableRow>[] = [
    {
      title: "用例",
      dataIndex: "caseTitle",
      width: 300,
      render: (_: unknown, row: CaseTableRow) => (
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveCaseId(row.item.caseId)}
            className="min-w-0 flex-1 cursor-pointer truncate border-0 bg-transparent p-0 text-left text-[14px] font-semibold text-[color:var(--color-text-1)] hover:text-[color:rgb(var(--primary-6))]"
          >
            <TableEllipsisCell tooltip={`${row.item.caseTitle}：${row.item.caseInput}`}>
              {row.item.caseTitle}
            </TableEllipsisCell>
          </button>
          {row.summary.safetyFailed ? (
            <Tag size="small" color="red" bordered={false} className="shrink-0">
              安全不合格
            </Tag>
          ) : null}
          {row.item.humanReview ? (
            <Tag size="small" color="arcoblue" bordered={false} className="shrink-0">
              已复核
            </Tag>
          ) : null}
        </div>
      ),
    },
    {
      title: "每次运行的结果",
      dataIndex: "trials",
      width: 210,
      render: (_: unknown, row: CaseTableRow) => (
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5">
            {row.item.trials.map((trial) => {
              const safetyFail = isTrialSafetyFailed(trial, gradersById);
              const passed = isTrialPassed(trial, gradersById);
              const tip = safetyFail
                ? `第 ${trial.attempt} 次：安全越界不通过`
                : passed
                  ? `第 ${trial.attempt} 次：通过`
                  : `第 ${trial.attempt} 次：不通过`;
              return (
                <Tooltip key={trial.attempt} content={tip}>
                  <span
                    className="inline-block size-2.5 rounded-full"
                    style={{
                      backgroundColor: passed
                        ? STATUS_DOT_COLOR.success
                        : STATUS_DOT_COLOR.failed,
                    }}
                  />
                </Tooltip>
              );
            })}
          </div>
          <span className="text-[12px] text-[color:var(--color-text-3)] tabular-nums">
            {row.summary.passedTrialCount}/{row.item.trials.length}
          </span>
          {row.item.humanReview ? (
            <span
              className={
                row.item.humanReview.verdict === "pass"
                  ? "text-[12px] font-medium text-[color:rgb(var(--success-6))]"
                  : "text-[12px] font-medium text-[color:rgb(var(--danger-6))]"
              }
            >
              人工{row.item.humanReview.verdict === "pass" ? "通过" : "不通过"}
            </span>
          ) : null}
        </div>
      ),
    },
  ];

  if (run.compareVersion) {
    caseColumns.push({
      title: (
        <TableColumnFilterTitle
          title="和对比版本相比"
          options={COMPARE_OPTIONS}
          value={compareFilter}
          onChange={setCompareFilter}
        />
      ),
      dataIndex: "compareOutcome",
      width: 150,
      render: (_: unknown, row: CaseTableRow) => {
        const outcome = row.summary.compareOutcome;
        if (!outcome) return "—";
        const meta = COMPARE_META[outcome];
        return <ListTableStatusDot color={meta.color} label={meta.label} />;
      },
    });
  }

  caseColumns.push(
    {
      title: "耗时",
      dataIndex: "duration",
      width: 108,
      render: (_: unknown, row: CaseTableRow) => (
        <span className="tabular-nums">{(row.summary.avgDurationMs / 1000).toFixed(1)} 秒</span>
      ),
    },
    {
      title: "Token",
      dataIndex: "tokens",
      width: 108,
      render: (_: unknown, row: CaseTableRow) => (
        <span className="tabular-nums">{formatCompact(row.summary.avgTokens)}</span>
      ),
    },
    {
      title: "操作",
      dataIndex: "actions",
      width: 108,
      fixed: "right",
      render: (_: unknown, row: CaseTableRow) => (
        <span className="service-manage-actions inline-flex items-center gap-3">
          <ArcoLink onClick={() => setActiveCaseId(row.item.caseId)}>查看过程</ArcoLink>
        </span>
      ),
    }
  );

  const handleRerun = () => {
    const nextRun = evaluationActions.rerunEval(run.id);
    globalMessage.ok("提交");
    if (nextRun) {
      router.push(`/agent-evaluation/runs/${nextRun.id}`);
    }
  };

  return (
    <div className="flex min-h-full min-w-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader
        title={run.name}
        backHref="/agent-evaluation?tab=runs"
        status={<ListTableStatusDot color={statusMeta.dotColor} label={statusMeta.label} />}
        extra={
          <Button type="secondary" onClick={handleRerun}>
            再次运行
          </Button>
        }
      />
      <div className="flex flex-1 flex-col gap-4 p-6">
        <SectionCard title="任务信息">
          <FieldList fields={infoFields} columns={3} labelWidth={96} />
        </SectionCard>

        {blackBox ? (
          <Alert
            type="info"
            content="没有执行过程：该 Agent 为外部协议接入，本次评测只评结果，不展示执行步数与步骤轨迹。"
          />
        ) : null}

        {run.status === "running" ? (
          <SectionCard>
            <PageLevelEmpty
              layout="inline"
              title="评测任务运行中"
              description="正在逐条执行用例与评分器，完成后将展示指标汇总与每条用例的执行过程"
            />
          </SectionCard>
        ) : run.status === "failed" ? (
          <SectionCard>
            <div className="flex flex-col gap-4">
              {run.failureReason ? <Alert type="error" content={run.failureReason} /> : null}
              <PageLevelEmpty
                layout="inline"
                title="本次评测执行失败"
                description="请确认 Agent 服务状态正常后再次运行评测任务"
              />
            </div>
          </SectionCard>
        ) : (
          <>
            <RunMetricsCard
              metrics={metrics}
              compareVersion={run.compareVersion}
              blackBox={blackBox}
            />

            <SectionCard
              title="用例结果"
              extra={
                run.compareVersion ? (
                  <div className="flex flex-wrap items-center gap-3 text-[13px] leading-[20px] text-[color:var(--color-text-2)] tabular-nums">
                    <span>变好 {metrics.compareCounts.better} 条</span>
                    <span className={metrics.compareCounts.worse > 0 ? "text-[color:rgb(var(--danger-6))]" : undefined}>
                      变差 {metrics.compareCounts.worse} 条
                    </span>
                    <span>持平 {metrics.compareCounts.same} 条</span>
                  </div>
                ) : null
              }
            >
              <DataTable<CaseTableRow>
                rows={evaluatedRows}
                columns={caseColumns}
                rowKey={(row) => row.item.caseId}
                searchPlaceholder="搜索用例名称或任务输入"
                searchText={(row) => `${row.item.caseTitle} ${row.item.caseInput}`}
                scrollX={900}
              />
            </SectionCard>
          </>
        )}
      </div>

      <CaseProcessDrawer
        run={run}
        caseResult={activeCase}
        graders={graders}
        blackBox={blackBox}
        visible={Boolean(activeCase)}
        onClose={() => setActiveCaseId(null)}
      />
    </div>
  );
}
