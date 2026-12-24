"use client";

import { useState, type ReactNode } from "react";
import { Input } from "@arco-design/web-react";
import { Check, ChevronDown, Plus, X } from "lucide-react";
import { AgentMark } from "@/components/claw-client/work/agent-mark";
import { findWorkAgent, type WorkAgent } from "@/components/claw-client/work/work-agents";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { defaultDuty, readsProject } from "@/lib/mock/claw-client/project-scripts";
import { AgentPickerModal } from "./agent-picker-modal";
import { ICON_BUTTON, LIST } from "./panel-parts";
import type { ProjectMember } from "./project-types";

/** 主 Agent 只能是 Claw。 */
const canLead = (agent: WorkAgent) => agent.online && (agent.kind === "personal" || agent.kind === "claw");

/** 点开后选一个 Agent。 */
export function AgentMenu({ label, agents, value, align = "end", onPick, children }: { label: string; agents: WorkAgent[]; value?: string; align?: "start" | "end"; onPick: (id: string) => void; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent align={align} sideOffset={6} aria-label={label} className="z-[1100] max-h-[320px] w-[320px] overflow-y-auto rounded-[12px] border-[#ebeef5] p-1.5">
        {agents.map((agent) => (
          <button
            key={agent.id}
            type="button"
            onClick={() => {
              setOpen(false);
              if (agent.id !== value) onPick(agent.id);
            }}
            className="flex w-full items-center gap-2.5 rounded-[8px] px-3 py-2 text-left hover:bg-[#f5f7fc]"
          >
            <AgentMark agent={agent} size={24} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] leading-[22px] text-[#292f42]">{agent.name}</span>
              <span className="block truncate text-[12px] leading-[18px] text-[#646c85]">{agent.note}</span>
            </span>
            {agent.id === value ? <Check className="h-4 w-4 shrink-0 text-[#184ff2]" /> : null}
          </button>
        ))}
        {!agents.length ? <p className="px-3 py-4 text-center text-[13px] text-[#646c85]">没有可以选的智能体</p> : null}
      </PopoverContent>
    </Popover>
  );
}

export function LeadField({ agents, value, onChange }: { agents: WorkAgent[]; value: string; onChange: (id: string) => void }) {
  const lead = value ? findWorkAgent(agents, value) : undefined;
  return (
    <AgentMenu label="选择主智能体" agents={agents.filter(canLead)} value={value} onPick={onChange}>
      <button type="button" aria-label={`主智能体：${lead?.name ?? "未选择"}`} className="flex w-full items-center gap-2.5 rounded-[8px] border border-[#dfe2eb] bg-white px-3 py-2 text-left hover:bg-[#fafbfe]">
        {lead ? (
          <>
            <AgentMark agent={lead} size={28} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] leading-[22px] text-[#292f42]">{lead.name}</span>
              <span className="block truncate text-[12px] leading-[18px] text-[#646c85]">{lead.note}</span>
            </span>
          </>
        ) : (
          <span className="min-w-0 flex-1 text-[14px] leading-[22px] text-[#9ca3b8]">请选择 Claw</span>
        )}
        <ChevronDown className="h-4 w-4 shrink-0 text-[#9ca3b8]" />
      </button>
    </AgentMenu>
  );
}

const DUTY_MAX = 40;

/** 加进来时先填好分工：有默认的用默认的，没有就用它的描述。 */
const dutyFor = (agent: WorkAgent) => defaultDuty(agent.id) || (agent.description ?? "").slice(0, DUTY_MAX);

/** 成员名单：加谁、负责什么。 */
export function MemberFields({ agents, leadId, value, onChange, onRemove }: { agents: WorkAgent[]; leadId?: string; value: ProjectMember[]; onChange: (members: ProjectMember[]) => void; onRemove?: (agent: WorkAgent, remove: () => void) => void }) {
  const [picking, setPicking] = useState(false);
  const add = (ids: string[]) => onChange([...value, ...ids.map((agentId) => ({ agentId, duty: dutyFor(findWorkAgent(agents, agentId)) }))]);
  return (
    <div>
      {value.length ? (
        <ul className={LIST}>
          {value.map((member) => {
            const agent = findWorkAgent(agents, member.agentId);
            const remove = () => onChange(value.filter((item) => item.agentId !== agent.id));
            return (
              <li key={agent.id} className="flex items-center gap-2.5 px-3 py-2.5">
                <AgentMark agent={agent} size={28} />
                <span className="w-[168px] shrink-0">
                  <span className="block truncate text-[14px] leading-[22px] text-[#292f42]">{agent.name}</span>
                  <span className="block truncate text-[12px] leading-[18px] text-[#646c85]">{agent.note}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <Input value={member.duty} maxLength={DUTY_MAX} placeholder="负责什么，选填" aria-label={`${agent.name} 的分工`} onChange={(duty) => onChange(value.map((item) => (item.agentId === agent.id ? { ...item, duty } : item)))} />
                  {!readsProject(agent) ? <span className="mt-0.5 block text-[12px] leading-[18px] text-[#646c85]">只拿到说明和点到的文件，读不到记忆</span> : null}
                </span>
                <button type="button" aria-label={`移除 ${agent.name}`} className={ICON_BUTTON} onClick={() => (onRemove ? onRemove(agent, remove) : remove())}>
                  <X className="h-4 w-4" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
      <button type="button" onClick={() => setPicking(true)} className="mt-2 -ml-2 inline-flex h-8 items-center gap-1 rounded-[8px] px-2 text-[14px] text-[#184ff2] hover:bg-[#f5f7fc]">
        <Plus className="h-4 w-4" />
        添加成员智能体
      </button>
      {picking ? <AgentPickerModal agents={agents.filter((agent) => agent.id !== leadId)} added={value.map((member) => member.agentId)} onAdd={add} onClose={() => setPicking(false)} /> : null}
    </div>
  );
}
