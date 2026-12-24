"use client";

import { Button } from "@arco-design/web-react";
import { Check } from "lucide-react";
import { AgentMeta } from "@/components/claw-client/work/agent-mark";
import { findWorkAgent, type WorkAgent } from "@/components/claw-client/work/work-agents";
import type { Suggestion } from "./project-types";

/** 主 Agent 建议的任务，点了才开始。 */
export function SuggestionCard({ suggestions, started, agents, onStart }: { suggestions: Suggestion[]; started: string[]; agents: WorkAgent[]; onStart: (picked: Suggestion[]) => void }) {
  const left = suggestions.filter((item) => !started.includes(item.id));
  return (
    <section aria-label="建议的任务" className="rounded-[12px] border border-[#ebeef5] bg-white">
      <ul className="divide-y divide-[#ebeef5]">
        {suggestions.map((item) => (
          <li key={item.id} className="flex items-center gap-3 px-4 py-3">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] leading-[22px] text-[#292f42]">{item.title}</span>
              <AgentMeta agent={findWorkAgent(agents, item.agentId)}>
                {findWorkAgent(agents, item.agentId).name} · {item.reason}
              </AgentMeta>
            </span>
            {started.includes(item.id) ? (
              <span className="inline-flex shrink-0 items-center gap-1 text-[12px] text-[#646c85]">
                <Check className="h-3.5 w-3.5" />
                已开始
              </span>
            ) : (
              <Button size="small" type="secondary" onClick={() => onStart([item])} aria-label={`开始“${item.title}”`}>
                开始
              </Button>
            )}
          </li>
        ))}
      </ul>
      {left.length > 1 ? (
        <div className="border-t border-[#ebeef5] px-4 py-3">
          <Button size="small" type="primary" onClick={() => onStart(left)}>
            开始 {left.length} 个任务
          </Button>
        </div>
      ) : null}
    </section>
  );
}
