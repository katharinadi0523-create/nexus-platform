"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Link as ArcoLink, Table, type TableColumnProps } from "@arco-design/web-react";
import { computeRunMetrics, evaluateRunCase, useEvaluationState, type EvaluatedCaseSummary } from "@/components/agentos/evaluation/store";
import { formatCount } from "@/components/agentos/operations/parts";
import { DataTable } from "@/components/agentos/shared/data-table";
import { FieldList } from "@/components/agentos/shared/field-list";
import { MetricRow, SectionCard } from "@/components/agentos/shared/section-card";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { TableColumnFilterTitle } from "@/components/aiux/components/TableColumnFilterTitle";
import { formatPercent } from "@/lib/agentos/format";
import { summarizeSkillRun, type DimensionResult } from "@/lib/agentos/skill-evaluation-store";
import type { CompareOutcome } from "@/lib/mock/agentos/evaluation";
import { NO_SKILL, type SkillCaseResult, type SkillEvalRun } from "@/lib/mock/agentos/skill-evaluation";
import { SkillCaseDrawer } from "./skill-case-drawer";

const OUTCOME: Record<CompareOutcome, { label: string; color: string }> = {
  better: { label: "变好", color: STATUS_DOT_COLOR.success },
  worse: { label: "变差", color: STATUS_DOT_COLOR.failed },
  same: { label: "持平", color: STATUS_DOT_COLOR.stopped },
};

const OUTCOME_OPTIONS = (Object.keys(OUTCOME) as CompareOutcome[]).map((value) => ({ value, label: OUTCOME[value].label }));

function Change({ value, unit, better }: { value: number; unit: string; better: "higher" | "lower" }) {
  const text = Math.abs(value).toFixed(1);
  if (text === "0.0") return <span className="text-[color:var(--color-text-3)]">持平</span>;
  const good = value > 0 === (better === "higher");
  return (
    <span className={good ? "text-[color:rgb(var(--success-6))]" : "text-[color:rgb(var(--danger-6))]"}>
      {value > 0 ? "+" : "−"}
      {text}
      {unit}
    </span>
  );
}

interface CaseRow {
  result: SkillCaseResult;
  summary: EvaluatedCaseSummary;
}

