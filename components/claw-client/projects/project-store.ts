"use client";

import { useEffect, useMemo } from "react";
import { decideRun, newRun, renameInRun, stepRun, stuckOnApproval, uid } from "@/components/claw-client/work/run-engine";
import { reportFinished } from "@/components/claw-client/work/run-report";
import { findWorkAgent, useWorkAgents, type WorkAgent } from "@/components/claw-client/work/work-agents";
import type { ApprovalDecision, ApprovalMode, WorkRun, WorkThread } from "@/components/claw-client/work/work-types";
import { createBrowserStore } from "@/lib/agentos/browser-store";
import { defaultDuty, moreSteps, openProject, outcomeOf, planWork, redoFor, stepsForTask, summaryOf } from "@/lib/mock/claw-client/project-scripts";
import { PROJECTS } from "@/lib/mock/claw-client/projects";
import {
  currentTurn,
  hasOutput,
  IN_PROGRESS,
  projectRuns,
  taskFiles,
  taskState,
  type LeadAction,
  type Project,
  type ProjectMessage,
  type ProjectTask,
  type Suggestion,
  type TaskPlan,
  type TaskTurn,
} from "./project-types";

const store = createBrowserStore<Project[]>("claw-client.projects.v2", PROJECTS);

/** 任务做完后，主 Agent 看一会儿再说。 */
const REVIEW_MS = 2000;
const STEP_MS = 1100;

type LeadMessage = Extract<ProjectMessage, { kind: "lead" }>;

function patchProject(id: string, update: (project: Project) => Project) {
  store.set((projects) => {
    const next = projects.map((project) => (project.id === id ? update(project) : project));
    return next.some((project, index) => project !== projects[index]) ? next : projects;
  });
}

function patchTask(project: Project, taskId: string, update: (task: ProjectTask) => ProjectTask): Project {
  const now = Date.now();
  return { ...project, updatedAt: now, tasks: project.tasks.map((task) => (task.id === taskId ? { ...update(task), updatedAt: now } : task)) };
}

function patchLastRun(task: ProjectTask, update: (run: WorkRun) => WorkRun): ProjectTask {
  return { ...task, turns: task.turns.map((turn, index) => (index === task.turns.length - 1 ? { ...turn, run: update(turn.run) } : turn)) };
}

function addMessage(project: Project, message: ProjectMessage): Project {
  return { ...project, updatedAt: Date.now(), messages: [...project.messages, message] };
}

const leadMessage = (project: Project, agents: WorkAgent[], prompt: string, mode: ApprovalMode, script: Pick<WorkRun, "steps"> & Pick<LeadMessage, "action" | "origin" | "summaryOf">): LeadMessage => {
  const { steps, ...rest } = script;
  return { id: uid("msg"), at: Date.now(), kind: "lead", run: newRun(findWorkAgent(agents, project.leadId), prompt, mode, { steps }), ...rest };
};

const newTurn = (kind: TaskTurn["kind"], from: TaskTurn["from"], run: WorkRun): TaskTurn => ({ kind, from, run, at: Date.now() });

/** 开一轮新的：任务重新变成进行中，做完再汇报。 */
function addTurn(task: ProjectTask, turn: TaskTurn): ProjectTask {
  return { ...task, turns: [...task.turns, turn], idle: false, reported: false, closed: false };
}

function openTask(project: Project, plan: TaskPlan, agents: WorkAgent[], options: Pick<ProjectTask, "origin" | "mode" | "batchId">): ProjectTask {
  const now = Date.now();
  const { title, agentId, brief, next } = plan;
  const agent = findWorkAgent(agents, agentId);
  const run = newRun(agent, brief, options.mode, { steps: stepsForTask(project, plan, agent) });
  return { id: uid("task"), title, agentId, brief, next, ...options, turns: [newTurn("brief", "lead", run)], allowed: [], idle: false, reported: false, closed: false, createdAt: now, updatedAt: now };
}

/** 在任务里补充要求。还在做的停下当前这一轮，带着新要求接着做。 */
function followUp(project: Project, taskId: string, from: TaskTurn["from"], text: string, mode: ApprovalMode, agents: WorkAgent[]): Project {
  return patchTask(project, taskId, (task) => {
    const agent = findWorkAgent(agents, task.agentId);
    const turn = newTurn("more", from, newRun(agent, text, mode, { steps: moreSteps(project, task, agent, text) }));
    return addTurn(patchLastRun(task, (run) => (run.status === "done" ? run : { ...run, status: "stopped" })), turn);
  });
}

