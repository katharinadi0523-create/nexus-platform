"use client";

import Image from "next/image";
import { AgentKindIcon } from "@/components/agentos/shared/agent-fields";
import { PublishedAgentAvatar } from "@/components/claw-client/group-chat/group-chat-ui";
import { MY_CLAW_BRAND_ICON_SRC } from "@/lib/mock/my-claw/branding";
import type { WorkAgent } from "./work-agents";

/** Agent 的头像：Claw 用品牌图标，其他和群聊里用同一套。 */
export function AgentMark({ agent, size = 24 }: { agent: Pick<WorkAgent, "id" | "kind">; size?: number }) {
  if (agent.kind === "personal" || agent.kind === "claw") {
    return <Image src={MY_CLAW_BRAND_ICON_SRC} alt="" width={size} height={size} className="shrink-0 rounded-full object-contain" style={{ width: size, height: size }} />;
  }
  if (agent.kind === "orchestrator") return <AgentKindIcon kind="team" size={size} />;
  return <PublishedAgentAvatar agentId={agent.id} size={size} />;
}
