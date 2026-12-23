"use client";

import Link from "next/link";
import { computeRunMetrics, useEvaluationState, type EvaluationState } from "@/components/agentos/evaluation/store";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { formatPercent } from "@/lib/agentos/format";

export interface VersionEvaluation {
  runId?: string;
  label: string;
  color: string;
  /** 评测设置了“未达标不允许发布” */
  blocked: boolean;
}

/** 这个版本最近一次评测的结论。 */
export function findEvaluation({ runs, graders }: EvaluationState, agentId: string, version: string): VersionEvaluation {
  const run = runs.find((item) => item.agentId === agentId && item.version === version);
  if (!run) return { label: "没有评测", color: STATUS_DOT_COLOR.stopped, blocked: false };
  if (run.status === "running") return { runId: run.id, label: "评测中", color: STATUS_DOT_COLOR.processing, blocked: false };
  if (run.status === "failed") return { runId: run.id, label: "评测失败", color: STATUS_DOT_COLOR.failed, blocked: false };

  const rate = `通过率 ${formatPercent(computeRunMetrics(run, graders).passRate, 0)}`;
  return run.status === "unmet"
    ? { runId: run.id, label: `未达标，${rate}`, color: STATUS_DOT_COLOR.warning, blocked: run.releaseGate.onFail === "block" }
    : { runId: run.id, label: rate, color: STATUS_DOT_COLOR.success, blocked: false };
}

export function VersionEvaluationDot({ agentId, version }: { agentId: string; version: string }) {
  const evaluation = findEvaluation(useEvaluationState(), agentId, version);
  const dot = <ListTableStatusDot color={evaluation.color} label={evaluation.label} />;
  return evaluation.runId ? (
    <Link href={`/agent-evaluation/runs/${evaluation.runId}`} className="inline-flex max-w-full no-underline hover:opacity-80">
      {dot}
    </Link>
  ) : (
    dot
  );
}
