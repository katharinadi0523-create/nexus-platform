"use client";

import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { AgentMark } from "./agent-mark";
import { findWorkAgent, type WorkAgent } from "./work-agents";

/** 新对话里选和谁聊。发出第一条消息后就固定了。 */
export function AgentPicker({ agents, value, onChange }: { agents: WorkAgent[]; value: string; onChange: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const current = findWorkAgent(agents, value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`和谁聊：${current.name}`}
          className="inline-flex h-8 max-w-[220px] items-center gap-1.5 rounded-full border border-[#dfe2eb] bg-white pr-3 pl-1.5 text-[13px] text-[#292f42] transition-colors hover:bg-[#f5f7fc]"
        >
          <AgentMark agent={current} size={20} />
          <span className="truncate">{current.name}</span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#9ca3b8]" />
        </button>
      </PopoverTrigger>
      <PopoverContent side="top" align="start" sideOffset={8} className="max-h-[360px] w-[340px] overflow-y-auto rounded-[12px] border-[#ebeef5] p-1.5">
        {agents.map((agent, index) => (
          <div key={agent.id}>
            {agent.group !== agents[index - 1]?.group ? <div className="px-3 pt-1.5 pb-1 text-[12px] text-[#646c85]">{agent.group}</div> : null}
            <button
              type="button"
              disabled={!agent.online}
              onClick={() => {
                onChange(agent.id);
                setOpen(false);
              }}
              className={cn("flex w-full items-center gap-2.5 rounded-[8px] px-3 py-2 text-left", agent.online ? "hover:bg-[#f5f7fc]" : "cursor-not-allowed opacity-50")}
            >
              <AgentMark agent={agent} size={24} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] leading-[22px] text-[#292f42]">{agent.name}</span>
                <span className="block truncate text-[12px] leading-[18px] text-[#646c85]">{agent.kind === "personal" ? agent.description : agent.note}</span>
              </span>
              {agent.id === value ? <Check className="h-4 w-4 shrink-0 text-[#184ff2]" /> : null}
            </button>
          </div>
        ))}
      </PopoverContent>
    </Popover>
  );
}
