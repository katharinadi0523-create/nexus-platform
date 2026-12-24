"use client";

import { createBrowserStore } from "@/lib/agentos/browser-store";
import { formatDateTime } from "@/lib/agentos/format";
import type { CaseTrial, EvalCase } from "@/lib/mock/agentos/evaluation";
import {
  buildSkillCaseResults,
  INITIAL_SKILL_RUNS,
  SKILL_DIMENSIONS,
  type SkillDimension,
  type SkillEvalRun,
} from "@/lib/mock/agentos/skill-evaluation";

interface SkillEvaluationState {
  runs: SkillEvalRun[];
  /** 运行中的任务要用的用例，跑完就清掉 */
  pendingCases: Record<string, EvalCase[]>;
  sequence: number;
}

function finishRun(state: SkillEvaluationState, runId: string): SkillEvaluationState {
  const run = state.runs.find((item) => item.id === runId);
  if (!run || run.status !== "running") return state;
  const { [runId]: cases = [], ...pendingCases } = state.pendingCases;
  const done: SkillEvalRun = {
    ...run,
    status: "completed",
    completedAt: formatDateTime(Date.now()),
    caseResults: buildSkillCaseResults(run, cases),
  };
  return { ...state, pendingCases, runs: state.runs.map((item) => (item.id === runId ? done : item)) };
}

/** 刷新时还没跑完的，直接给出结果。 */
const store = createBrowserStore<SkillEvaluationState>(
  "agentos.skill-evaluation.v2",
  { runs: INITIAL_SKILL_RUNS, pendingCases: {}, sequence: 0 },
  (stored) => stored.runs.filter((run) => run.status === "running").reduce((state, run) => finishRun(state, run.id), stored)
);

export const useSkillEvaluations = store.use;

const RUN_MS = 4000;

export type SkillRunInput = Pick<
  SkillEvalRun,
  "name" | "skillId" | "skillName" | "version" | "compareVersion" | "datasetId" | "dimensionKeys" | "model" | "runsPerCase" | "creator"
>;

export function createSkillRun(input: SkillRunInput, cases: EvalCase[]): string {
  const id = `skill-run-new-${store.get().sequence + 1}`;
  store.set((state) => ({
    sequence: state.sequence + 1,
    pendingCases: { ...state.pendingCases, [id]: cases },
    runs: [{ ...input, id, status: "running", completedAt: "—", caseResults: [] }, ...state.runs],
  }));
  window.setTimeout(() => store.set((state) => finishRun(state, id)), RUN_MS);
  return id;
}

export function deleteSkillRun(id: string) {
  store.set((state) => ({ ...state, runs: state.runs.filter((run) => run.id !== id) }));
}

// ---- 得分 ----

/** 一个维度的得分：评分器判通过的次数 ÷ 总次数。没有评过返回 undefined。 */
export function dimensionScore(dimension: SkillDimension, trials: CaseTrial[]): number | undefined {
  const verdicts = trials.flatMap((trial) => trial.graderVerdicts.filter((item) => dimension.graderIds.includes(item.graderId)));
  if (verdicts.length === 0) return undefined;
  return (verdicts.filter((item) => item.passed).length / verdicts.length) * 100;
}

export interface SideSummary {
  /** 参与对照的各维度平均分 */
  score: number;
  seconds: number;
  tokens: number;
  steps: number;
  stepErrorRate: number;
}

export interface DimensionResult {
  dimension: SkillDimension;
  score: number;
  baseline?: number;
  /** 扣分最多的原因 */
  reason?: string;
  failedCount: number;
}

const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);

function summarize(trials: CaseTrial[], dimensions: SkillDimension[]): SideSummary {
  const steps = trials.flatMap((trial) => trial.steps);
  return {
    score: average(dimensions.map((item) => dimensionScore(item, trials)).filter((value) => value !== undefined)),
    seconds: average(trials.map((trial) => trial.durationMs)) / 1000,
    tokens: average(trials.map((trial) => trial.tokens)),
    steps: average(trials.map((trial) => trial.steps.length)),
    stepErrorRate: steps.filter((step) => step.status !== "ok").length / Math.max(1, steps.length),
  };
}

export interface SkillRunSummary {
  current: SideSummary;
  baseline?: SideSummary;
  /** 双方都能评的维度上的平均分之差。对照组没用技能时，“按技能执行”不参与比较 */
  scoreChange?: number;
  dimensions: DimensionResult[];
}

export function summarizeSkillRun(run: SkillEvalRun): SkillRunSummary {
  const trials = run.caseResults.flatMap((item) => item.trials);
  const baselineTrials = run.caseResults.flatMap((item) => item.baselineTrials ?? []);
  const selected = SKILL_DIMENSIONS.filter((item) => run.dimensionKeys.includes(item.key));

  const dimensions = selected.map((dimension): DimensionResult => {
    const failed = trials.flatMap((trial) => trial.graderVerdicts.filter((item) => dimension.graderIds.includes(item.graderId) && !item.passed));
    return {
      dimension,
      score: dimensionScore(dimension, trials) ?? 0,
      baseline: dimensionScore(dimension, baselineTrials),
      reason: failed[0]?.reason,
      failedCount: failed.length,
    };
  });

  const comparable = dimensions.filter((item) => item.baseline !== undefined);
  return {
    current: summarize(trials, selected),
    baseline: baselineTrials.length > 0 ? summarize(baselineTrials, selected) : undefined,
    scoreChange: comparable.length > 0 ? average(comparable.map((item) => item.score - item.baseline!)) : undefined,
    dimensions,
  };
}

/** 某个技能最近一次跑完的评测。runs 按时间倒序。 */
export function latestSkillRun(runs: SkillEvalRun[], skillId: string) {
  return runs.find((run) => run.skillId === skillId && run.status === "completed");
}
