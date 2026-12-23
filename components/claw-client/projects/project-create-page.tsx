"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button, Input, Select } from "@arco-design/web-react";
import { X } from "lucide-react";
import { AttachmentFileBadge } from "@/components/claw-client/conversation-events";
import { mergeFiles } from "@/components/claw-client/work/run-engine";
import { ORCHESTRATOR } from "@/components/claw-client/work/work-agents";
import { useWork } from "@/components/claw-client/work/work-store";
import { LEAD_CLAW_ID, type WorkFile } from "@/components/claw-client/work/work-types";
import { useAgentDetails, useAgents } from "@/lib/agentos/agent-store";
import { LeadField, MemberFields } from "./agent-fields";
import { UploadButton } from "./files-tab";
import { ICON_BUTTON, LIST } from "./panel-parts";
import { useProjects } from "./project-store";
import type { ProjectMember } from "./project-types";

/** 已发布的 Team Agent。选一个，项目的目标、说明、文件和成员就按它填好。 */
function usePublishedTeams() {
  const agents = useAgents();
  const details = useAgentDetails();
  return agents.flatMap((agent) => {
    const team = details[agent.id]?.team;
    return agent.kind === "team" && agent.publish === "published" && team ? [{ id: agent.id, name: agent.name, team }] : [];
  });
}

function Field({ label, optional, hint, action, children }: { label: string; optional?: boolean; hint?: string; action?: ReactNode; children?: ReactNode }) {
  return (
    <section>
      <div className="flex min-h-7 items-center justify-between gap-3">
        <h2 className="text-[14px] leading-[22px] font-medium text-[#292f42]">
          {label}
          {optional ? <span className="ml-1.5 text-[12px] font-normal text-[#646c85]">选填</span> : null}
        </h2>
        {action}
      </div>
      {hint ? <p className="mb-1.5 text-[12px] leading-[18px] text-[#646c85]">{hint}</p> : null}
      {children}
    </section>
  );
}

interface CreateProps {
  fromChatId?: string | null;
  teamId?: string | null;
}

/** 刚打开页面时本地数据还没读出来，等 Team Agent 有了再按它填一次。 */
export function ProjectCreatePage(props: CreateProps) {
  const found = usePublishedTeams().some((item) => item.id === props.teamId);
  return <ProjectCreateForm key={found ? props.teamId : "blank"} {...props} />;
}

/** 新建项目：写清楚要做成什么就能开始，其他都可以之后再补。 */
function ProjectCreateForm({ fromChatId, teamId: initialTeamId }: CreateProps) {
  const router = useRouter();
  const { threads } = useWork();
  const { agents, createProject } = useProjects();
  const chat = threads.find((thread) => thread.id === fromChatId);
  const teams = usePublishedTeams();
  const initialTeam = teams.find((item) => item.id === initialTeamId)?.team;
  const [teamId, setTeamId] = useState(initialTeam ? (initialTeamId ?? undefined) : undefined);
  const [title, setTitle] = useState(chat?.title ?? "");
  const [goal, setGoal] = useState(initialTeam?.goal ?? "");
  const [instructions, setInstructions] = useState(initialTeam?.instructions ?? "");
  const [files, setFiles] = useState<WorkFile[]>(initialTeam?.files ?? []);
  const [leadId, setLeadId] = useState(initialTeam ? ORCHESTRATOR.id : LEAD_CLAW_ID);
  const [members, setMembers] = useState<ProjectMember[]>(initialTeam?.members ?? []);

  const pickTeam = (id?: string) => {
    const team = teams.find((item) => item.id === id)?.team;
    const previous = teams.find((item) => item.id === teamId)?.team;
    setTeamId(id);
    setGoal(team?.goal ?? "");
    setInstructions(team?.instructions ?? "");
    setFiles((current) => mergeFiles(current.filter((file) => !previous?.files.some((item) => item.id === file.id)), team?.files ?? []));
    setLeadId(team ? ORCHESTRATOR.id : LEAD_CLAW_ID);
    setMembers(team?.members ?? []);
  };

  const submit = () => {
    const id = createProject({ title: title.trim(), goal: goal.trim(), instructions, files, leadId, members }, chat);
    router.push(`/claw-client?tab=project&projectId=${encodeURIComponent(id)}`);
  };

  return (
    <div className="h-full overflow-y-auto bg-white px-6 pt-12 pb-10">
      <div className="mx-auto w-full max-w-[640px]">
        <h1 className="text-[20px] leading-[30px] font-semibold text-[#292f42]">新建项目</h1>
        <p className="mt-1 text-[14px] leading-[22px] text-[#646c85]">{chat ? `对话“${chat.title}”会复制一份进来，原来的还在。` : "你和主智能体说话，它开任务去做，做完告诉你结果。"}</p>
        <div className="mt-6 space-y-5">
          {teams.length ? (
            <Field label="Team Agent" optional hint="选一个已经配好的团队，下面的内容会按它填好，还可以改。">
              <Select value={teamId} onChange={pickTeam} allowClear placeholder="不选就从空白开始" aria-label="Team Agent" options={teams.map((item) => ({ value: item.id, label: item.name }))} />
            </Field>
          ) : null}
          <Field label="名称">
            <Input value={title} onChange={setTitle} maxLength={30} placeholder="例如：华东智算中心投标" aria-label="名称" />
          </Field>
          <Field label="目标">
            <Input.TextArea value={goal} onChange={setGoal} maxLength={200} showWordLimit autoSize={{ minRows: 3, maxRows: 6 }} placeholder="做到什么算完成，例如：1 月 8 日前交出能通过资格审查的投标文件" aria-label="目标" />
          </Field>
          {teamId ? (
            <Field label="说明" optional hint="每个智能体开工前都会读。">
              <Input.TextArea value={instructions} onChange={setInstructions} maxLength={2000} autoSize={{ minRows: 3, maxRows: 8 }} aria-label="说明" />
            </Field>
          ) : null}
          <Field label="文件" optional action={<UploadButton onAdd={(added) => setFiles((current) => mergeFiles(current, added))}>上传</UploadButton>}>
            {files.length ? (
              <ul className={LIST}>
                {files.map((file) => (
                  <li key={file.id} className="flex items-center gap-2.5 px-3 py-2">
                    <AttachmentFileBadge name={file.name} />
                    <span className="min-w-0 flex-1 truncate text-[14px] leading-[22px] text-[#292f42]">{file.name}</span>
                    <span className="shrink-0 text-[12px] text-[#646c85]">{file.size}</span>
                    <button type="button" aria-label={`移除 ${file.name}`} className={ICON_BUTTON} onClick={() => setFiles(files.filter((item) => item.id !== file.id))}>
                      <X className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </Field>
          {teamId ? null : (
            <Field label="主智能体" hint="只能是 Claw。">
              <LeadField
                agents={agents}
                value={leadId}
                onChange={(id) => {
                  setLeadId(id);
                  setMembers(members.filter((member) => member.agentId !== id));
                }}
              />
            </Field>
          )}
          <Field label="成员智能体" optional hint="主智能体按分工把任务派给它们。没有合适的成员时，它自己做。">
            <MemberFields agents={agents} leadId={leadId} value={members} onChange={setMembers} />
          </Field>
        </div>
        <div className="mt-8 flex gap-3">
          <Button type="primary" disabled={!title.trim()} onClick={submit}>
            创建项目
          </Button>
          <Button type="secondary" onClick={() => router.back()}>
            取消
          </Button>
        </div>
      </div>
    </div>
  );
}