/** 同时开的几个任务都有结果后，主 Agent 汇总一次。 */
function summarize(project: Project, batchId: string | undefined, agents: WorkAgent[]): Project {
  const tasks = project.tasks.filter((task) => batchId && task.batchId === batchId);
  const reported = tasks.filter((task) => task.reported);
  if (reported.length < 2 || tasks.some((task) => !task.reported && !task.closed)) return project;
  if (project.messages.some((message) => message.kind === "lead" && message.summaryOf === batchId)) return project;
  return addMessage(project, leadMessage(project, agents, "", "default", { steps: [{ kind: "answer", id: "answer", text: summaryOf(project, reported, agents) }], summaryOf: batchId }));
}

/** 任务向主 Agent 汇报：主对话里说结论，记下要记的事。没有东西要看的直接算完成。 */
function report(project: Project, task: ProjectTask, agents: WorkAgent[]): Project {
  const now = Date.now();
  const { run } = currentTurn(task);
  const outcome = outcomeOf(project, task, agents);
  const next = patchTask(project, task.id, (item) => ({ ...item, reported: true, closed: !hasOutput(item) && !run.denied.length }));
  const memories = outcome.memory ? [{ id: uid("memory"), text: outcome.memory, source: `任务“${task.title}”`, at: now, taskId: task.id }, ...next.memories.filter((memory) => memory.taskId !== task.id)] : next.memories;
  const files = run.steps.some((step) => step.kind === "delivery") ? taskFiles(task, findWorkAgent(agents, task.agentId).name) : [];
  return summarize(addMessage({ ...next, memories }, { id: uid("msg"), at: now, kind: "report", taskId: task.id, text: outcome.text, files, suggestions: outcome.suggestions, started: [] }), task.batchId, agents);
}

function tickTask(project: Project, task: ProjectTask, agents: WorkAgent[]): Project {
  const state = taskState(task);
  const turn = currentTurn(task);
  if (state === "running") {
    const run = stepRun(turn.run, task.allowed);
    return patchTask(project, task.id, (item) => ({ ...item, turns: [...item.turns.slice(0, -1), { ...turn, run, finishedAt: run.status === "done" ? Date.now() : undefined }] }));
  }
  if (state !== "reporting" || Date.now() - (turn.finishedAt ?? 0) < REVIEW_MS) return project;
  const redo = redoFor(project, task);
  if (!redo) return report(project, task, agents);
  return patchTask(project, task.id, (item) => addTurn(item, newTurn("redo", "lead", newRun(findWorkAgent(agents, item.agentId), redo.note, item.mode, { steps: redo.steps }))));
}

/** 主 Agent 说完之后，去做它说的事。 */
function apply(project: Project, message: LeadMessage, action: LeadAction, agents: WorkAgent[]): { project: Project; taskIds?: string[] } {
  const now = Date.now();
  if (action.follow) return { project: followUp(project, action.follow.taskId, "lead", action.follow.text, message.run.mode, agents), taskIds: [action.follow.taskId] };
  if (action.memory) return { project: { ...project, memories: [{ id: uid("memory"), text: action.memory, source: "主对话", at: now }, ...project.memories] } };
  if (action.schedule) return { project: { ...project, schedules: [...project.schedules, { ...action.schedule, id: uid("schedule"), enabled: true }] } };
  const plans = action.tasks ?? [];
  const batchId = plans.length > 1 ? uid("batch") : undefined;
  const tasks = plans.map((plan) => openTask(project, plan, agents, { origin: message.origin ?? "chat", mode: message.run.mode, batchId }));
  return { project: { ...project, tasks: [...project.tasks, ...tasks] }, taskIds: tasks.map((task) => task.id) };
}

function tickLead(project: Project, message: LeadMessage, agents: WorkAgent[]): Project {
  const run = stepRun(message.run, []);
  const { project: next, taskIds } = run.status === "done" && message.action ? apply(project, message, message.action, agents) : { project, taskIds: undefined };
  return { ...next, updatedAt: Date.now(), messages: next.messages.map((item) => (item.id === message.id ? { ...message, run, ...(taskIds ? { taskIds } : {}) } : item)) };
}

function tickProject(project: Project, agents: WorkAgent[]): Project {
  if (project.paused) return project;
  let next = project;
  for (const message of project.messages) if (message.kind === "lead" && message.run.status === "running") next = tickLead(next, message, agents);
  for (const { id } of project.tasks) {
    const task = next.tasks.find((item) => item.id === id);
    if (task) next = tickTask(next, task, agents);
  }
  return next;
}

