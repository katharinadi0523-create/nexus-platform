"use client";

import { Checkbox } from "@arco-design/web-react";
import { AgentMark } from "@/components/claw-client/work/agent-mark";
import type { WorkAgent } from "@/components/claw-client/work/work-agents";

/** 勾选能接任务的 Agent。 */
export function AgentChecklist({ agents, value, onChange }: { agents: WorkAgent[]; value: string[]; onChange: (ids: string[]) => void }) {
  return (
    <ul className="grid gap-2 md:grid-cols-2">
      {agents.map((agent) => {
        const checked = value.includes(agent.id);
        return (
          <li key={agent.id}>
            <Checkbox
              checked={checked}
              onChange={(next) => onChange(next ? [...value, agent.id] : value.filter((id) => id !== agent.id))}
              className="!flex w-full items-center rounded-[8px] border border-[#ebeef5] !px-3 py-2.5 hover:bg-[#fafbfe]"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <AgentMark agent={agent} size={28} />
                <span className="min-w-0">
                  <span className="block truncate text-[14px] leading-[22px] text-[#292f42]">{agent.name}</span>
                  <span className="block truncate text-[12px] leading-[18px] text-[#646c85]">{agent.note}</span>
                </span>
              </span>
            </Checkbox>
          </li>
        );
      })}
    </ul>
  );
}
