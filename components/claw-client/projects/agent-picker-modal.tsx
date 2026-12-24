"use client";

import { useState } from "react";
import { Checkbox, Input, Modal } from "@arco-design/web-react";
import { LayoutGrid } from "lucide-react";
import { AgentKindIcon } from "@/components/agentos/shared/agent-fields";
import { AgentMark, WorkAgentSource } from "@/components/claw-client/work/agent-mark";
import type { WorkAgent } from "@/components/claw-client/work/work-agents";
import { AGENT_KINDS, type AgentKind } from "@/lib/agentos/agent-kinds";
import { cn } from "@/lib/utils";

interface Category {
  key: string;
  label: string;
  icon?: AgentKind;
  match: (kind: WorkAgent["kind"]) => boolean;
}

const single = (kind: AgentKind): Category => ({ key: kind, label: AGENT_KINDS[kind].label, icon: kind, match: (value) => value === kind });

const CATEGORIES: Category[] = [
  { key: "all", label: "全部", match: () => true },
  { ...single("claw"), match: (kind) => kind === "claw" || kind === "personal" },
  single("multi"),
  single("workflow"),
  single("hosted"),
  { key: "connected", label: "纳管智能体", icon: "local-cli", match: (kind) => kind !== "personal" && kind !== "orchestrator" && AGENT_KINDS[kind].entry === "connect" },
];

/** 按分类选智能体，可以一次选几个。已经加过的勾着，不能再选。 */
export function AgentPickerModal({ agents, added, onAdd, onClose }: { agents: WorkAgent[]; added: string[]; onAdd: (ids: string[]) => void; onClose: () => void }) {
  const [categoryKey, setCategoryKey] = useState("all");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const category = CATEGORIES.find((item) => item.key === categoryKey) ?? CATEGORIES[0];
  const word = query.trim().toLowerCase();
  const matched = agents.filter((agent) => `${agent.name}${agent.description ?? ""}`.toLowerCase().includes(word));
  const shown = matched.filter((agent) => category.match(agent.kind));

  return (
    <Modal
      title="选择智能体"
      visible
      onCancel={onClose}
      onOk={() => {
        onAdd(picked);
        onClose();
      }}
      okText={picked.length ? `添加 ${picked.length} 个` : "添加"}
      okButtonProps={{ disabled: !picked.length }}
      cancelText="取消"
      style={{ width: 800 }}
      className="[&_.arco-modal-content]:!p-0"
    >
      <div className="flex h-[min(480px,60vh)]">
        <nav aria-label="智能体分类" className="w-[192px] shrink-0 space-y-0.5 overflow-y-auto border-r border-[#ebeef5] p-3">
          {CATEGORIES.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-current={item.key === category.key ? "true" : undefined}
              onClick={() => setCategoryKey(item.key)}
              className={cn("flex h-10 w-full items-center gap-2 rounded-[8px] px-2 text-left text-[14px]", item.key === category.key ? "bg-[rgba(15,19,31,0.06)] font-medium text-[#0f131f]" : "text-[#292f42] hover:bg-[rgba(15,19,31,0.04)]")}
            >
              {item.icon ? (
                <AgentKindIcon kind={item.icon} size={24} />
              ) : (
                <span className="flex size-6 shrink-0 items-center justify-center text-[#646c85]">
                  <LayoutGrid className="h-4 w-4" strokeWidth={1.75} />
                </span>
              )}
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
              <span className="text-[12px] font-normal text-[#646c85]">{matched.filter((agent) => item.match(agent.kind)).length}</span>
            </button>
          ))}
        </nav>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="shrink-0 px-5 pt-4 pb-2">
            <Input.Search allowClear value={query} onChange={setQuery} placeholder="搜索名称或描述" aria-label="搜索智能体" />
          </div>
          <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto px-5 pt-1 pb-4">
            {shown.map((agent) => {
              const exists = added.includes(agent.id);
              return (
                <li key={agent.id}>
                  <Checkbox
                    checked={exists || picked.includes(agent.id)}
                    disabled={exists}
                    onChange={(checked) => setPicked(checked ? [...picked, agent.id] : picked.filter((id) => id !== agent.id))}
                    className={cn("!flex w-full items-center rounded-[8px] border border-[#ebeef5] !px-3 py-2.5 [&_.arco-checkbox-text]:min-w-0 [&_.arco-checkbox-text]:flex-1", exists ? "bg-[#fafbfe]" : "hover:bg-[#fafbfe]")}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <AgentMark agent={agent} size={32} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="truncate text-[14px] leading-[22px] text-[#292f42]">{agent.name}</span>
                          <WorkAgentSource agent={agent} small />
                          <span className="shrink-0 text-[12px] leading-[18px] text-[#646c85]">{agent.note}</span>
                        </span>
                        {agent.description ? <span className="block truncate text-[12px] leading-[18px] text-[#646c85]">{agent.description}</span> : null}
                      </span>
                      {exists ? <span className="shrink-0 text-[12px] text-[#646c85]">已添加</span> : null}
                    </span>
                  </Checkbox>
                </li>
              );
            })}
            {!shown.length ? <li className="py-16 text-center text-[14px] leading-[22px] text-[#646c85]">{word ? "没有匹配的智能体" : "这一类还没有可以选的智能体"}</li> : null}
          </ul>
        </div>
      </div>
    </Modal>
  );
}
