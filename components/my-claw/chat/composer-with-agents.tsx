"use client";

import {
  DebugChatComposer,
  type ModelErrorDemoState,
} from "@/components/claw-hub-next/debug-chat-composer";
import type { ClawDetailData } from "@/lib/mock/claw-hub-next";
import type { ReactNode } from "react";
import type { MentionItem } from "@/components/claw-client/work/mention-menu";
import { AgentSelector } from "./agent-selector";

interface ComposerWithAgentsProps {
  detail: ClawDetailData;
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  modelScopeKey?: string;
  personalMode?: boolean;
  onOpenWorkspace?: () => void;
  isBusy?: boolean;
  onInterrupt?: () => void;
  queueHint?: string;
  modelErrorDemo?: ModelErrorDemoState;
  modelPickerOpen?: boolean;
  onModelPickerOpenChange?: (open: boolean) => void;
  skillEditReferences?: string[];
  mentions?: MentionItem[];
  placeholder?: string;
  /** 替换底部的 Agent 选择，如换成审批模式 */
  footerLeadingExtra?: ReactNode;
}

/**
 * Wraps Nexus DebugChatComposer with an in-footer agent dropdown
 * (aligned with 会话交互 composer-agent-button).
 */
export function ComposerWithAgents({
  detail,
  value,
  onChange,
  onSend,
  modelScopeKey = "new",
  personalMode = false,
  onOpenWorkspace,
  isBusy = false,
  onInterrupt,
  queueHint,
  modelErrorDemo,
  modelPickerOpen,
  onModelPickerOpenChange,
  skillEditReferences,
  mentions,
  placeholder,
  footerLeadingExtra = <AgentSelector />,
}: ComposerWithAgentsProps) {
  return (
    <DebugChatComposer
      key={modelScopeKey}
      detail={detail}
      value={value}
      onChange={onChange}
      onSend={onSend}
      modelScopeKey={modelScopeKey}
      personalMode={personalMode}
      onOpenWorkspace={onOpenWorkspace}
      isBusy={isBusy}
      onInterrupt={onInterrupt}
      queueHint={queueHint}
      modelErrorDemo={modelErrorDemo}
      modelPickerOpen={modelPickerOpen}
      onModelPickerOpenChange={onModelPickerOpenChange}
      skillEditReferences={skillEditReferences}
      mentions={mentions}
      placeholder={placeholder}
      footerLeadingExtra={footerLeadingExtra}
    />
  );
}
