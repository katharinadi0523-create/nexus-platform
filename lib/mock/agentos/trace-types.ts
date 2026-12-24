export type TraceStatus = "success" | "failed";
export type TraceSource = "对话" | "项目" | "接口" | "自动化";
export type TraceStepKind = "agent" | "model" | "knowledge" | "tool" | "skill" | "sandbox" | "subagent";

export interface TraceStep {
  id: string;
  kind: TraceStepKind;
  name: string;
  status: TraceStatus;
  startOffsetMs: number;
  durationMs: number;
  inputTokens: number;
  outputTokens: number;
  model?: string;
  toolName?: string;
  input: string;
  output: string;
  error?: string;
  children: TraceStep[];
}

export interface TraceRecord {
  id: string;
  status: TraceStatus;
  agentId: string;
  agentName: string;
  source: TraceSource;
  user: string;
  input: string;
  output: string;
  tokens: number;
  inputTokens: number;
  outputTokens: number;
  durationMs: number;
  firstTokenMs: number | null;
  startTime: string;
  steps: TraceStep[];
  failedStepId?: string;
  failReason?: string;
}

export interface DraftStep {
  kind: TraceStepKind;
  name: string;
  durationMs: number;
  startMs?: number;
  input: string;
  output: string;
  status?: TraceStatus;
  model?: string;
  toolName?: string;
  inputTokens?: number;
  outputTokens?: number;
  error?: string;
  children?: DraftStep[];
}

export interface TraceScenario {
  agentId: string;
  source: TraceSource;
  user: string;
  startTime: string;
  input: string;
  output: string;
  failReason?: string;
  steps: DraftStep[];
}

export const TRACE_NOW = "2026-12-23 10:00:00";
export const TRACE_USERS = ["邸若楠", "雷艳艳", "赵士杰", "周天野", "Rowan"] as const;
export const TRACE_SOURCES: TraceSource[] = ["对话", "项目", "接口", "自动化"];
export const TRACE_STATUS_LABEL: Record<TraceStatus, string> = {
  success: "成功",
  failed: "失败",
};

const HOUR_MS = 3_600_000;

function pad(value: number) {
  return String(value).padStart(2, "0");
}

export function parseTraceClock(value: string): number {
  const [date, time = "00:00:00"] = value.split(" ");
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute, second] = time.split(":").map(Number);
  return Date.UTC(year, month - 1, day, hour, minute, second || 0);
}

export function formatTraceClock(ms: number): string {
  const date = new Date(ms);
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())}`;
}

export function formatChinaClock(ms: number): string {
  return formatTraceClock(ms + 8 * HOUR_MS);
}

export function hexFrom(text: string, length: number): string {
  let hash = 2166136261;
  let hex = "";
  while (hex.length < length) {
    for (const char of text) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0;
    hex += hash.toString(16).padStart(8, "0");
  }
  return hex.slice(0, length);
}

export function traceIdFromRunId(runId: string) {
  return hexFrom(runId, 32);
}

export function walkSteps(steps: TraceStep[], visit: (step: TraceStep) => void) {
  for (const step of steps) {
    visit(step);
    walkSteps(step.children, visit);
  }
}

export function flattenSteps(steps: TraceStep[]): TraceStep[] {
  const list: TraceStep[] = [];
  walkSteps(steps, (step) => list.push(step));
  return list;
}

export function findStep(steps: TraceStep[], id: string): TraceStep | undefined {
  return flattenSteps(steps).find((step) => step.id === id);
}
