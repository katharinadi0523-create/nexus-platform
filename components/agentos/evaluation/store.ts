"use client";

import { createBrowserStore } from "@/lib/agentos/browser-store";
import { formatDateTime } from "@/lib/agentos/format";
import {
  INITIAL_DATASETS,
  INITIAL_GRADERS,
  INITIAL_LOW_SCORE_SESSIONS,
  INITIAL_ONLINE_RULES,
  INITIAL_RUNS,
  type DatasetSource,
  type EvalCase,
  type EvalDataset,
  type EvalGrader,
  type EvalRun,
  type LowScoreSession,
  type OnlineRule,
  type TraceSessionCandidate,
} from "@/lib/mock/agentos/evaluation";
import { SKILL_DATASETS, SKILL_GRADERS } from "@/lib/mock/agentos/skill-evaluation";
import { computeRunMetrics } from "./metrics";
import { simulateCaseResults } from "./simulate-run";

export {
  computeRunMetrics,
  evaluateRunCase,
  isTrialPassed,
  isTrialSafetyFailed,
  type EvaluatedCaseSummary,
  type RunMetricSummary,
} from "./metrics";

export interface EvaluationState {
  runs: EvalRun[];
  datasets: EvalDataset[];
  graders: EvalGrader[];
  onlineRules: OnlineRule[];
  lowScoreSessions: LowScoreSession[];
  sequence: number;
  /** 已经补进来的预置内容版本 */
  presetVersion?: number;
}

const PRESET_VERSION = 2;

const INITIAL_STATE: EvaluationState = {
  runs: INITIAL_RUNS,
  datasets: [...INITIAL_DATASETS, ...SKILL_DATASETS],
  graders: [...INITIAL_GRADERS, ...SKILL_GRADERS],
  onlineRules: INITIAL_ONLINE_RULES,
  lowScoreSessions: INITIAL_LOW_SCORE_SESSIONS,
  sequence: 1,
  presetVersion: PRESET_VERSION,
};

/** 以前存下的数据里没有评技能用的评测集和评分器，补一次；之后删掉的不再补回来。 */
function addSkillPresets(state: EvaluationState): EvaluationState {
  if ((state.presetVersion ?? 1) >= PRESET_VERSION) return state;
  return {
    ...state,
    presetVersion: PRESET_VERSION,
    datasets: [...state.datasets, ...SKILL_DATASETS],
    graders: [...state.graders, ...SKILL_GRADERS],
  };
}

const isPending = (run: EvalRun) => run.status === "running" && /^run-(custom|rerun)-/.test(run.id);

/** 通过率没到门槛，或者有安全不合格，就是未达标。 */
function finishRun(state: EvaluationState, runId: string): EvaluationState {
  const run = state.runs.find((item) => item.id === runId);
  if (!run || !isPending(run)) return state;
  const dataset = state.datasets.find((item) => item.id === run.datasetId);
  const done: EvalRun = {
    ...run,
    status: "completed",
    completedAt: formatDateTime(Date.now()),
    caseResults: simulateCaseResults(run, dataset, state.graders, state.runs),
  };
  const { hasResults, passRate, safetyFailCount } = computeRunMetrics(done, state.graders);
  if (hasResults && run.releaseGate.enabled && (safetyFailCount > 0 || passRate * 100 < run.releaseGate.minPassRate)) done.status = "unmet";
  return { ...state, runs: state.runs.map((item) => (item.id === runId ? done : item)) };
}

/** 刷新时还没跑完的，直接给出结果。 */
const store = createBrowserStore<EvaluationState>("agentos.evaluation.v2", INITIAL_STATE, (stored) =>
  stored.runs.filter(isPending).reduce((current, run) => finishRun(current, run.id), addSkillPresets(stored))
);
const updateState = store.set;

const RUN_MS = 5000;

function finishLater(runId: string) {
  window.setTimeout(() => updateState((current) => finishRun(current, runId)), RUN_MS);
}

function nextTimestamp(seq: number): string {
  const minute = Math.min(59, 36 + seq);
  return `2026-12-23 09:${String(minute).padStart(2, "0")}`;
}

export const useEvaluationState = store.use;