/** 调试时开的不算，不进项目列表，也不计入运行记录。 */
const isReal = (project: Project) => !project.trialOf;

/** 有没有不等人就能往前走的事。 */
function canMove(project: Project) {
  if (project.paused) return false;
  return project.messages.some((message) => message.kind === "lead" && message.run.status === "running") || project.tasks.some((task) => IN_PROGRESS.includes(taskState(task)));
}

/** 推动各个项目往前走。放在工作台里，切到别的页面也继续。 */
export function useProjectProgress() {
  const agents = useWorkAgents();
  const moving = store.use().some(canMove);
  useEffect(() => {
    if (!moving) return;
    const timer = window.setInterval(() => {
      const before = store.get();
      store.set((current) => {
        const next = current.map((project) => tickProject(project, agents));
        return next.some((project, index) => project !== current[index]) ? next : current;
      });
      reportFinished("项目", before.filter(isReal).flatMap(projectRuns), store.get().filter(isReal).flatMap(projectRuns), agents);
    }, STEP_MS);
    return () => window.clearInterval(timer);
  }, [agents, moving]);
}

/** 改名后，项目里写过的旧名字一起换。 */
export function renameInProjects(from: string, to: string, swap: (text: string) => string) {
  store.set((projects) =>
    projects.map((project) => ({
      ...project,
      files: project.files.map((file) => (file.by === from ? { ...file, by: to } : file)),
      tasks: project.tasks.map((task) => ({ ...task, brief: swap(task.brief), turns: task.turns.map((turn) => ({ ...turn, run: renameInRun(turn.run, swap) })) })),
      messages: project.messages.map((message) => {
        if (message.kind === "lead") return { ...message, run: renameInRun(message.run, swap) };
        return { ...message, text: swap(message.text) };
      }),
    })),
  );
}

/** 把一段对话复制成项目里的一个任务，先空着，等你接着说。 */
function taskFromChat(chat: WorkThread): ProjectTask {
  const now = Date.now();
  const copy = (run: WorkRun): WorkRun => ({ ...run, id: uid("run"), plan: undefined, status: run.status === "done" ? "done" : "stopped" });
  const turns = chat.messages.flatMap<TaskTurn>((message) => {
    const runs = message.kind === "lead" ? [message.run] : message.kind === "task" ? (chat.tasks.find((task) => task.id === message.taskId)?.runs ?? []) : [];
    return runs.map((run) => ({ kind: "more", from: "me", run: copy(run), at: message.at, finishedAt: message.at }));
  });
  return { id: uid("task"), title: chat.title, agentId: chat.leadId, brief: "", origin: "moved", mode: "default", turns, allowed: [...chat.allowed], idle: true, reported: true, closed: false, createdAt: now, updatedAt: now };
}

function moveIn(project: Project, chat: WorkThread): { project: Project; taskId: string } {
  const task = taskFromChat(chat);
  const known = task.agentId === project.leadId || project.members.some((member) => member.agentId === task.agentId);
  const members = known ? project.members : [...project.members, { agentId: task.agentId, duty: defaultDuty(task.agentId) }];
  return { project: addMessage({ ...project, members, tasks: [...project.tasks, task] }, { id: uid("msg"), at: Date.now(), kind: "event", text: `从对话移入“${chat.title}”`, taskId: task.id }), taskId: task.id };
}

export type ProjectInput = Pick<Project, "title" | "goal" | "leadId" | "members" | "files"> & Partial<Pick<Project, "instructions" | "trialOf">>;

