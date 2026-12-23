import { deliveredFiles } from "@/components/claw-client/work/run-engine";
import type { ApprovalAsk, ApprovalMode, WorkFile, WorkRun, WorkStep } from "@/components/claw-client/work/work-types";

/** 成员 Agent：只做主 Agent 派给它的任务。 */
export interface ProjectMember {
  agentId: string;
  /** 分工，主 Agent 按这个派活 */
  duty: string;
}

/** 主 Agent 记下来的事。 */
export interface ProjectMemory {
  id: string;
  text: string;
  source: string;
  at: number;
  /** 从哪个任务记下来的；这个任务有新结果时换成新的 */
  taskId?: string;
}

export interface ProjectSchedule {
  id: string;
  title: string;
  content: string;
  repeat: string;
  time: string;
  enabled: boolean;
  lastRunAt?: number;
}

/** 主 Agent 排好、还没开始的任务。 */
export interface TaskPlan {
  title: string;
  agentId: string;
  /** 主 Agent 的交代 */
  brief: string;
  /** 汇报时顺带建议的下一步，点了才开始 */
  next?: Suggestion[];
}

export interface Suggestion extends TaskPlan {
  id: string;
  reason: string;
}

/** 任务会话里的一轮。 */
export interface TaskTurn {
  /** brief 开头的交代；redo 主 Agent 看完让它重做；more 后来补充的要求 */
  kind: "brief" | "redo" | "more";
  from: "lead" | "me";
  run: WorkRun;
  at: number;
  finishedAt?: number;
}

/** 一个任务就是一个会话，由一个 Agent 做。执行者是成员，或者主 Agent 自己。 */
export interface ProjectTask {
  id: string;
  title: string;
  agentId: string;
  brief: string;
  origin: "chat" | "schedule" | "moved";
  mode: ApprovalMode;
  turns: TaskTurn[];
  /** 在这个任务里“允许本对话”过的操作 */
  allowed: string[];
  next?: Suggestion[];
  /** 主 Agent 同一次开的几个任务，都有结果后一起汇总 */
  batchId?: string;
  /** 从对话移进来，还没有接着做 */
  idle: boolean;
  /** 最近一轮已经向主 Agent 汇报 */
  reported: boolean;
  /** 不用再管了 */
  closed: boolean;
  createdAt: number;
  updatedAt: number;
}

/** 主 Agent 说完一段话之后要做的事。 */
export interface LeadAction {
  tasks?: TaskPlan[];
  /** 让已有的任务接着改 */
  follow?: { taskId: string; text: string };
  memory?: string;
  schedule?: Pick<ProjectSchedule, "title" | "content" | "repeat" | "time">;
}

export type ProjectMessage =
  | { id: string; at: number; kind: "user"; text: string }
  | { id: string; at: number; kind: "lead"; run: WorkRun; action?: LeadAction; origin?: ProjectTask["origin"]; taskIds?: string[]; summaryOf?: string }
  | { id: string; at: number; kind: "report"; taskId: string; text: string; files: WorkFile[]; suggestions?: Suggestion[]; started?: string[] }
  | { id: string; at: number; kind: "event"; text: string; taskId?: string };

/** 项目：你和一个主 Agent 的长期对话，加上它开的任务。 */
export interface Project {
  id: string;
  title: string;
  goal: string;
  instructions: string;
  /** 主 Agent，有且只有一个：一个 Claw，或者 Team Agent 默认的主智能体 */
  leadId: string;
  members: ProjectMember[];
  files: WorkFile[];
  memories: ProjectMemory[];
  schedules: ProjectSchedule[];
  messages: ProjectMessage[];
  tasks: ProjectTask[];
  paused: boolean;
  /** 平台端调试 Team Agent 时开的，不出现在使用端 */
  trialOf?: string;
  updatedAt: number;
}

export type TaskState = "approve" | "offline" | "ready" | "running" | "reporting" | "stopped" | "idle" | "done";

export function currentTurn(task: ProjectTask) {
  return task.turns[task.turns.length - 1];
}

/** 有操作被拒绝，所以没有做完。 */
export function isUnfinished(task: ProjectTask) {
  const { run } = currentTurn(task);
  return run.status !== "done" || run.denied.length > 0;
}

export function taskState(task: ProjectTask): TaskState {
  if (task.closed) return "done";
  if (task.idle) return "idle";
  const { status } = currentTurn(task).run;
  if (status === "waiting") return "approve";
  if (status !== "done") return status;
  return task.reported ? "ready" : "reporting";
}

/** 等人处理的：要批准，或者设备离线。 */
export const NEEDS_ME: TaskState[] = ["approve", "offline"];
export const IN_PROGRESS: TaskState[] = ["running", "reporting"];

export function projectSignal(project: Project): "attention" | "running" | undefined {
  const states = project.tasks.map(taskState);
  if (states.some((state) => NEEDS_ME.includes(state))) return "attention";
  if (project.paused) return undefined;
  return states.some((state) => IN_PROGRESS.includes(state)) || project.messages.some((message) => message.kind === "lead" && message.run.status === "running") ? "running" : undefined;
}

/** 这个任务交出来的文件，同名的只留最新一份。 */
export function taskFiles(task: ProjectTask, by: string): WorkFile[] {
  const files = task.turns.flatMap((turn) => deliveredFiles(turn.run, by, turn.finishedAt ?? turn.at)).reverse();
  return files.filter((file, index) => files.findIndex((item) => item.name === file.name) === index);
}

/** 有要人看的东西：交了文件，或者改了文件。 */
export function hasOutput(task: ProjectTask) {
  return task.turns.some(({ run }) => run.steps.slice(0, run.shown).some((step) => step.kind === "delivery" || (step.kind === "event" && step.category === "edit" && !run.denied.includes(step.id))));
}

export function runText(run: WorkRun) {
  if (run.status !== "done") return undefined;
  const answer = run.steps.findLast((step) => step.kind === "answer");
  return answer?.kind === "answer" ? answer.text : undefined;
}

export function projectRuns(project: Project): WorkRun[] {
  return [...project.messages.flatMap((message) => (message.kind === "lead" ? [message.run] : [])), ...project.tasks.flatMap((task) => task.turns.map((turn) => turn.run))];
}

export interface ProjectApproval {
  runId: string;
  task: ProjectTask;
  step: WorkStep;
  asks: ApprovalAsk[];
}

/** 停下来等你批准的操作。 */
export function projectApprovals(project: Project): ProjectApproval[] {
  return project.tasks.flatMap((task) => {
    if (taskState(task) !== "approve") return [];
    const { run } = currentTurn(task);
    const step = run.steps[run.shown - 1];
    return step?.asks?.length ? [{ runId: run.id, task, step, asks: step.asks }] : [];
  });
}

/** 某个 Agent 手上还没做完的任务。 */
export function openTasksOf(project: Project, agentId: string) {
  return project.tasks.filter((task) => task.agentId === agentId && [...NEEDS_ME, ...IN_PROGRESS].includes(taskState(task)));
}
