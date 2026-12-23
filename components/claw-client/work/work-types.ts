import type { ApprovalMode } from "@/lib/agentos/permission-rules";
import type { RawItem } from "@/components/claw-client/execution-process/model";

export type { ApprovalMode };

export type AskCategory = "file" | "command" | "tool" | "network";

/** 一次要征得同意的操作。同一步命中几类时，放在一起问。 */
export interface ApprovalAsk {
  category: AskCategory;
  question: string;
  /** 拒绝后的说法，如“访问 example.com” */
  action: string;
}

/** Agent 做事的一步。沿用对话里的过程事件，多了审批和拒绝后的处理。 */
export type WorkStep = Extract<RawItem, { kind: "thinking" | "narration" | "event" | "answer" | "delivery" }> & {
  asks?: ApprovalAsk[];
  /** 依赖哪一步；那一步被拒绝时跳过 */
  needs?: string;
  /** 前面有操作被拒绝时，改用这段结论 */
  deniedText?: string;
};

export type RunStatus = "running" | "waiting" | "done" | "offline" | "stopped";

/** Agent 的一轮执行。 */
export interface WorkRun {
  id: string;
  agentId: string;
  prompt: string;
  mode: ApprovalMode;
  status: RunStatus;
  steps: WorkStep[];
  /** 已经走到第几步 */
  shown: number;
  seconds: number;
  approved: string[];
  denied: string[];
  /** 这一轮结束后要派出去的任务，以及任务都完成后的总结 */
  plan?: { tasks: Array<{ agentId: string; title: string; prompt: string }>; summary: string };
}

/** 派给某个 Agent 的一件事，有自己的会话。 */
export interface WorkTask {
  id: string;
  title: string;
  agentId: string;
  runs: WorkRun[];
  createdAt: number;
  updatedAt: number;
  /** 同一次拆分出来的任务 */
  batchId?: string;
}

export type WorkMessage =
  | { id: string; kind: "user"; text: string; at: number }
  | { id: string; kind: "lead"; run: WorkRun; at: number }
  | { id: string; kind: "task"; taskId: string; at: number };

export interface WorkFile {
  id: string;
  name: string;
  size: string;
  by: string;
  at: number;
  content?: string;
}

/** 一段对话。 */
export interface WorkThread {
  id: string;
  title: string;
  leadId: string;
  messages: WorkMessage[];
  tasks: WorkTask[];
  /** “允许本对话”过的操作 */
  allowed: string[];
  /** 拆分后等任务完成再说的总结 */
  summaries: Record<string, string>;
  updatedAt: number;
}

export interface PendingApproval {
  threadId: string;
  runId: string;
  agentId: string;
  step: WorkStep;
  asks: ApprovalAsk[];
}

export type ApprovalDecision = "once" | "session" | "deny";

export const LEAD_CLAW_ID = "my-claw";

export function askKey(ask: ApprovalAsk) {
  return `${ask.category}:${ask.action}`;
}

export function currentRun(task: WorkTask) {
  return task.runs[task.runs.length - 1];
}

export function runAnswer(run: WorkRun) {
  if (run.status !== "done") return undefined;
  const answer = run.steps.find((step) => step.kind === "answer");
  return answer?.kind === "answer" ? answer.text : undefined;
}

export function threadRuns(thread: WorkThread): WorkRun[] {
  return [
    ...thread.messages.flatMap((message) => (message.kind === "lead" ? [message.run] : [])),
    ...thread.tasks.flatMap((task) => task.runs),
  ];
}

export function pendingApprovals(thread: WorkThread): PendingApproval[] {
  return threadRuns(thread).flatMap((run) => {
    const step = run.steps[run.shown - 1];
    return run.status === "waiting" && step?.asks?.length
      ? [{ threadId: thread.id, runId: run.id, agentId: run.agentId, step, asks: step.asks }]
      : [];
  });
}

/** 换成对话过程能显示的内容：等待时显示“等待批准...”，拒绝后显示“已拒绝”。 */
export function runToItems(run: WorkRun): RawItem[] {
  return run.steps.slice(0, run.shown).map((step, index) => {
    if (step.kind !== "event") return step;
    const asks = step.asks?.map((ask) => ask.action).join("、");
    if (run.denied.includes(step.id)) return { ...step, ok: false, name: `已拒绝 · ${asks}`, detail: undefined, preview: undefined };
    if (run.status === "waiting" && index === run.shown - 1) {
      return { ...step, runningName: "等待批准...", detail: undefined, preview: undefined };
    }
    return step;
  });
}