export function useProjects() {
  const all = store.use();
  const projects = useMemo(() => all.filter(isReal), [all]);
  const agents = useWorkAgents();
  const actions = useMemo(
    () => ({
      createProject(input: ProjectInput, chat?: WorkThread) {
        const id = uid("project");
        const empty: Project = { instructions: "", ...input, id, memories: [], schedules: [], messages: [], tasks: [], paused: false, updatedAt: Date.now() };
        const base = chat ? moveIn(empty, chat).project : empty;
        store.set((current) => [addMessage(base, leadMessage(base, agents, "", "default", openProject(base))), ...current]);
        return id;
      },
      updateProject: (id: string, patch: Partial<Omit<Project, "id" | "messages" | "tasks">>) => patchProject(id, (project) => ({ ...project, ...patch })),
      removeProject: (id: string) => store.set((current) => current.filter((project) => project.id !== id)),
      /** 换主 Agent。新的主 Agent 不再是成员，一个项目始终只有一个。 */
      setLead: (id: string, leadId: string) =>
        patchProject(id, (project) =>
          addMessage({ ...project, leadId, members: project.members.filter((member) => member.agentId !== leadId) }, { id: uid("msg"), at: Date.now(), kind: "event", text: `主 Agent 换成了 ${findWorkAgent(agents, leadId).name}` }),
        ),
      send: (id: string, text: string, mode: ApprovalMode) =>
        patchProject(id, (project) => addMessage(addMessage(project, { id: uid("msg"), at: Date.now(), kind: "user", text }), leadMessage(project, agents, text, mode, planWork(project, text, agents)))),
      startSuggestions: (id: string, messageId: string, picked: Suggestion[]) =>
        patchProject(id, (project) => {
          const message = project.messages.find((item) => item.id === messageId);
          if (message?.kind !== "report") return project;
          const tasks = picked.filter((item) => !message.started?.includes(item.id));
          if (!tasks.length) return project;
          const marked = { ...project, messages: project.messages.map((item) => (item.id === messageId ? { ...message, started: [...(message.started ?? []), ...tasks.map((task) => task.id)] } : item)) };
          const text = tasks.length > 1 ? `开了 ${tasks.length} 个任务，同时做。` : `开始做“${tasks[0].title}”。`;
          return addMessage(marked, leadMessage(project, agents, "", "default", { steps: [{ kind: "answer", id: "answer", text }], action: { tasks } }));
        }),
      runSchedule: (id: string, scheduleId: string) =>
        patchProject(id, (project) => {
          const schedule = project.schedules.find((item) => item.id === scheduleId);
          if (!schedule) return project;
          const now = Date.now();
          const marked = { ...project, schedules: project.schedules.map((item) => (item.id === scheduleId ? { ...item, lastRunAt: now } : item)) };
          return addMessage(
            addMessage(marked, { id: uid("msg"), at: now, kind: "event", text: `定时任务“${schedule.title}”开始了` }),
            leadMessage(project, agents, schedule.content, "default", { ...planWork(project, schedule.content, agents), origin: "schedule" }),
          );
        }),
      decide: (id: string, runId: string, decision: ApprovalDecision) =>
        patchProject(id, (project) => {
          const task = project.tasks.find((item) => currentTurn(item).run.id === runId);
          if (!task || taskState(task) !== "approve") return project;
          const decided = decideRun(currentTurn(task).run, decision);
          return patchTask(project, task.id, (item) => ({ ...patchLastRun(item, () => decided.run), allowed: Array.from(new Set([...item.allowed, ...decided.allow])) }));
        }),
      /** 直接对任务里的 Agent 说话。 */
      sendToTask: (id: string, taskId: string, text: string) => patchProject(id, (project) => followUp(project, taskId, "me", text, project.tasks.find((task) => task.id === taskId)?.mode ?? "default", agents)),
      stopTask: (id: string, taskId: string) => patchProject(id, (project) => patchTask(project, taskId, (task) => patchLastRun(task, (run) => ({ ...run, status: "stopped" })))),
      /** 停下或离线后接着做。返回是否真的开始了。 */
      resumeTask(id: string, task: ProjectTask) {
        const online = findWorkAgent(agents, task.agentId).online;
        if (online) patchProject(id, (project) => patchTask(project, task.id, (item) => patchLastRun(item, (run) => ({ ...run, status: stuckOnApproval(run, item.allowed) ? "waiting" : "running" }))));
        return online;
      },
      /** 换一个 Agent 从头做。 */
      reassign: (id: string, taskId: string, agentId: string) =>
        patchProject(id, (project) =>
          patchTask(project, taskId, (task) => {
            const agent = findWorkAgent(agents, agentId);
            const run = newRun(agent, task.brief, task.mode, { steps: stepsForTask(project, task, agent) });
            const started = task.turns.filter((turn) => turn.run.status !== "offline");
            return { ...addTurn({ ...task, turns: started }, newTurn("brief", "lead", run)), agentId, allowed: [] };
          }),
        ),
      closeTask: (id: string, taskId: string) =>
        patchProject(id, (project) => {
          const next = patchTask(project, taskId, (task) => ({ ...task, idle: false, closed: true }));
          return summarize(next, next.tasks.find((task) => task.id === taskId)?.batchId, agents);
        }),
      moveChat(id: string, chat: WorkThread) {
        const project = store.get().find((item) => item.id === id);
        if (!project) return undefined;
        const moved = moveIn(project, chat);
        patchProject(id, () => moved.project);
        return moved.taskId;
      },
    }),
    [agents],
  );
  return { projects, trials: all, agents, ...actions };
}
