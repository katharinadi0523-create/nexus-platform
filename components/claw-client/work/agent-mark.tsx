"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { AgentKindIcon } from "@/components/agentos/shared/agent-fields";
import { AgentSourceBadge } from "@/components/agentos/shared/agent-source-badge";
import { PublishedAgentAvatar } from "@/components/claw-client/group-chat/group-chat-ui";
import { MY_CLAW_BRAND_ICON_SRC } from "@/lib/mock/my-claw/branding";
import { workAgentSource, type WorkAgent } from "./work-agents";

/** Agent 的头像：Claw 用品牌图标，其他和群聊里用同一套。 */
export function AgentMark({ agent, size = 24 }: { agent: Pick<WorkAgent, "id" | "kind">; size?: number }) {
  if (agent.kind === "personal" || agent.kind === "claw") {
    return <Image src={MY_CLAW_BRAND_ICON_SRC} alt="" width={size} height={size} className="shrink-0 rounded-full object-contain" style={{ width: size, height: size }} />;
  }
  if (agent.kind === "orchestrator") return <AgentKindIcon kind="team" size={size} />;
  return <PublishedAgentAvatar agentId={agent.id} size={size} />;
}

/** Agent 的来源徽标。已下架的查不到来源，不显示。 */
export function WorkAgentSource({ agent, small }: { agent: WorkAgent; small?: boolean }) {
  const source = workAgentSource(agent);
  return source ? <AgentSourceBadge source={source} small={small} /> : null;
}

/** 12px 的说明行：来源徽标加文字。 */
export function AgentMeta({ agent, children }: { agent: WorkAgent; children: ReactNode }) {
  return (
    <span className="flex min-w-0 items-center gap-1.5 text-[12px] leading-[18px] text-[#646c85]">
      <WorkAgentSource agent={agent} small />
      <span className="min-w-0 truncate">{children}</span>
    </span>
  );
}
