import type { AgentRecord } from "@/lib/mock/agentos/agents";
import {
  flattenSteps,
  type DraftStep,
  type TraceRecord,
  type TraceScenario,
  type TraceStatus,
  type TraceStep,
} from "./trace-types";

function layoutStep(draft: DraftStep, startOffsetMs: number, id: string, exactDuration?: number): TraceStep {
  const children: TraceStep[] = [];
  let cursor = 80;
  for (const [index, child] of (draft.children ?? []).entries()) {
    const relative = child.startMs ?? cursor;
    const laid = layoutStep(child, startOffsetMs + relative, `${id}-${index + 1}`);
    children.push(laid);
    cursor = Math.max(cursor, relative + laid.durationMs + 60);
  }
  const childSpan = children.length > 0 ? cursor + 80 : 0;
  const durationMs = exactDuration ?? Math.max(draft.durationMs, childSpan);
  const status: TraceStatus = draft.status ?? (children.some((child) => child.status === "failed") ? "failed" : "success");
  return {
    id,
    kind: draft.kind,
    name: draft.name,
    status,
    startOffsetMs,
    durationMs,
    inputTokens: draft.inputTokens ?? 0,
    outputTokens: draft.outputTokens ?? 0,
    model: draft.model,
    toolName: draft.toolName,
    input: draft.input,
    output: draft.output,
    error: draft.error,
    children,
  };
}

function sumModelTokens(steps: TraceStep[]) {
  let inputTokens = 0;
  let outputTokens = 0;
  for (const step of flattenSteps(steps)) {
    if (step.kind === "model") {
      inputTokens += step.inputTokens;
      outputTokens += step.outputTokens;
    }
  }
  return { inputTokens, outputTokens };
}

function firstFailedLeaf(steps: TraceStep[]): TraceStep | undefined {
  for (const step of steps) {
    const nested = firstFailedLeaf(step.children);
    if (nested) return nested;
    if (step.status === "failed") return step;
  }
  return undefined;
}

function firstTokenOf(steps: TraceStep[]): number | null {
  const models = flattenSteps(steps).filter((step) => step.kind === "model" && step.durationMs > 0);
  const usable = models.find((step) => step.status === "success") ?? models[0];
  if (!usable) return null;
  const inset = Math.min(640, Math.max(120, Math.round(usable.durationMs * 0.28)));
  return usable.startOffsetMs + inset;
}

export function buildTrace(id: string, agent: AgentRecord, scenario: TraceScenario, exactDurationMs?: number): TraceRecord {
  const root = layoutStep(
    {
      kind: "agent",
      name: agent.name,
      durationMs: exactDurationMs ?? 0,
      input: scenario.input,
      output: scenario.failReason ? "" : scenario.output,
      status: scenario.failReason ? "failed" : "success",
      children: scenario.steps,
    },
    0,
    `${id}-root`,
    exactDurationMs
  );
  const tokens = sumModelTokens([root]);
  const failed = firstFailedLeaf([root]);
  return {
    id,
    status: scenario.failReason ? "failed" : "success",
    agentId: agent.id,
    agentName: agent.name,
    source: scenario.source,
    user: scenario.user,
    input: scenario.input,
    output: scenario.failReason ? "" : scenario.output,
    tokens: tokens.inputTokens + tokens.outputTokens,
    inputTokens: tokens.inputTokens,
    outputTokens: tokens.outputTokens,
    durationMs: root.durationMs,
    firstTokenMs: firstTokenOf([root]),
    startTime: scenario.startTime,
    steps: [root],
    failedStepId: scenario.failReason ? failed?.id : undefined,
    failReason: scenario.failReason,
  };
}

export function model(
  name: string,
  durationMs: number,
  input: string,
  output: string,
  inputTokens: number,
  outputTokens: number,
  modelName = "qwen3.8-27b",
  startMs?: number
): DraftStep {
  return { kind: "model", name, durationMs, startMs, input, output, model: modelName, inputTokens, outputTokens };
}

export function tool(name: string, durationMs: number, input: string, output: string, toolName = name, startMs?: number): DraftStep {
  return { kind: "tool", name, durationMs, startMs, input, output, toolName };
}

export function knowledge(name: string, durationMs: number, input: string, output: string, startMs?: number): DraftStep {
  return { kind: "knowledge", name, durationMs, startMs, input, output };
}

export function skill(name: string, durationMs: number, input: string, output: string, startMs?: number): DraftStep {
  return { kind: "skill", name, durationMs, startMs, input, output };
}

export function sandbox(name: string, durationMs: number, input: string, output: string, error?: string, startMs?: number): DraftStep {
  return { kind: "sandbox", name, durationMs, startMs, input, output, error, status: error ? "failed" : "success" };
}

export function subagent(name: string, input: string, output: string, children: DraftStep[], startMs?: number): DraftStep {
  return { kind: "subagent", name, durationMs: 0, startMs, input, output, children };
}

export function failStep(step: DraftStep, error: string): DraftStep {
  return { ...step, status: "failed", output: "", error };
}