export function SkillRunReport({ run }: { run: SkillEvalRun }) {
  const { datasets, graders } = useEvaluationState();
  const [outcome, setOutcome] = useState<string | null>(null);
  const [activeCaseId, setActiveCaseId] = useState<string>();

  const summary = useMemo(() => summarizeSkillRun(run), [run]);
  const metrics = useMemo(() => computeRunMetrics(run, graders), [run, graders]);
  const rows = useMemo<CaseRow[]>(() => {
    const gradersById = Object.fromEntries(graders.map((item) => [item.id, item]));
    return run.caseResults.map((result) => ({ result, summary: evaluateRunCase(result, gradersById) }));
  }, [run, graders]);

  const dataset = datasets.find((item) => item.id === run.datasetId);
  const compare = run.compareVersion;
  const { current, baseline, scoreChange } = summary;
  const versus = (value: string) => (compare ? `${compare}：${value}` : undefined);

  const dimensionColumns: TableColumnProps<DimensionResult>[] = [
    {
      title: "维度",
      width: 220,
      render: (_: unknown, row: DimensionResult) => (
        <span className="block py-2">
          <span className="block text-[color:var(--color-text-1)]">{row.dimension.label}</span>
          <span className="block text-[12px] leading-[18px] text-[color:var(--color-text-3)]">{row.dimension.description}</span>
        </span>
      ),
    },
    {
      title: "得分",
      width: 200,
      render: (_: unknown, row: DimensionResult) => (
        <span className="flex items-center gap-3">
          <span aria-hidden className="h-2 w-[104px] shrink-0 rounded-[4px] bg-[color:var(--color-fill-2)]">
            <span className="block h-full rounded-[4px] bg-[#184ff2]" style={{ width: `${row.score}%` }} />
          </span>
          <span className="font-medium tabular-nums">{row.score.toFixed(1)}</span>
        </span>
      ),
    },
    ...(compare
      ? [
          {
            title: compare,
            width: 90,
            render: (_: unknown, row: DimensionResult) => <span className="tabular-nums">{row.baseline?.toFixed(1) ?? "—"}</span>,
          },
          {
            title: "变化",
            width: 90,
            render: (_: unknown, row: DimensionResult) =>
              row.baseline === undefined ? "—" : <Change value={row.score - row.baseline} unit="" better="higher" />,
          },
        ]
      : []),
    {
      title: "扣分原因",
      render: (_: unknown, row: DimensionResult) =>
        row.reason ? `${row.reason.replace(/。$/, "")}（${row.failedCount} 次）` : <span className="text-[color:var(--color-text-3)]">没有扣分</span>,
    },
  ];

  const caseColumns: TableColumnProps<CaseRow>[] = [
    {
      title: "用例",
      width: 240,
      render: (_: unknown, row: CaseRow) => (
        <button
          type="button"
          title={row.result.caseTitle}
          onClick={() => setActiveCaseId(row.result.caseId)}
          className="block max-w-full cursor-pointer truncate border-0 bg-transparent p-0 text-left text-[14px] font-semibold text-[color:var(--color-text-1)] hover:text-[color:rgb(var(--primary-6))]"
        >
          {row.result.caseTitle}
        </button>
      ),
    },
    {
      title: "结果",
      width: 170,
      render: (_: unknown, row: CaseRow) => (
        <ListTableStatusDot
          color={row.summary.passed ? STATUS_DOT_COLOR.success : STATUS_DOT_COLOR.failed}
          label={`${row.summary.passed ? "通过" : "不通过"}（${row.summary.passedTrialCount}/${row.result.trials.length} 次）`}
        />
      ),
    },
    ...(compare
      ? [
          {
            title: <TableColumnFilterTitle title={`和${compare === NO_SKILL ? "" : " "}${compare}相比`} options={OUTCOME_OPTIONS} value={outcome} onChange={setOutcome} />,
            width: 160,
            render: (_: unknown, row: CaseRow) => {
              const meta = row.summary.compareOutcome ? OUTCOME[row.summary.compareOutcome] : undefined;
              return meta ? <ListTableStatusDot color={meta.color} label={meta.label} /> : "—";
            },
          },
        ]
      : []),
    { title: "耗时", width: 100, render: (_: unknown, row: CaseRow) => <span className="tabular-nums">{(row.summary.avgDurationMs / 1000).toFixed(1)} 秒</span> },
    { title: "Token", width: 100, render: (_: unknown, row: CaseRow) => <span className="tabular-nums">{formatCount(row.summary.avgTokens)}</span> },
    { title: "操作", width: 100, fixed: "right", render: (_: unknown, row: CaseRow) => <ArcoLink onClick={() => setActiveCaseId(row.result.caseId)}>查看过程</ArcoLink> },
  ];

  return (
    <>
      <SectionCard title="评测信息">
        <FieldList
          columns={3}
          fields={[
            { label: "评测版本", value: run.version },
            { label: "对照", value: compare ?? "不对照" },
            {
              label: "评测集",
              value: dataset ? (
                <Link href={`/agent-evaluation/datasets/${dataset.id}`} className="text-[color:rgb(var(--primary-6))]">
                  {dataset.name}
                </Link>
              ) : (
                "已删除"
              ),
            },
            { label: "执行模型", value: run.model },
            { label: "每条运行次数", value: `${run.runsPerCase} 次` },
            { label: "完成时间", value: `${run.completedAt}（${run.creator}）` },
          ]}
        />
      </SectionCard>

      <SectionCard title="总体结果">
        <MetricRow
          metrics={[
            {
              label: "综合得分",
              value: current.score.toFixed(1),
              note: scoreChange === undefined ? "各维度平均，满分 100" : <>和 {compare} 比 <Change value={scoreChange} unit=" 分" better="higher" /></>,
            },
            {
              label: "用例通过率",
              value: formatPercent(metrics.passRate, 0),
              note: metrics.baseline ? versus(formatPercent(metrics.baseline.passRate, 0)) : undefined,
            },
            { label: "平均耗时", value: `${current.seconds.toFixed(1)} 秒`, note: baseline ? versus(`${baseline.seconds.toFixed(1)} 秒`) : undefined },
            { label: "平均 Token", value: formatCount(current.tokens), note: baseline ? versus(formatCount(baseline.tokens)) : undefined },
            { label: "平均步数", value: current.steps.toFixed(1), note: baseline ? versus(baseline.steps.toFixed(1)) : undefined },
            { label: "步骤出错率", value: formatPercent(current.stepErrorRate), note: baseline ? versus(formatPercent(baseline.stepErrorRate)) : undefined },
          ]}
        />
      </SectionCard>

      <SectionCard
        title="分维度得分"
        description={`得分是评分器判通过的比例。${compare === NO_SKILL && run.dimensionKeys.includes("follow") ? "不用技能时没有“按技能执行”这一项，比较总分时不计入。" : ""}`}
      >
        <Table<DimensionResult>
          className="service-manage-table"
          border={false}
          pagination={false}
          rowKey={(row) => row.dimension.key}
          columns={dimensionColumns}
          data={summary.dimensions}
          scroll={{ x: 820 }}
        />
      </SectionCard>

      <SectionCard
        title="用例结果"
        description={compare ? `变好 ${metrics.compareCounts.better} 条，变差 ${metrics.compareCounts.worse} 条，持平 ${metrics.compareCounts.same} 条。` : undefined}
      >
        <DataTable<CaseRow>
          rows={outcome ? rows.filter((row) => row.summary.compareOutcome === outcome) : rows}
          columns={caseColumns}
          rowKey={(row) => row.result.caseId}
          searchPlaceholder="搜索用例名称"
          searchText={(row) => row.result.caseTitle}
          scrollX={870}
        />
      </SectionCard>

      <SkillCaseDrawer run={run} graders={graders} result={run.caseResults.find((item) => item.caseId === activeCaseId)} onClose={() => setActiveCaseId(undefined)} />
    </>
  );
}
