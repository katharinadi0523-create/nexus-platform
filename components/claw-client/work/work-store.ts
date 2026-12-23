"use client";

import { useEffect, useMemo } from "react";
import { createBrowserStore } from "@/lib/agentos/browser-store";
import { renameLocalAgent } from "@/lib/agentos/my-devices";
import { leadPlan, stepsFor, titleFrom } from "@/lib/mock/claw-client/work-scripts";
import { WORK_THREADS } from "@/lib/mock/claw-client/work-threads";
import { renameInProjects } from "@/components/claw-client/projects/project-store";
import { agentNameSwapper, decideRun, newRun, renameInRun, stepRun, uid } from "./run-engine";
import { reportFinished } from "./run-report";
import { findWorkAgent, mentionedAgents, useWorkAgents, type WorkAgent } from "./work-agents";
import { currentRun, threadRuns, type ApprovalDecision, type ApprovalMode, type WorkMessage, type WorkRun, type WorkTask, type WorkThread } from "./work-types";

/** 以前项目也存在这里，现在单独存，读的时候去掉。 */
const store = createBrowserStore<WorkThread[]>("claw-client.work.v3", WORK_THREADS, (stored) => stored.filter((thread) => !("project" in thread && thread.project)));

function newTask(agent: WorkAgent, title: string, prompt: string, mode: ApprovalMode, batchId?: string): WorkTask {
  const now = Date.now();
  return { id: uid("task"), title, agentId: agent.id, batchId, createdAt: now, updatedAt: now, runs: [newRun(agent, prompt, mode, { steps: stepsFor(agent, prompt) })] };
}

function withTasks(thread: WorkThread, tasks: WorkTask[]): WorkThread {
  const now = Date.now();
  return {
    ...thread,
    tasks: [...thread.tasks, ...tasks],
    messages: [...thread.messages, ...tasks.map<WorkMessage>((task) => ({ id: uid("msg"), kind: "task", taskId: task.id, at: now }))],
    updatedAt: now,
  };
}

function patchThread(id: string, update: (thread: WorkThread) => WorkThread) {
  store.set((threads) => threads.map((thread) => (thread.id === id ? update(thread) : thread)));
}

/** 改某一轮执行，不管它在主对话里还是在任务里。 */
function patchRun(thread: WorkThread, runId: string, update: (run: WorkRun) => WorkRun): WorkThread {
  return {
    ...thread,
    updatedAt: Date.now(),
    messages: thread.messages.map((message) => (message.kind === "lead" && message.run.id === runId ? { ...message, run: update(message.run) } : message)),
    tasks: thread.tasks.map((task) =>
      task.runs.some((run) => run.id === runId) ? { ...task, updatedAt: Date.now(), runs: task.runs.map((run) => (run.id === runId ? update(run) : run)) } : task,
    ),
  };
}

function say(thread: WorkThread, text: string, mode: ApprovalMode, agents: WorkAgent[]): WorkThread {
  const now = Date.now();
  const { mentioned, rest } = mentionedAgents(text, agents.filter((agent) => agent.id !== thread.leadId));
  const spoken: WorkThread = { ...thread, updatedAt: now, messages: [...thread.messages, { id: uid("msg"), kind: "user", text, at: now }] };
  if (mentioned.length) {
    const batchId = mentioned.length > 1 ? uid("batch") : undefined;
    return withTasks(spoken, mentioned.map((agent) => newTask(agent, titleFrom(rest), rest || text, mode, batchId)));
  }
  const lead = findWorkAgent(agents, thread.leadId);
  const run = newRun(lead, text, mode, leadPlan(lead, text, agents));
  return { ...spoken, messages: [...spoken.messages, { id: uid("msg"), kind: "lead", run, at: now }] };
}

function advance(thread: WorkThread, run: WorkRun, agents: WorkAgent[]): WorkThread {
  const moved = stepRun(run, thread.allowed);
  let done = patchRun(thread, run.id, () => moved);
  if (moved.status !== "done") return done;
  if (run.plan) {
    const batchId = uid("batch");
    const tasks = run.plan.tasks.map((task) => newTask(findWorkAgent(agents, task.agentId), task.title, task.prompt, run.mode, batchId));
    return withTasks({ ...done, summaries: { ...done.summaries, [batchId]: run.plan.summary } }, tasks);
  }
  const batchId = done.tasks.find((task) => task.runs.some((item) => item.id === run.id))?.batchId;
  const summary = batchId ? done.summaries[batchId] : undefined;
  const finished = done.tasks.filter((task) => task.batchId === batchId).every((task) => currentRun(task).status === "done");
  if (batchId && summary && finished) {
    const summaryRun: WorkRun = { id: uid("run"), agentId: done.leadId, prompt: "", mode: run.mode, status: "done", shown: 1, seconds: 3, approved: [], denied: [], steps: [{ kind: "answer", id: "answer", text: summary }] };
    const rest = Object.fromEntries(Object.entries(done.summaries).filter(([key]) => key !== batchId));
    done = { ...done, summaries: rest, messages: [...done.messages, { id: uid("msg"), kind: "lead", run: summaryRun, at: Date.now() }] };
  }
  return done;
}

