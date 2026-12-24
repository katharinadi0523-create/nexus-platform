"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ApprovalModePicker } from "@/components/claw-client/approval/approval-mode-picker";
import { ComposerWithAgents } from "@/components/my-claw/chat/composer-with-agents";
import { getPersonalClawDetail } from "@/lib/mock/my-claw/personal-claw";
import type { ApprovalMode } from "@/lib/agentos/permission-rules";
import { AgentMark, WorkAgentSource } from "./agent-mark";
import type { MentionItem } from "./mention-menu";
import type { WorkAgent } from "./work-agents";

/** 对话和项目共用的输入框：能 @ 点名派任务，能选审批模式。 */
export function WorkComposer({
  scopeKey,
  members,
  value,
  onChange,
  onSend,
  leading,
  placeholder = "说说要做什么，用 @ 指定谁来做",
  onOpenWorkspace,
}: {
  scopeKey: string;
  /** 可以点名的 Agent */
  members: WorkAgent[];
  value: string;
  onChange: (value: string) => void;
  onSend: (text: string, mode: ApprovalMode) => void;
  leading?: ReactNode;
  placeholder?: string;
  onOpenWorkspace?: () => void;
}) {
  const detail = useMemo(() => getPersonalClawDetail(), []);
  const [mode, setMode] = useState<ApprovalMode>("default");
  const mentions = useMemo<MentionItem[]>(
    () =>
      members.map((agent) => ({
        id: agent.id,
        label: agent.name,
        section: agent.group,
        note: [agent.location === "平台" ? "" : agent.location, agent.online ? "" : "离线"].filter(Boolean).join(" · ") || undefined,
        icon: <AgentMark agent={agent} size={22} />,
        badge: <WorkAgentSource agent={agent} small />,
      })),
    [members],
  );
  return (
    <ComposerWithAgents
      detail={detail}
      modelScopeKey={scopeKey}
      personalMode
      value={value}
      onChange={onChange}
      onSend={() => {
        const text = value.trim();
        if (!text) return;
        onSend(text, mode);
        onChange("");
      }}
      onOpenWorkspace={onOpenWorkspace}
      mentions={mentions}
      placeholder={placeholder}
      footerLeadingExtra={
        <>
          {leading}
          <ApprovalModePicker value={mode} onChange={setMode} scopeKey={scopeKey} />
        </>
      }
    />
  );
}
