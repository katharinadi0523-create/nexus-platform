"use client";

import { useState } from "react";
import { Input } from "@arco-design/web-react";
import { Clock } from "lucide-react";
import { AttachmentFileBadge } from "@/components/claw-client/conversation-events";
import type { SidebarFileRequest } from "@/components/claw-client/personal-chat-context";
import { AgentMark } from "@/components/claw-client/work/agent-mark";
import { mergeFiles } from "@/components/claw-client/work/run-engine";
import { findWorkAgent, nameWithDevice } from "@/components/claw-client/work/work-agents";
import { formatWorkTime } from "@/components/claw-client/work/work-format";
import { runToItems } from "@/components/claw-client/work/work-types";
import { LIST, PanelSection, TEXT_BUTTON } from "./panel-parts";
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

const OUTPUTS_SHOWN = 2;
const SEARCH_FROM = 5;

/** 正在做的写现在这一步，其他写时间。 */
function progressOf(task: ProjectTask) {
  const item = taskState(task) === "running" ? runToItems(currentTurn(task).run).at(-1) : undefined;
  if (item?.kind === "event") return item.runningName;
  if (item?.kind === "thinking") return "正在思考";
  return formatWorkTime(task.updatedAt);
}

/** 各个任务交出来的文件。要给别的任务用，就加入资料。 */
function Outputs({ project, onOpenFile }: { project: Project; onOpenFile: (file: SidebarFileRequest) => void }) {
  const { agents, updateProject } = useProjects();
  const [all, setAll] = useState(false);
  const outputs = project.tasks.flatMap((task) => taskFiles(task, findWorkAgent(agents, task.agentId).name).map((file) => ({ file, task }))).sort((a, b) => b.file.at - a.file.at);
  if (!outputs.length) return null;
  return (
    <PanelSection
      title={`产物 ${outputs.length}`}
      action={
        outputs.length > OUTPUTS_SHOWN ? (
          <button type="button" className={TEXT_BUTTON} onClick={() => setAll(!all)}>
            {all ? "收起" : "查看全部"}
          </button>
        ) : null
      }
    >
      <ul className={LIST}>
        {(all ? outputs : outputs.slice(0, OUTPUTS_SHOWN)).map(({ file, task }) => {
          const added = project.files.some((item) => item.name === file.name && item.content === file.content);
          return (
            <li key={file.id} className="flex items-center gap-2.5 px-3 py-2">
              <AttachmentFileBadge name={file.name} />
              <button type="button" onClick={() => onOpenFile(file)} className="min-w-0 flex-1 text-left hover:text-[#184ff2]">
                <span className="block truncate text-[14px] leading-[22px]">{file.name}</span>
                <span className="block truncate text-[12px] leading-[18px] text-[#646c85]">{task.title}</span>
              </button>
              {added ? (
                <span className="shrink-0 px-1.5 text-[12px] text-[#646c85]">已在资料里</span>
              ) : (
                <button type="button" className={TEXT_BUTTON} aria-label={`把 ${file.name} 加入资料`} onClick={() => updateProject(project.id, { files: mergeFiles(project.files, [file]) })}>
                  加入资料
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </PanelSection>
  );
}

export function TasksTab({ project, onOpen, onOpenFile }: { project: Project; onOpen: (taskId: string) => void; onOpenFile: (file: SidebarFileRequest) => void }) {
  const { agents } = useProjects();
  const [query, setQuery] = useState("");
  if (!project.tasks.length) return <p className="py-8 text-center text-[14px] leading-[22px] text-[#646c85]">还没有任务。在左边说要做什么，主 Agent 会开任务去做。</p>;
  const word = query.trim().toLowerCase();
  const found = project.tasks.filter((task) => `${task.title}${findWorkAgent(agents, task.agentId).name}`.toLowerCase().includes(word));
  return (
    <div className="space-y-5">
      <Outputs project={project} onOpenFile={onOpenFile} />
      {project.tasks.length >= SEARCH_FROM ? <Input.Search allowClear value={query} onChange={setQuery} placeholder="搜索任务或 Agent" aria-label="搜索任务" /> : null}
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
