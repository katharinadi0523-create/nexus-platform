"use client";

import { useMemo } from "react";
import { usePersonalChatContext } from "@/components/claw-client/personal-chat-context";
import { PersonalConversationShell } from "@/components/claw-client/personal-conversation-shell";
import type { ConversationPanelFile, ConversationPanelTask } from "@/components/claw-client/personal-conversation-side-panel";
import { MoveChatMenu } from "@/components/claw-client/projects/move-chat-menu";
import { findWorkAgent, type WorkAgent } from "./work-agents";
import { useWork } from "./work-store";
import { WorkThreadView } from "./work-thread-view";
import { currentRun, runToItems, type RunStatus, type WorkRun, type WorkTask, type WorkThread } from "./work-types";

const PANEL_STATUS: Record<RunStatus, ConversationPanelTask["status"]> = { running: "running", waiting: "running", done: "done", offline: "pending", stopped: "failed" };

function roundState(run: WorkRun) {
  if (run.status === "running" || run.status === "waiting" || run.status === "done") return run.status;
  return "stopped";
}

/** 右侧面板沿用现有的子智能体视图，每个任务是一条，任务里的每一轮单独列出。 */
function toPanelTask(task: WorkTask, agents: WorkAgent[]): ConversationPanelTask {
  const agent = findWorkAgent(agents, task.agentId);
  return {
    id: task.id,
    title: task.title,
    agentName: agent.name,
    agentRole: task.title,
    kind: "subagent",
    status: PANEL_STATUS[currentRun(task).status],
    updatedAt: task.updatedAt,
    rounds: task.runs.map((run) => ({ id: run.id, prompt: run.prompt, items: runToItems(run), elapsed: run.seconds, state: roundState(run) })),
  };
}

function toOutputs(thread: WorkThread): ConversationPanelFile[] {
  return thread.tasks.flatMap((task) =>
    task.runs.flatMap((run) =>
      run.steps.slice(0, run.shown).flatMap((step) =>
        step.kind === "delivery" && step.card.type === "file" && run.status === "done"
          ? [{ id: `${run.id}-${step.id}`, name: step.card.title, path: `对话产物 / ${thread.title} / ${step.card.title}`, size: step.card.size ?? "", format: step.card.format, content: step.card.content, source: task.title, status: "new" as const, updatedAt: task.updatedAt }]
          : [],
      ),
    ),
  );
}

function ChatBody({ thread, agents }: { thread: WorkThread; agents: WorkAgent[] }) {
  const chat = usePersonalChatContext();
  const members = useMemo(() => agents.filter((agent) => agent.id !== thread.leadId), [agents, thread.leadId]);
  return (
    <WorkThreadView
      thread={thread}
      members={members}
      onOpenTask={(taskId) => chat?.openSubAgentInSidebar?.(taskId)}
      onOpenFile={chat?.openFileInSidebar}
      onOpenWorkspace={chat?.openWorkspaceInSidebar}
    />
  );
}

/** 普通对话：和一个 Agent 聊，可以 @ 其他 Agent 派任务。 */
export function WorkChatPage({ thread }: { thread: WorkThread }) {
  const { agents } = useWork();
  const lead = findWorkAgent(agents, thread.leadId);
  const panelTasks = useMemo(() => thread.tasks.map((task) => toPanelTask(task, agents)), [agents, thread.tasks]);
  const outputs = useMemo(() => toOutputs(thread), [thread]);
  return (
    <PersonalConversationShell
      title={thread.title}
      outputs={outputs}
      agents={panelTasks}
      leadAgentName={lead.name}
      leadAgentStatus={thread.tasks.some((task) => currentRun(task).status === "running") ? "正在执行步骤" : "等待后续指令"}
      headerActions={<MoveChatMenu chat={thread} />}
    >
      <ChatBody thread={thread} agents={agents} />
    </PersonalConversationShell>
  );
}