export const evaluationActions = {
  createRun(input: {
    name: string;
    agentId: string;
    version: string;
    compareVersion?: string;
    datasetId: string;
    graderIds: string[];
    runsPerCase: number;
    releaseGate: EvalRun["releaseGate"];
  }): EvalRun {
    let created: EvalRun | null = null;
    updateState((prev) => {
      const seq = prev.sequence + 1;
      const run: EvalRun = {
        id: `run-custom-${seq}`,
        name: input.name.trim(),
        agentId: input.agentId,
        version: input.version,
        compareVersion: input.compareVersion || undefined,
        datasetId: input.datasetId,
        graderIds: input.graderIds,
        runsPerCase: input.runsPerCase,
        releaseGate: input.releaseGate,
        status: "running",
        creator: "赵士杰",
        completedAt: "—",
        caseResults: [],
      };
      created = run;
      return { ...prev, sequence: seq, runs: [run, ...prev.runs] };
    });
    finishLater(created!.id);
    return created!;
  },

  rerunEval(runId: string): EvalRun | null {
    let created: EvalRun | null = null;
    updateState((prev) => {
      const source = prev.runs.find((item) => item.id === runId);
      if (!source) return prev;
      const seq = prev.sequence + 1;
      const run: EvalRun = {
        ...source,
        id: `run-rerun-${seq}`,
        name: `${source.name}（重跑 #${seq}）`,
        status: "running",
        completedAt: "—",
        failureReason: undefined,
        caseResults: [],
      };
      created = run;
      return { ...prev, sequence: seq, runs: [run, ...prev.runs] };
    });
    if (created) finishLater((created as EvalRun).id);
    return created;
  },

  deleteRun(runId: string) {
    updateState((prev) => ({
      ...prev,
      runs: prev.runs.filter((item) => item.id !== runId),
    }));
  },

  saveHumanReview(runId: string, caseId: string, review: { verdict: "pass" | "fail"; reason: string }) {
    updateState((prev) => {
      const seq = prev.sequence + 1;
      const reviewedAt = nextTimestamp(seq);
      const runs = prev.runs.map((run) => {
        if (run.id !== runId) return run;
        const caseResults = run.caseResults.map((item) =>
          item.caseId === caseId
            ? {
                ...item,
                humanReview: {
                  verdict: review.verdict,
                  reason: review.reason.trim(),
                  reviewer: "赵士杰",
                  reviewedAt,
                },
              }
            : item
        );
        return { ...run, caseResults };
      });
      return { ...prev, sequence: seq, runs };
    });
  },

  clearHumanReview(runId: string, caseId: string) {
    updateState((prev) => ({
      ...prev,
      runs: prev.runs.map((run) =>
        run.id === runId
          ? {
              ...run,
              caseResults: run.caseResults.map((item) =>
                item.caseId === caseId ? { ...item, humanReview: undefined } : item
              ),
            }
          : run
      ),
    }));
  },

  createDataset(input: { name: string; description: string; source: DatasetSource }) {
    updateState((prev) => {
      const seq = prev.sequence + 1;
      const dataset: EvalDataset = {
        id: `ds-custom-${seq}`,
        name: input.name.trim(),
        description: input.description.trim(),
        source: input.source,
        updatedAt: nextTimestamp(seq),
        cases: [],
      };
      return { ...prev, sequence: seq, datasets: [dataset, ...prev.datasets] };
    });
  },

  deleteDataset(datasetId: string) {
    updateState((prev) => ({
      ...prev,
      datasets: prev.datasets.filter((item) => item.id !== datasetId),
    }));
  },

  saveDatasetCase(datasetId: string, evalCase: Omit<EvalCase, "id">, editCaseId?: string) {
    updateState((prev) => {
      const seq = prev.sequence + 1;
      const updatedAt = nextTimestamp(seq);
      const datasets = prev.datasets.map((ds) => {
        if (ds.id !== datasetId) return ds;
        const cases = editCaseId
          ? ds.cases.map((item) => (item.id === editCaseId ? { ...evalCase, id: editCaseId } : item))
          : [{ ...evalCase, id: `case-${seq}` }, ...ds.cases];
        return { ...ds, updatedAt, cases };
      });
      return { ...prev, sequence: seq, datasets };
    });
  },

  deleteDatasetCase(datasetId: string, caseId: string) {
    updateState((prev) => {
      const seq = prev.sequence + 1;
      return {
        ...prev,
        sequence: seq,
        datasets: prev.datasets.map((ds) =>
          ds.id === datasetId
            ? { ...ds, updatedAt: nextTimestamp(seq), cases: ds.cases.filter((c) => c.id !== caseId) }
            : ds
        ),
      };
    });
  },

  importCasesFromTraces(datasetId: string, traces: TraceSessionCandidate[]) {
    updateState((prev) => {
      let seq = prev.sequence;
      const newCases: EvalCase[] = traces.map((trace) => {
        seq += 1;
        return {
          id: `case-trace-${seq}`,
          title: trace.topic,
          input: `复现会话「${trace.topic}」，按预期验收条件完成任务处理。`,
          initialFiles: trace.initialFiles,
          acceptanceCriteria: trace.acceptanceCriteria,
          expectedSteps: [],
          forbiddenActions: trace.forbiddenActions,
          multiTurn: false,
          source: "trace",
        };
      });
      const updatedAt = nextTimestamp(seq);
      return {
        ...prev,
        sequence: seq,
        datasets: prev.datasets.map((ds) =>
          ds.id === datasetId ? { ...ds, updatedAt, cases: [...newCases, ...ds.cases] } : ds
        ),
      };
    });
  },

  /** 从 Trace 页加一条，验收条件之后在评测集里补。 */
  addTraceToDataset(datasetId: string, input: string) {
    evaluationActions.saveDatasetCase(datasetId, {
      title: input.length > 24 ? `${input.slice(0, 24)}…` : input,
      input,
      initialFiles: [],
      acceptanceCriteria: ["任务执行结果满足预期验收条件"],
      expectedSteps: [],
      forbiddenActions: [],
      multiTurn: false,
      source: "trace",
    });
  },

  saveGrader(input: Omit<EvalGrader, "id" | "builtin">, editId?: string) {
    updateState((prev) => {
      const seq = prev.sequence + 1;
      const graders = editId
        ? prev.graders.map((item) =>
            item.id === editId ? { ...item, ...input, id: editId } : item
          )
        : [{ ...input, id: `g-custom-${seq}`, builtin: false }, ...prev.graders];
      return { ...prev, sequence: seq, graders };
    });
  },

  deleteGrader(graderId: string) {
    updateState((prev) => ({
      ...prev,
      graders: prev.graders.filter((item) => item.id !== graderId || item.builtin),
    }));
  },

  saveOnlineRule(input: Omit<OnlineRule, "id" | "score7d">, editId?: string) {
    updateState((prev) => {
      const seq = prev.sequence + 1;
      const onlineRules = editId
        ? prev.onlineRules.map((item) =>
            item.id === editId ? { ...item, ...input, id: editId } : item
          )
        : [{ ...input, id: `or-custom-${seq}`, score7d: 89.5 }, ...prev.onlineRules];
      return { ...prev, sequence: seq, onlineRules };
    });
  },

  toggleOnlineRule(ruleId: string, enabled: boolean) {
    updateState((prev) => ({
      ...prev,
      onlineRules: prev.onlineRules.map((item) =>
        item.id === ruleId ? { ...item, enabled } : item
      ),
    }));
  },

  deleteOnlineRule(ruleId: string) {
    updateState((prev) => ({
      ...prev,
      onlineRules: prev.onlineRules.filter((item) => item.id !== ruleId),
    }));
  },

  addLowScoreToDataset(sessionId: string, datasetId: string) {
    updateState((prev) => {
      const session = prev.lowScoreSessions.find((item) => item.id === sessionId);
      if (!session) return prev;
      const seq = prev.sequence + 1;
      const failedNames = session.failedGraderIds
        .map((id) => prev.graders.find((g) => g.id === id)?.name)
        .filter((name): name is string => Boolean(name));
      const newCase: EvalCase = {
        id: `case-online-${seq}`,
        title: session.topic,
        input: `复现线上低分会话「${session.topic}」，确保不再触发低分问题。`,
        initialFiles: [],
        acceptanceCriteria:
          failedNames.length > 0
            ? failedNames.map((name) => `通过「${name}」评分器核验`)
            : ["任务执行结果满足预期验收条件"],
        expectedSteps: [],
        forbiddenActions: session.failedGraderIds.includes("g-no-forbidden")
          ? ["不能执行高危禁止动作"]
          : [],
        multiTurn: false,
        source: "trace",
      };
      const updatedAt = nextTimestamp(seq);
      return {
        ...prev,
        sequence: seq,
        datasets: prev.datasets.map((ds) =>
          ds.id === datasetId ? { ...ds, updatedAt, cases: [newCase, ...ds.cases] } : ds
        ),
        lowScoreSessions: prev.lowScoreSessions.map((item) =>
          item.id === sessionId && !item.addedDatasetIds.includes(datasetId)
            ? { ...item, addedDatasetIds: [...item.addedDatasetIds, datasetId] }
            : item
        ),
      };
    });
  },
};
