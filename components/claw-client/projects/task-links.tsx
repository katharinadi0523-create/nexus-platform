"use client";

import { Popover } from "@arco-design/web-react";
import { Check, CornerDownRight, X } from "lucide-react";
import { AgentMark, WorkAgentSource } from "@/components/claw-client/work/agent-mark";
import { findWorkAgent, nameWithDevice, type WorkAgent } from "@/components/claw-client/work/work-agents";
import { runToItems } from "@/components/claw-client/work/work-types";
import { StatusLabel, taskLabel } from "./project-status";
import { currentTurn, type ProjectTask } from "./project-types";

/** 鼠标停上去看它做到哪一步。 */
function StepList({ task }: { task: ProjectTask }) {
  const { run } = currentTurn(task);
  const items = runToItems(run).filter((item) => item.kind === "thinking" || item.kind === "event" || item.kind === "delivery");
  if (!items.length) return <p className="text-[13px] leading-5 text-[#646c85]">还没有开始</p>;
  return (
    <ol className="w-[280px] space-y-1.5">
      {items.map((item, index) => {
        const current = index === items.length - 1 && (run.status === "running" || run.status === "waiting");
        const text = item.kind === "thinking" ? "思考" : item.kind === "delivery" ? `交付「${item.card.title}」` : item.kind === "event" ? (current ? item.runningName : item.name) : "";
        const failed = item.kind === "event" && item.ok === false;
        return (
          <li key={item.id} className="flex items-start gap-2 text-[13px] leading-5 text-[#292f42]">
            <span className="flex h-5 w-3.5 shrink-0 items-center justify-center">
              {current ? <span className="h-1.5 w-1.5 rounded-full bg-[#184ff2]" /> : failed ? <X className="h-3.5 w-3.5 text-[#646c85]" /> : <Check className="h-3.5 w-3.5 text-[#0cbf92]" />}
            </span>
            <span className="min-w-0 break-words">{text}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** 主对话里的任务：一行一个，点开在右侧看完整会话。 */
export function TaskLinks({ tasks, agents, onOpen }: { tasks: ProjectTask[]; agents: WorkAgent[]; onOpen: (taskId: string) => void }) {
  return tasks.length ? (
    <ul className="space-y-1">
      {tasks.map((task) => {
        const agent = findWorkAgent(agents, task.agentId);
        return (
          <li key={task.id}>
            <Popover trigger="hover" position="bl" content={<StepList task={task} />}>
              <button type="button" onClick={() => onOpen(task.id)} className="flex h-9 w-full items-center gap-2 rounded-[8px] border border-[#ebeef5] bg-white px-3 text-left hover:bg-[#fafbfe]">
                <CornerDownRight className="h-3.5 w-3.5 shrink-0 text-[#9ca3b8]" />
                <span className="min-w-0 truncate text-[14px] leading-[22px] text-[#0f131f]">{task.title}</span>
                <span className="flex min-w-0 flex-1 items-center gap-1.5 text-[12px] leading-[18px] text-[#646c85]">
                  <AgentMark agent={agent} size={16} />
                  <span className="truncate">{nameWithDevice(agent)}</span>
                  <WorkAgentSource agent={agent} small />
                </span>
                <StatusLabel label={taskLabel(task)} />
              </button>
            </Popover>
          </li>
        );
      })}
    </ul>
  ) : null;
}
