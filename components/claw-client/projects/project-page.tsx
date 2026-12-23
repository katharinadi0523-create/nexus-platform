"use client";

import { useState } from "react";
import { FolderKanban, PanelRight, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { ProjectConversation } from "./project-conversation";
import { ProjectPanel, type PanelView } from "./project-panel";
import { ProjectSettings } from "./project-settings";
import { useProjects } from "./project-store";

const HEADER_BUTTON = "flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] text-[#292f42] hover:bg-[rgba(15,19,31,0.05)]";

/** 项目：左边和主 Agent 的对话，右边任务和资料。 */
export function ProjectPage({ projectId, initialTaskId }: { projectId: string | null; initialTaskId?: string | null }) {
  const { projects } = useProjects();
  const project = projects.find((item) => item.id === projectId);
  const [panelOpen, setPanelOpen] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [view, setView] = useState<PanelView>({ tab: "tasks", taskId: initialTaskId ?? undefined });

  if (!project) {
    return (
      <div className="flex h-full flex-col items-center justify-center text-center">
        <FolderKanban className="h-8 w-8 text-[#c3c7d4]" />
        <p className="mt-3 text-[14px] text-[#646c85]">这个项目不存在，或者已经删除</p>
      </div>
    );
  }

  const show = (next: PanelView) => {
    setView(next);
    setPanelOpen(true);
  };
  const full = panelOpen && Boolean(view.expanded && view.taskId);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex h-[52px] shrink-0 items-center gap-2 border-b border-[#ebeef5] px-4">
        <FolderKanban className="h-4 w-4 shrink-0 text-[#184ff2]" strokeWidth={1.75} />
        <h1 className="max-w-[50%] shrink-0 truncate text-[14px] font-semibold text-[#0f131f]">{project.title}</h1>
        <p className="min-w-0 flex-1 truncate pl-1 text-[13px] text-[#646c85]">{project.goal}</p>
        <button type="button" onClick={() => setSettingsOpen(true)} aria-label="项目设置" title="项目设置" className={HEADER_BUTTON}>
          <Settings className="h-4 w-4" strokeWidth={1.75} />
        </button>
        <button type="button" onClick={() => setPanelOpen((open) => !open)} aria-label={panelOpen ? "收起右侧" : "展开右侧"} title={panelOpen ? "收起右侧" : "展开右侧"} className={cn(HEADER_BUTTON, panelOpen && "bg-[rgba(15,19,31,0.05)]")}>
          <PanelRight className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </header>
      <div className="flex min-h-0 flex-1">
        <div className={cn("min-w-0 flex-1", full && "hidden")}>
          <ProjectConversation project={project} onOpenTask={(taskId) => show({ tab: "tasks", taskId })} onOpenFile={(file) => show({ ...view, expanded: false, file })} onOpenFiles={() => show({ tab: "files" })} />
        </div>
        {panelOpen ? (
          <aside className={cn("h-full bg-white", full ? "min-w-0 flex-1" : "w-[400px] shrink-0 border-l border-[#ebeef5]")} aria-label="任务和资料">
            <ProjectPanel project={project} view={view} onChange={setView} />
          </aside>
        ) : null}
      </div>
      {settingsOpen ? <ProjectSettings project={project} onClose={() => setSettingsOpen(false)} /> : null}
    </div>
  );
}
