"use client";

import { useState } from "react";
import { Input } from "@arco-design/web-react";
import { Clock } from "lucide-react";
import type { SidebarFileRequest } from "@/components/claw-client/personal-chat-context";
import { AgentMark } from "@/components/claw-client/work/agent-mark";
import { findWorkAgent, nameWithDevice } from "@/components/claw-client/work/work-agents";
import { formatWorkTime } from "@/components/claw-client/work/work-format";
import { runToItems } from "@/components/claw-client/work/work-types";
import { OutputThumbs } from "./output-thumbs";
import { LIST, PanelSection } from "./panel-parts";
import { StatusLabel, taskLabel } from "./project-status";
import { useProjects } from "./project-store";
import { currentTurn, IN_PROGRESS, NEEDS_ME, taskFiles, taskState, type Project, type ProjectTask, type TaskState } from "./project-types";

const GROUPS: Array<{ title: string; states: TaskState[] }> = [
  { title: "等你处理", states: NEEDS_ME },
  { title: "等你看", states: ["ready"] },
  { title: "进行中", states: IN_PROGRESS },
  { title: "空闲", states: ["idle", "stopped"] },
  { title: "已完成", states: ["done"] },
];

const SEARCH_FROM = 5;

/** 正在做的写现在这一步，其他写时间。 */
function progressOf(task: ProjectTask) {
  const item = taskState(task) === "running" ? runToItems(currentTurn(task).run).at(-1) : undefined;
  if (item?.kind === "event") return item.runningName;
  if (item?.kind === "thinking") return "正在思考";
  return formatWorkTime(task.updatedAt);
}

export function TasksTab({ project, onOpen, onOpenFile }: { project: Project; onOpen: (taskId: string) => void; onOpenFile: (file: SidebarFileRequest) => void }) {
  const { agents } = useProjects();
  const [query, setQuery] = useState("");
  if (!project.tasks.length) return <p className="py-8 text-center text-[14px] leading-[22px] text-[#646c85]">还没有任务。在左边说要做什么，主智能体会开任务去做。</p>;
  const word = query.trim().toLowerCase();
  const found = project.tasks.filter((task) => `${task.title}${findWorkAgent(agents, task.agentId).name}`.toLowerCase().includes(word));
  return (
    <div className="space-y-5">
      {project.tasks.length >= SEARCH_FROM ? <Input.Search allowClear value={query} onChange={setQuery} placeholder="搜索任务或智能体" aria-label="搜索任务" /> : null}
      {!found.length ? <p className="py-6 text-center text-[14px] leading-[22px] text-[#646c85]">没有匹配的任务</p> : null}
      {GROUPS.map((group) => {
        const tasks = found.filter((task) => group.states.includes(taskState(task))).sort((a, b) => b.updatedAt - a.updatedAt);
        return tasks.length ? (
          <PanelSection key={group.title} title={`${group.title} ${tasks.length}`}>
            <ul className={LIST}>
              {tasks.map((task) => {
                const agent = findWorkAgent(agents, task.agentId);
                return (
                  <li key={task.id}>
                    <button type="button" onClick={() => onOpen(task.id)} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left hover:bg-[#fafbfe]">
                      <AgentMark agent={agent} size={24} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span className="truncate text-[14px] leading-[22px] text-[#292f42]">{task.title}</span>
                          {task.origin === "schedule" ? <Clock className="h-3.5 w-3.5 shrink-0 text-[#646c85]" aria-label="定时任务" /> : null}
                        </span>
                        <span className="block truncate text-[12px] leading-[18px] text-[#646c85]">
                          {nameWithDevice(agent)} · {progressOf(task)}
                        </span>
                      </span>
                      <StatusLabel label={taskLabel(task)} />
                    </button>
                    <OutputThumbs files={taskFiles(task, agent.name)} onOpen={onOpenFile} />
                  </li>
                );
              })}
            </ul>
          </PanelSection>
        ) : null;
      })}
    </div>
  );
}
