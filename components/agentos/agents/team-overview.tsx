"use client";

import type { ReactNode } from "react";
import { AgentKindBadge, AgentNameLink } from "@/components/agentos/shared/agent-fields";
import { AgentSourceBadge } from "@/components/agentos/shared/agent-source-badge";
import { FieldList } from "@/components/agentos/shared/field-list";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { agentSource } from "@/lib/agentos/agent-kinds";
import { useAgents } from "@/lib/agentos/agent-store";
import type { AgentTeam } from "@/lib/mock/agentos/agent-details";

function MemberRow({ agentId, duty }: { agentId: string; duty: string }) {
  const agent = useAgents().find((item) => item.id === agentId);
  return (
    <li className="flex items-center gap-4 border-t border-[color:var(--color-border-1)] py-3 first:border-t-0 first:pt-0 last:pb-0">
      <span className="flex w-[320px] shrink-0 items-center gap-2">
        {agent ? (
          <>
            <AgentNameLink agent={agent} />
            <AgentSourceBadge source={agentSource(agent.kind)} />
            <AgentKindBadge agent={agent} />
          </>
        ) : (
          <span className="text-[color:var(--color-text-3)]">已删除的智能体</span>
        )}
      </span>
      <span className="min-w-0 flex-1 text-[14px] leading-[22px] text-[color:var(--color-text-2)]">{duty || "—"}</span>
      {agent && agent.publish !== "published" ? <span className="shrink-0 text-[12px] text-[color:rgb(var(--warning-6))]">未发布，不会派任务给它</span> : null}
    </li>
  );
}

/** Team Agent 的成员和项目上下文。 */
export function TeamOverview({ team, extra }: { team: AgentTeam; extra: ReactNode }) {
  return (
    <>
      <SectionCard title={`成员智能体 ${team.members.length}`} description="主智能体由平台默认提供。使用者只和它说话，它按分工把任务派给成员，再汇总结果；没有合适的成员时自己做。" extra={extra}>
        <ul>
          {team.members.map((member) => (
            <MemberRow key={member.agentId} agentId={member.agentId} duty={member.duty} />
          ))}
        </ul>
      </SectionCard>
      <SectionCard title="项目上下文" description="使用者用这个 Team Agent 开项目时会自动带上，还可以改。">
        <FieldList
          fields={[
            { label: "目标", value: team.goal || undefined, wide: true },
            { label: "说明", value: team.instructions ? <span className="whitespace-pre-line">{team.instructions}</span> : undefined, wide: true },
            { label: "文件", value: team.files.length ? team.files.map((file) => file.name).join("、") : undefined, wide: true },
          ]}
        />
      </SectionCard>
    </>
  );
}
