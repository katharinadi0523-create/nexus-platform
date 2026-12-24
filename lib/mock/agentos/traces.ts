import type { LoggedRun } from "@/lib/agentos/run-log";
import { findAgent, type AgentRecord } from "@/lib/mock/agentos/agents";
import { buildTrace, model } from "./trace-build";
import { TRACE_SCENARIOS } from "./trace-scenarios";
import {
  formatChinaClock,
  hexFrom,
  parseTraceClock,
  traceIdFromRunId,
  type TraceRecord,
} from "./trace-types";

export type { TraceRecord, TraceSource, TraceStatus, TraceStep, TraceStepKind } from "./trace-types";
export {
  findStep,
  flattenSteps,
  parseTraceClock,
  TRACE_NOW,
  TRACE_SOURCES,
  TRACE_STATUS_LABEL,
  TRACE_USERS,
  traceIdFromRunId,
} from "./trace-types";

function fallbackAgent(run: LoggedRun): AgentRecord {
  return {
    id: run.agentId,
    name: run.agentName,
    kind: "hosted",
    location: "平台",
    health: "running",
    publish: "published",
    owner: run.user,
    updatedAt: formatChinaClock(run.finishedAt),
    updatedBy: run.user,
    href: `/agents/${run.agentId}`,
  };
}

export const TRACE_RECORDS: TraceRecord[] = TRACE_SCENARIOS.map((scenario, index) => {
  const agent = findAgent(scenario.agentId);
  if (!agent) throw new Error(`missing agent ${scenario.agentId}`);
  return buildTrace(hexFrom(`trace-${scenario.agentId}-${index + 1}`, 32), agent, scenario);
}).sort((a, b) => parseTraceClock(b.startTime) - parseTraceClock(a.startTime));

function runSteps(run: LoggedRun, totalMs: number) {
  const inner = Math.max(totalMs - 320, 480);
  const planMs = Math.max(160, Math.round(inner * 0.32));
  const gap = 60;
  const answerMs = Math.max(160, inner - planMs - gap);
  const planIn = Math.round(run.inputTokens * 0.35);
  const planOut = Math.round(run.outputTokens * 0.2);
  return [
    model("理解任务", planMs, run.input, "已明确任务目标和约束，准备直接作答。", planIn, planOut),
    model("生成结果", answerMs, run.input, run.output, run.inputTokens - planIn, run.outputTokens - planOut),
  ];
}

export function traceFromRun(run: LoggedRun): TraceRecord {
  const totalMs = Math.max(run.seconds, 1) * 1000;
  const agent = findAgent(run.agentId) ?? fallbackAgent(run);
  return buildTrace(
    traceIdFromRunId(run.id),
    agent,
    {
      agentId: run.agentId,
      source: run.source,
      user: run.user,
      startTime: formatChinaClock(run.finishedAt - run.seconds * 1000),
      input: run.input,
      output: run.output,
      steps: runSteps(run, totalMs),
    },
    totalMs
  );
}

export function collectTraces(runs: LoggedRun[]): TraceRecord[] {
  return [...runs.map(traceFromRun), ...TRACE_RECORDS].sort((a, b) => parseTraceClock(b.startTime) - parseTraceClock(a.startTime));
}

export function findTrace(id: string, runs: LoggedRun[]): TraceRecord | undefined {
  return collectTraces(runs).find((trace) => trace.id === id);
}
