"use client";

import { Tabs } from "@arco-design/web-react";
import { AttachmentFileBadge } from "@/components/claw-client/conversation-events";
import type { SidebarFileRequest } from "@/components/claw-client/personal-chat-context";
import { mergeFiles } from "@/components/claw-client/work/run-engine";
import { findWorkAgent } from "@/components/claw-client/work/work-agents";
import { FilesTab } from "./files-tab";
import { PanelDetail, TEXT_BUTTON } from "./panel-parts";
import { useProjects } from "./project-store";
import { taskFiles, type Project } from "./project-types";
import { TaskThread } from "./task-thread";
import { TasksTab } from "./tasks-tab";

export type ProjectTab = "tasks" | "files";

/** 右侧停在哪里：页签，或者点进去的任务、文件。 */
export interface PanelView {
  tab: ProjectTab;
  taskId?: string;
  file?: SidebarFileRequest;
  /** 任务会话展开到整页 */
  expanded?: boolean;
}

/** 打开的是任务的产物时，可以加入资料给别的任务用。 */
function AddToFiles({ project, file }: { project: Project; file: SidebarFileRequest }) {
  const { agents, updateProject } = useProjects();
  const same = (item: SidebarFileRequest) => item.name === file.name && item.content === file.content;
  const output = project.tasks.flatMap((task) => taskFiles(task, findWorkAgent(agents, task.agentId).name)).find(same);
  if (!output) return null;
  if (project.files.some(same)) return <span className="shrink-0 px-1.5 text-[12px] text-[#646c85]">已在资料里</span>;
  return (
    <button type="button" className={TEXT_BUTTON} onClick={() => updateProject(project.id, { files: mergeFiles(project.files, [output]) })}>
      加入资料
    </button>
  );
}

/** 项目右侧：任务和资料。点开任务或文件时换成详情。 */
export function ProjectPanel({ project, view, onChange }: { project: Project; view: PanelView; onChange: (view: PanelView) => void }) {
  const task = project.tasks.find((item) => item.id === view.taskId);
  const openFile = (file: SidebarFileRequest) => onChange({ ...view, file });

  if (view.file) {
    return (
      <PanelDetail title={view.file.name} icon={<AttachmentFileBadge name={view.file.name} />} extra={view.tab === "tasks" ? <AddToFiles project={project} file={view.file} /> : null} onBack={() => onChange({ ...view, file: undefined })}>
        <pre className="min-h-0 flex-1 overflow-auto px-4 py-4 font-mono text-[13px] leading-6 whitespace-pre-wrap text-[#292f42]">{view.file.content || "这个文件不能在这里预览"}</pre>
      </PanelDetail>
    );
  }
  if (task) return <TaskThread key={task.id} project={project} task={task} expanded={Boolean(view.expanded)} onExpand={(expanded) => onChange({ ...view, expanded })} onBack={() => onChange({ tab: "tasks" })} onOpenFile={openFile} />;
  return (
    <div className="flex h-full min-h-0 flex-col">
      <Tabs activeTab={view.tab} onChange={(key) => onChange({ tab: key as ProjectTab })} className="shrink-0 [&_.arco-tabs-content]:hidden">
        <Tabs.TabPane key="tasks" title={`任务 ${project.tasks.length}`} />
        <Tabs.TabPane key="files" title={`资料 ${project.files.length}`} />
      </Tabs>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {view.tab === "tasks" ? <TasksTab project={project} onOpen={(taskId) => onChange({ tab: "tasks", taskId })} onOpenFile={openFile} /> : <FilesTab project={project} onOpenFile={openFile} />}
      </div>
    </div>
  );
}