/** 改名后，对话里写过的“@旧名”“交给 旧名”一起换，同一个 Agent 不出现两个叫法。 */
function renameInThread(thread: WorkThread, swap: (text: string) => string): WorkThread {
  return {
    ...thread,
    messages: thread.messages.map((message) => {
      if (message.kind === "user") return { ...message, text: swap(message.text) };
      if (message.kind === "lead") return { ...message, run: renameInRun(message.run, swap) };
      return message;
    }),
  };
}

const STEP_MS = 1100;

/** 推动正在执行的任务往前走。放在工作台里，切到别的页面也继续。 */
export function useWorkProgress() {
  const agents = useWorkAgents();
  const threads = store.use();
  const running = threads.some((thread) => threadRuns(thread).some((run) => run.status === "running"));
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      const before = store.get();
      store.set((current) =>
        current.map((thread) => threadRuns(thread).filter((run) => run.status === "running").reduce((next, run) => advance(next, run, agents), thread)),
      );
      reportFinished("对话", before.flatMap(threadRuns), store.get().flatMap(threadRuns), agents);
    }, STEP_MS);
    return () => window.clearInterval(timer);
  }, [agents, running]);
}

export function useWork() {
  const threads = store.use();
  const agents = useWorkAgents();
  const actions = useMemo(
    () => ({
      startChat(input: { text: string; leadId: string; mode: ApprovalMode }) {
        const id = uid("chat");
        const { rest } = mentionedAgents(input.text, agents);
        const thread: WorkThread = { id, title: titleFrom(rest), leadId: input.leadId, messages: [], tasks: [], allowed: [], summaries: {}, updatedAt: Date.now() };
        store.set((current) => [say(thread, input.text, input.mode, agents), ...current]);
        return id;
      },
      send: (threadId: string, text: string, mode: ApprovalMode) => patchThread(threadId, (thread) => say(thread, text, mode, agents)),
      /** 在任务自己的会话里继续说。 */
      sendToTask: (threadId: string, taskId: string, text: string, mode: ApprovalMode) =>
        patchThread(threadId, (thread) => ({
          ...thread,
          updatedAt: Date.now(),
          tasks: thread.tasks.map((task) => {
            if (task.id !== taskId) return task;
            const agent = findWorkAgent(agents, task.agentId);
            return { ...task, updatedAt: Date.now(), runs: [...task.runs, newRun(agent, text, mode, { steps: stepsFor(agent, text) })] };
          }),
        })),
      decide: (threadId: string, runId: string, decision: ApprovalDecision) =>
        patchThread(threadId, (thread) => {
          const run = threadRuns(thread).find((item) => item.id === runId);
          if (run?.status !== "waiting") return thread;
          const decided = decideRun(run, decision);
          const next = patchRun(thread, runId, () => decided.run);
          return decided.allow.length ? { ...next, allowed: Array.from(new Set([...next.allowed, ...decided.allow])) } : next;
        }),
      /** 设备重新上线后再试。返回是否真的开始了。 */
      retry(threadId: string, task: WorkTask) {
        const online = findWorkAgent(agents, task.agentId).online;
        if (online) patchThread(threadId, (thread) => patchRun(thread, currentRun(task).id, (run) => ({ ...run, status: "running" })));
        return online;
      },
      stop: (threadId: string, runId: string) => patchThread(threadId, (thread) => patchRun(thread, runId, (run) => ({ ...run, status: "stopped" }))),
      /** 给自己电脑上的 Agent 改名。 */
      renameAgent(agentId: string, name: string) {
        const from = findWorkAgent(agents, agentId).name;
        renameLocalAgent(agentId, name);
        const swap = agentNameSwapper(from, name, agents.map((agent) => agent.name));
        store.set((current) => current.map((thread) => renameInThread(thread, swap)));
        renameInProjects(from, name, swap);
      },
      remove: (threadId: string) => store.set((current) => current.filter((thread) => thread.id !== threadId)),
    }),
    [agents],
  );
  return { threads, agents, ...actions };
}
