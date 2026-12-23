"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ApprovalCard } from "@/components/claw-client/approval/approval-card";
import { UserMessageEvent } from "@/components/claw-client/conversation-events";
import { ExecutionTurn } from "@/components/claw-client/execution-process/execution-turn";
import type { TurnState } from "@/components/claw-client/execution-process/model";
import type { SidebarFileRequest } from "@/components/claw-client/personal-chat-context";
import { AgentMark } from "./agent-mark";
import { TaskCard } from "./task-card";
import { findWorkAgent, type WorkAgent } from "./work-agents";
import { WorkComposer } from "./work-composer";
import { useWork } from "./work-store";
import { LEAD_CLAW_ID, pendingApprovals, runToItems, type WorkRun, type WorkStep, type WorkThread } from "./work-types";

const TURN_STATE: Record<WorkRun["status"], TurnState> = { running: "running", waiting: "waiting", done: "done", offline: "stopped", stopped: "stopped" };

/** 一轮执行的过程和结论。 */
export function RunTurn({ run, agent, expanded, avatar, timestamp, onOpenFile }: { run: WorkRun; agent: WorkAgent; expanded?: boolean; avatar?: ReactNode; timestamp?: string; onOpenFile?: (file: SidebarFileRequest) => void }) {
  const live = run.status === "running" || run.status === "waiting";
  if (run.status === "offline") return <p className="px-1 text-[14px] leading-6 text-[#646c85]">{agent.name} 离线，还没有开始。</p>;
  return (
    <ExecutionTurn
      items={runToItems(run)}
      runningId={live ? (run.steps[run.shown - 1]?.id ?? null) : null}
      state={TURN_STATE[run.status]}
      elapsed={Math.max(1, run.seconds)}
      ticking={run.status === "running"}
      defaultExpanded={expanded}
      avatar={avatar ?? <AgentMark agent={agent} size={24} />}
      timestamp={timestamp}
      onOpenFile={onOpenFile}
    />
  );
}

/** 审批时要让人看清的命令、文件或网址。 */
export function stepDetail(step: WorkStep) {
  if (step.kind !== "event") return undefined;
  if (step.detail?.type === "command") return step.detail.command;
  if (step.detail?.type === "file") return step.detail.path;
  if (step.detail?.type === "raw") return step.detail.input;
  return undefined;
}

/** 普通对话：消息、审批卡和输入框。 */
export function WorkThreadView({
  thread,
  members,
  empty,
  onOpenTask,
  onOpenFile,
  onOpenWorkspace,
}: {
  thread: WorkThread;
  /** 能接任务的 Agent */
  members: WorkAgent[];
  empty?: ReactNode;
  onOpenTask: (taskId: string) => void;
  onOpenFile?: (file: SidebarFileRequest) => void;
  onOpenWorkspace?: () => void;
}) {
  const { agents, send, decide, retry } = useWork();
  const [draft, setDraft] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const lead = findWorkAgent(agents, thread.leadId);
  const approvals = pendingApprovals(thread);
  const approval = approvals[0];
  const asking = approval ? findWorkAgent(agents, approval.agentId) : undefined;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [thread.messages.length, approval?.runId]);

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-white">
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto flex w-full max-w-[800px] flex-col gap-5">
          {!thread.messages.length ? empty : null}
          {thread.messages.map((message) => {
            if (message.kind === "user") return <UserMessageEvent key={message.id} content={message.text} />;
            if (message.kind === "lead") {
              return (
                <div key={message.id} className="space-y-1">
                  {thread.leadId !== LEAD_CLAW_ID ? <div className="px-1 text-[12px] text-[#646c85]">{lead.name}</div> : null}
                  <RunTurn run={message.run} agent={lead} onOpenFile={onOpenFile} />
                </div>
              );
            }
            const task = thread.tasks.find((item) => item.id === message.taskId);
            return task ? (
              <TaskCard key={message.id} task={task} agents={agents} onOpen={() => onOpenTask(task.id)} onOpenFile={onOpenFile} onRetry={() => retry(thread.id, task)} />
            ) : null;
          })}
        </div>
      </div>
      <div className="shrink-0 px-6 pb-4">
        <div className="mx-auto w-full max-w-[800px] space-y-3">
          {approval && asking ? (
            <ApprovalCard
              key={`${approval.runId}-${approval.step.id}`}
              agentName={asking.name}
              place={asking.note}
              asks={approval.asks}
              detail={stepDetail(approval.step)}
              hint={approvals.length > 1 ? `后面还有 ${approvals.length - 1} 项` : undefined}
              onDecide={(decision) => decide(thread.id, approval.runId, decision)}
            />
          ) : null}
          <WorkComposer
            scopeKey={thread.id}
            members={members}
            value={draft}
            onChange={setDraft}
            onSend={(text, mode) => send(thread.id, text, mode)}
            onOpenWorkspace={onOpenWorkspace}
          />
        </div>
      </div>
    </div>
  );
}
