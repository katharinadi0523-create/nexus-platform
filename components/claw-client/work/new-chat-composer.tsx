"use client";

import { useMemo, useState } from "react";
import type { ApprovalMode } from "@/lib/agentos/permission-rules";
import { AgentPicker } from "./agent-picker";
import { useWorkAgents } from "./work-agents";
import { WorkComposer } from "./work-composer";
import { LEAD_CLAW_ID } from "./work-types";

export interface NewChatInput {
  text: string;
  leadId: string;
  mode: ApprovalMode;
}

/** 新对话的输入框：多一个“和谁聊”，默认是自己的 Claw。 */
export function NewChatComposer({
  value,
  onChange,
  initialAgentId,
  onStart,
  onOpenWorkspace,
}: {
  value: string;
  onChange: (value: string) => void;
  initialAgentId?: string | null;
  onStart: (input: NewChatInput) => void;
  onOpenWorkspace?: () => void;
}) {
  const agents = useWorkAgents();
  const [picked, setPicked] = useState<string>();
  const preset = agents.find((agent) => agent.id === initialAgentId && agent.online)?.id;
  const leadId = picked ?? preset ?? LEAD_CLAW_ID;
  const members = useMemo(() => agents.filter((agent) => agent.id !== leadId), [agents, leadId]);
  return (
    <WorkComposer
      scopeKey="new"
      members={members}
      value={value}
      onChange={onChange}
      onSend={(text, mode) => onStart({ text, leadId, mode })}
      onOpenWorkspace={onOpenWorkspace}
      leading={<AgentPicker agents={agents} value={leadId} onChange={setPicked} />}
    />
  );
}
