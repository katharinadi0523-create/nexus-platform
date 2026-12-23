"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { AgentCard } from "@/components/my-claw/agents/agent-card";
import { useMyClaw } from "@/components/my-claw/provider";
import { Input } from "@/components/ui/input";
import { agentTypeLabel } from "@/components/agentos/shared/agent-fields";
import { PLAZA_AGENT_KIND_FILTERS, usePlazaAgents, type PlazaAgent } from "@/lib/mock/agentos/plaza";
import type { AgentKind } from "@/lib/agentos/agent-kinds";
import { cn } from "@/lib/utils";

export function AgentsPlaza({ embedded = false }: { embedded?: boolean } = {}) {
  const { summonAgent, summonedAgentIds, selectedAgentId } = useMyClaw();
  const plazaAgents = usePlazaAgents();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<"all" | AgentKind>("all");

  const agents = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return plazaAgents.filter((agent) => {
      if (kind !== "all" && agent.kind !== kind) return false;
      if (!keyword) return true;
      return `${agent.name} ${agent.owner} ${agent.description} ${agent.location}`.toLowerCase().includes(keyword);
    });
  }, [kind, plazaAgents, query]);

  const handleSummon = (agent: PlazaAgent) => {
    if (agent.offline) {
      toast.error("设备离线");
      return;
    }
    summonAgent(agent.id);
    toast.success(`已调用「${agent.name}」`);
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <div className="flex-1 overflow-y-auto">
        <section className={cn("mx-auto grid w-full gap-5 px-6 md:px-8", embedded ? "max-w-[1040px] py-4" : "max-w-[1320px] py-6")}>
          <header className="flex flex-wrap items-center justify-between gap-4">
            {!embedded ? (
              <h1 className="text-[22px] font-semibold leading-7 tracking-normal text-slate-900">
                Agent
              </h1>
            ) : <div />}

            <div className="flex w-full min-w-0 flex-wrap items-center justify-end gap-2.5 lg:w-auto">
              <label className="relative flex w-full min-w-[220px] max-w-[300px] flex-1 items-center">
                <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
                <Input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="搜索 Agent 名称"
                  autoComplete="off"
                  className="h-9 rounded-md border-slate-200 bg-white pl-9 text-[13px] shadow-none"
                />
              </label>
            </div>
          </header>

          <nav className="flex flex-wrap items-center gap-1.5" aria-label="Agent 类型筛选">
            {PLAZA_AGENT_KIND_FILTERS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                aria-pressed={kind === tab.value}
                onClick={() => setKind(tab.value)}
                className={cn(
                  "shrink-0 rounded-full px-3 py-1 text-[13px] leading-5 transition-colors",
                  kind === tab.value
                    ? "bg-[#eaf2ff] font-medium text-[#2773ff]"
                    : "text-[#334155] hover:text-[#2773ff]"
                )}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <section
            className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
            aria-label="Agent 列表"
          >
            {agents.length > 0 ? (
              agents.map((agent) => (
                <AgentCard
                  key={agent.id}
                  agent={agent}
                  typeLabel={agentTypeLabel(agent)}
                  summoned={summonedAgentIds.includes(agent.id)}
                  selected={selectedAgentId === agent.id}
                  onSummon={() => handleSummon(agent)}
                />
              ))
            ) : (
              <div className="col-span-full rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-500">
                未找到匹配的 Agent，试试调整关键词或筛选条件。
              </div>
            )}
          </section>
        </section>
      </div>
    </div>
  );
}
