"use client";

import type { PlazaAgent } from "@/lib/mock/agentos/plaza";
import { cn } from "@/lib/utils";

export interface AgentCardProps {
  agent: PlazaAgent;
  typeLabel: string;
  summoned: boolean;
  selected: boolean;
  onSummon: () => void;
}

export function AgentCard({
  agent,
  typeLabel,
  summoned,
  selected,
  onSummon,
}: AgentCardProps) {
  const actionLabel = selected ? "当前 Agent" : summoned ? "切换" : "调用";
  const isPersistentAction = selected || summoned;

  return (
    <article
      className={cn(
        "group relative flex min-h-[212px] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white p-5 transition-all duration-200",
        "hover:border-slate-300/80 hover:shadow-[0_8px_24px_rgba(15,23,42,0.08)]"
      )}
    >
      <div className="flex min-w-0 items-center gap-3.5">
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-[10px] bg-[#eef4ff] text-base font-semibold text-[#2773ff]">
          {agent.name.slice(0, 1)}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[16px] font-semibold leading-6 text-slate-900">
            {agent.name}
          </h3>
          <div className="mt-1 flex min-w-0 items-center gap-2 text-[12px] leading-4 text-slate-400">
            <span className="truncate">{typeLabel}</span>
            <span aria-hidden="true" className="h-3 w-px shrink-0 bg-slate-200" />
            <span className="shrink-0">{agent.location}</span>
          </div>
        </div>
      </div>

      <p className="mt-3.5 line-clamp-2 min-h-[44px] text-[14px] leading-[22px] text-slate-500">
        {agent.description}
      </p>

      <div className="mt-3 flex min-h-6 flex-wrap items-center gap-1.5">
        <span className="rounded bg-[#f3f4f6] px-2 py-0.5 text-[11px] font-medium text-slate-500">
          {agent.owner}
        </span>
        {agent.offline ? (
          <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            离线
          </span>
        ) : null}
      </div>

      <div className="mt-auto flex items-center justify-end gap-3 pt-4">
        <button
          type="button"
          aria-pressed={selected}
          disabled={agent.offline}
          title={agent.offline ? "设备离线" : undefined}
          onClick={onSummon}
          className={cn(
            "inline-flex h-8 min-w-[68px] shrink-0 items-center justify-center rounded-md px-3.5 text-[13px] font-medium transition-all duration-150",
            agent.offline
              ? "cursor-not-allowed bg-slate-100 text-slate-400"
              : selected
                ? "bg-[#e8f0fb] text-[#2773ff] shadow-[0_0_0_1px_rgba(39,115,255,0.24)]"
                : "bg-[#2773ff] text-white hover:bg-[#1f63e6]",
            isPersistentAction || agent.offline
              ? "opacity-100"
              : "pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100"
          )}
        >
          {agent.offline ? "设备离线" : actionLabel}
        </button>
      </div>
    </article>
  );
}
