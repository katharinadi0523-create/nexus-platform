"use client";

import { Modal } from "@arco-design/web-react";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { AGENT_KINDS } from "@/lib/agentos/agent-kinds";
import { removeAgent } from "@/lib/agentos/agent-store";
import { logAudit } from "@/lib/agentos/release-store";
import type { AgentRecord } from "@/lib/mock/agentos/agents";

/** 发布、灰度和下架都在发布中心做。publish 直接打开发布窗口，正在审批时只打开详情。 */
export function releaseHref(agent: AgentRecord, publish = false) {
  return `/release-center/${agent.id}${publish && agent.publish !== "pending" ? "?publish=1" : ""}`;
}

export function confirmRemove(agent: AgentRecord, onRemoved?: () => void) {
  const connected = AGENT_KINDS[agent.kind].entry === "connect";
  Modal.confirm({
    title: connected ? `解除纳管「${agent.name}」？` : `删除「${agent.name}」？`,
    content: connected
      ? "接入凭证会立即失效，平台不能再给它派任务。那台机器或外部服务上的智能体不受影响。"
      : "删除后不能恢复，正在使用它的 Claw 和项目将无法继续调用。",
    okText: connected ? "解除" : "删除",
    okButtonProps: { status: "danger" },
    cancelText: "取消",
    onOk: () => {
      removeAgent(agent.id);
      logAudit({ category: "agent", action: connected ? "解除纳管" : "删除智能体", object: agent.name, agentId: agent.id, detail: connected ? "接入凭证同时失效。" : "删除后不能恢复。" });
      globalMessage.ok(connected ? "解除" : "删除");
      onRemoved?.();
    },
  });
}
