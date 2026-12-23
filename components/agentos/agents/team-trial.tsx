"use client";

import { useState } from "react";
import { Button } from "@arco-design/web-react";
import { ProjectConversation } from "@/components/claw-client/projects/project-conversation";
import { ProjectPanel, type PanelView } from "@/components/claw-client/projects/project-panel";
import { useProjectProgress, useProjects } from "@/components/claw-client/projects/project-store";
import type { AgentTeam } from "@/lib/mock/agentos/agent-details";
import type { AgentRecord } from "@/lib/mock/agentos/agents";

/** 调试 Team Agent：按现在的配置开一个试运行的项目，和使用端走同一套逻辑。 */
export function TeamTrial({ agent, team }: { agent: AgentRecord; team: AgentTeam }) {
  const { trials, createProject, removeProject } = useProjects();
  useProjectProgress();
  const [view, setView] = useState<PanelView>({ tab: "tasks" });
  const project = trials.find((item) => item.trialOf === agent.id);

  const start = () => {
    if (project) removeProject(project.id);
    setView({ tab: "tasks" });
    createProject({ title: `试运行：${agent.name}`, goal: team.goal, instructions: team.instructions, leadId: team.leadId, members: team.members, files: team.files, trialOf: agent.id });
  };

  if (!project) {
    return (
      <div className="flex flex-col items-center gap-4 pt-24 text-center">
        <p className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">
          按现在的配置开一个试运行的项目，看主智能体怎么派任务。
          <br />
          试运行不会出现在使用端，也不计入运行记录。
        </p>
        <Button type="primary" onClick={start}>
          开始试运行
        </Button>
      </div>
    );
  }

  const expanded = Boolean(view.expanded && view.taskId);
  return (
    <div className="flex h-full min-h-[480px] flex-col">
      <div className="mb-3 flex shrink-0 items-center justify-between gap-4">
        <p className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">试运行用的是开始时的配置，改过配置后请重新开始。</p>
        <Button type="secondary" onClick={start}>
          重新开始
        </Button>
      </div>
      <div className="flex min-h-0 flex-1 overflow-hidden rounded-[4px] border border-[color:var(--color-border-2)]">
        {expanded ? null : (
          <div className="min-w-0 flex-1">
            <ProjectConversation
              project={project}
              onOpenTask={(taskId) => setView({ tab: "tasks", taskId })}
              onOpenFile={(file) => setView({ ...view, expanded: false, file })}
              onOpenFiles={() => setView({ tab: "files" })}
            />
          </div>
        )}
        <aside aria-label="任务和资料" className={expanded ? "min-w-0 flex-1" : "w-[360px] shrink-0 border-l border-[color:var(--color-border-2)]"}>
          <ProjectPanel project={project} view={view} onChange={setView} />
        </aside>
      </div>
    </div>
  );
}
