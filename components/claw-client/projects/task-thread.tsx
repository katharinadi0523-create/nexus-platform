"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Input, Message } from "@arco-design/web-react";
import { Maximize2, Minimize2 } from "lucide-react";
import { ApprovalCard } from "@/components/claw-client/approval/approval-card";
import { UserMessageEvent } from "@/components/claw-client/conversation-events";
import type { SidebarFileRequest } from "@/components/claw-client/personal-chat-context";
import { AgentMark, AgentMeta } from "@/components/claw-client/work/agent-mark";
import { findWorkAgent, nameWithDevice } from "@/components/claw-client/work/work-agents";
import { formatWorkTime } from "@/components/claw-client/work/work-format";
import { RunTurn, stepDetail } from "@/components/claw-client/work/work-thread-view";
import { readsProject } from "@/lib/mock/claw-client/project-scripts";
import { cn } from "@/lib/utils";
import { AgentMenu } from "./agent-fields";
import { ICON_BUTTON, PanelDetail } from "./panel-parts";
import { StatusLabel, taskLabel } from "./project-status";
import { useProjects } from "./project-store";
import { currentTurn, isUnfinished, projectApprovals, taskState, type Project, type ProjectTask } from "./project-types";

/** 任务会话：主 Agent 的交代、执行过程和产物。可以直接对做事的 Agent 说话。 */
export function TaskThread({ project, task, expanded, onExpand, onBack, onOpenFile }: { project: Project; task: ProjectTask; expanded: boolean; onExpand: (expanded: boolean) => void; onBack: () => void; onOpenFile: (file: SidebarFileRequest) => void }) {
  const { agents, sendToTask, stopTask, resumeTask, reassign, closeTask, decide } = useProjects();
  const [text, setText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const agent = findWorkAgent(agents, task.agentId);
  const lead = findWorkAgent(agents, project.leadId);
  const state = taskState(task);
  const { run } = currentTurn(task);
  const approval = projectApprovals(project).find((item) => item.task.id === task.id);
  const resting = state === "ready" || state === "idle" || state === "stopped" || state === "offline";
  const others = [lead, ...agents.filter((item) => project.members.some((member) => member.agentId === item.id))].filter((item) => item.id !== task.agentId && item.online);
  const column = cn("w-full", expanded && "mx-auto max-w-[800px]");

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [run.id, run.shown, state]);

  const send = () => {
    const value = text.trim();
    if (!value || state === "offline") return;
    sendToTask(project.id, task.id, value);
    setText("");
  };
  const resume = () => {
    if (!resumeTask(project.id, task)) Message.info(`${nameWithDevice(agent)} 还是离线`);
  };

  return (
    <PanelDetail
      title={
        <span className="flex items-center gap-2">
          <span className="truncate">{task.title}</span>
          <span className="font-normal">
            <StatusLabel label={taskLabel(task)} />
          </span>
        </span>
      }
      note={<AgentMeta agent={agent}>{nameWithDevice(agent)}</AgentMeta>}
      icon={<AgentMark agent={agent} size={28} />}
      onBack={onBack}
      extra={
        <>
          {resting ? (
            <Button size="small" type="secondary" onClick={() => closeTask(project.id, task.id)}>
              {task.origin !== "moved" && run.status !== "done" ? "不做了" : "标为完成"}
            </Button>
          ) : null}
          <button type="button" onClick={() => onExpand(!expanded)} aria-label={expanded ? "收回右侧" : "展开到整页"} title={expanded ? "收回右侧" : "展开到整页"} className={ICON_BUTTON}>
            {expanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </>
      }
      footer={
        <footer className="shrink-0 border-t border-[#ebeef5] p-3">
          <div className={cn(column, "space-y-3")}>
            {approval ? <ApprovalCard key={`${approval.runId}-${approval.step.id}`} agentName={agent.name} place={agent.note} asks={approval.asks} detail={stepDetail(approval.step)} onDecide={(decision) => decide(project.id, approval.runId, decision)} /> : null}
            {state === "offline" || state === "stopped" ? (
              <div className="flex flex-wrap items-center gap-2 rounded-[8px] border border-[#ebeef5] bg-[#fafbfe] px-3 py-2">
                <span className="min-w-0 flex-1 text-[13px] leading-5 text-[#292f42]">{state === "offline" ? "上线后才能开始" : "停在这一步了"}</span>
                <Button size="small" type="secondary" onClick={resume}>
                  {state === "offline" ? "再试一次" : "接着做"}
                </Button>
                {task.origin !== "moved" ? (
                  <AgentMenu label="换一个智能体" agents={others} onPick={(id) => reassign(project.id, task.id, id)}>
                    <Button size="small" type="secondary">
                      换一个智能体
                    </Button>
                  </AgentMenu>
                ) : null}
              </div>
            ) : null}
            <div>
              <Input.TextArea
                value={text}
                onChange={setText}
                disabled={state === "offline"}
                autoSize={{ minRows: 2, maxRows: 6 }}
                placeholder={`直接对 ${agent.name} 说`}
                aria-label={`对 ${agent.name} 说`}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    send();
                  }
                }}
              />
              <div className="mt-2 flex justify-end gap-2">
                {state === "running" || state === "approve" ? (
                  <Button size="small" type="secondary" onClick={() => stopTask(project.id, task.id)}>
                    停止
                  </Button>
                ) : null}
                <Button size="small" type="primary" disabled={!text.trim() || state === "offline"} onClick={send}>
                  发送
                </Button>
              </div>
            </div>
          </div>
        </footer>
      }
    >
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <div className={cn(column, "space-y-5")}>
          {task.turns.map((turn, index) => (
            <div key={turn.run.id} className="space-y-3">
              {turn.run.prompt && turn.run.prompt !== task.turns[index - 1]?.run.prompt ? (
                <div>
                  {turn.from === "lead" ? <p className="mb-1 text-right text-[12px] leading-[18px] text-[#646c85]">{`${lead.name}${turn.kind === "redo" ? " 看了结果" : ""}`}</p> : null}
                  <UserMessageEvent content={turn.run.prompt} compact />
                  {turn.kind === "brief" && turn.run.agentId !== project.leadId ? (
                    <p className="mt-1 text-right text-[12px] leading-[18px] text-[#646c85]">{readsProject(findWorkAgent(agents, turn.run.agentId)) ? "能读项目的说明、资料和记忆" : "只拿到说明和点到的文件，读不到记忆"}</p>
                  ) : null}
                </div>
              ) : null}
              <RunTurn run={turn.run} agent={findWorkAgent(agents, turn.run.agentId)} expanded timestamp={formatWorkTime(turn.finishedAt ?? turn.at)} onOpenFile={onOpenFile} />
            </div>
          ))}
          {state === "ready" && isUnfinished(task) ? <p className="px-1 text-[13px] leading-5 text-[#646c85]">有操作被拒绝，没有做完。要重新做的话，直接在下面说。</p> : null}
        </div>
      </div>
    </PanelDetail>
  );
}
