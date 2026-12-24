"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@arco-design/web-react";
import { ApprovalCard } from "@/components/claw-client/approval/approval-card";
import { UserMessageEvent } from "@/components/claw-client/conversation-events";
import type { SidebarFileRequest } from "@/components/claw-client/personal-chat-context";
import { AgentMark, WorkAgentSource } from "@/components/claw-client/work/agent-mark";
import { findWorkAgent } from "@/components/claw-client/work/work-agents";
import { WorkComposer } from "@/components/claw-client/work/work-composer";
import { formatWorkTime } from "@/components/claw-client/work/work-format";
import { stepDetail } from "@/components/claw-client/work/work-thread-view";
import { FileChips } from "./panel-parts";
import { useProjects } from "./project-store";
import { projectApprovals, runText, type Project, type ProjectMessage } from "./project-types";
import { SuggestionCard } from "./suggestion-card";
import { TaskLinks } from "./task-links";

const SAME_SPEECH_MS = 5 * 60 * 1000;

/** 主 Agent 接着说的话不重复写名字；隔得久了再写一次，好看出时间。 */
function startsSpeech(message: ProjectMessage, before: ProjectMessage | undefined) {
  return !before || before.kind === "user" || before.kind === "event" || message.at - before.at > SAME_SPEECH_MS;
}

/** 主对话：你只和主 Agent 说话。过程在各自的任务里，这里只有安排、结论和要你定的事。 */
export function ProjectConversation({ project, onOpenTask, onOpenFile, onOpenFiles }: { project: Project; onOpenTask: (taskId: string) => void; onOpenFile: (file: SidebarFileRequest) => void; onOpenFiles: () => void }) {
  const { agents, send, decide, startSuggestions, updateProject } = useProjects();
  const [draft, setDraft] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const lead = findWorkAgent(agents, project.leadId);
  const members = useMemo(() => agents.filter((agent) => project.members.some((member) => member.agentId === agent.id)), [agents, project.members]);
  const approvals = projectApprovals(project);
  const approval = approvals[0];
  const asking = approval ? findWorkAgent(agents, approval.task.agentId) : undefined;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [project.messages.length, project.tasks.length, approval?.runId]);

  const renderMessage = (message: ProjectMessage, before: ProjectMessage | undefined) => {
    if (message.kind === "user") return <UserMessageEvent content={message.text} />;
    if (message.kind === "event") {
      const { taskId } = message;
      return (
        <p className="text-center text-[12px] leading-[18px] text-[#646c85]">
          {taskId ? (
            <button type="button" onClick={() => onOpenTask(taskId)} className="hover:text-[#184ff2]">
              {message.text}
            </button>
          ) : (
            message.text
          )}
          {` · ${formatWorkTime(message.at)}`}
        </p>
      );
    }
    const task = message.kind === "report" ? project.tasks.find((item) => item.id === message.taskId) : undefined;
    const text = message.kind === "report" ? message.text : runText(message.run);
    return (
      <div>
        {startsSpeech(message, before) ? (
          <div className="mb-2 flex items-center gap-2 text-[14px] leading-[22px]">
            <AgentMark agent={lead} size={24} />
            <span className="truncate font-medium text-[#0f131f]">{lead.name}</span>
            <WorkAgentSource agent={lead} />
            <span className="text-[12px] text-[#646c85]">{formatWorkTime(message.at)}</span>
          </div>
        ) : null}
        <div className="space-y-3 pl-8">
          {text ? (
            <p className="text-[14px] leading-6 whitespace-pre-line text-[#0f131f]">
              {task ? (
                <>
                  <button type="button" onClick={() => onOpenTask(task.id)} className="font-medium text-[#184ff2] hover:underline">
                    {task.title}
                  </button>
                  ：
                </>
              ) : null}
              {text}
            </p>
          ) : (
            <p className="animate-pulse text-[14px] leading-6 text-[#646c85]">{project.paused ? "已暂停" : "正在想怎么安排"}</p>
          )}
          {message.kind === "report" ? <FileChips files={message.files} onOpen={onOpenFile} /> : null}
          {message.kind === "report" && message.suggestions?.length ? <SuggestionCard suggestions={message.suggestions} started={message.started ?? []} agents={agents} onStart={(picked) => startSuggestions(project.id, message.id, picked)} /> : null}
          {message.kind === "lead" ? <TaskLinks tasks={project.tasks.filter((item) => message.taskIds?.includes(item.id))} agents={agents} onOpen={onOpenTask} /> : null}
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-white">
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto flex w-full max-w-[800px] flex-col gap-5">
          {project.messages.map((message, index) => (
            <div key={message.id}>{renderMessage(message, project.messages[index - 1])}</div>
          ))}
        </div>
      </div>
      <div className="shrink-0 px-6 pb-4">
        <div className="mx-auto w-full max-w-[800px] space-y-3">
          {project.paused ? (
            <div className="flex items-center justify-between gap-3 rounded-[12px] border border-[#ebeef5] bg-[#fafbfe] px-4 py-2.5">
              <p className="text-[14px] leading-[22px] text-[#292f42]">项目已暂停，任务都停在当前这一步。</p>
              <Button size="small" type="secondary" onClick={() => updateProject(project.id, { paused: false })}>
                继续
              </Button>
            </div>
          ) : null}
          {approval && asking ? (
            <ApprovalCard
              key={`${approval.runId}-${approval.step.id}`}
              agentName={asking.name}
              place={`${asking.note} · ${approval.task.title}`}
              asks={approval.asks}
              detail={stepDetail(approval.step)}
              hint={approvals.length > 1 ? `后面还有 ${approvals.length - 1} 项` : undefined}
              onDecide={(decision) => decide(project.id, approval.runId, decision)}
            />
          ) : null}
          <WorkComposer
            scopeKey={project.id}
            members={members}
            value={draft}
            onChange={setDraft}
            onSend={(text, mode) => send(project.id, text, mode)}
            placeholder={members.length ? `把事情交给 ${lead.name}，用 @ 指定谁来做` : `把事情交给 ${lead.name}`}
            onOpenWorkspace={onOpenFiles}
          />
        </div>
      </div>
    </div>
  );
}
