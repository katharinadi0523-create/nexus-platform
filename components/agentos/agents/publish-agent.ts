"use client";

import { Modal } from "@arco-design/web-react";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { AGENT_KINDS } from "@/lib/agentos/agent-kinds";
import { currentTimestamp, CURRENT_USER, removeAgent, updateAgent } from "@/lib/agentos/agent-store";
import type { AgentRecord } from "@/lib/mock/agentos/agents";

/** 原型里没有审批人，提交后过一会儿自动通过，和技能上架的演示方式一致。 */
const APPROVAL_DELAY_MS = 4000;

export function confirmPublish(agent: AgentRecord) {
  Modal.confirm({
    title: `发布「${agent.name}」？`,
    content: "审批通过后，它会出现在 Agent 广场，有权限的人可以在使用端选用。",
    okText: "提交审批",
    cancelText: "取消",
    onOk: () => {
      updateAgent(agent.id, { publish: "pending", updatedAt: currentTimestamp(), updatedBy: CURRENT_USER });
      globalMessage.ok("提交");
      window.setTimeout(() => {
        updateAgent(agent.id, { publish: "published", updatedAt: currentTimestamp() });
        globalMessage.ok("审批通过，发布");
      }, APPROVAL_DELAY_MS);
    },
  });
}

export function confirmUnpublish(agent: AgentRecord) {
  Modal.confirm({
    title: `下架「${agent.name}」？`,
    content: "下架后不再出现在 Agent 广场，已经在运行的任务会继续完成。",
    okText: "下架",
    cancelText: "取消",
    onOk: () => {
      updateAgent(agent.id, { publish: "draft", updatedAt: currentTimestamp(), updatedBy: CURRENT_USER });
      globalMessage.ok("下架");
    },
  });
}

export function confirmRemove(agent: AgentRecord, onRemoved?: () => void) {
  const connected = AGENT_KINDS[agent.kind].entry === "connect";
  Modal.confirm({
    title: connected ? `解除纳管「${agent.name}」？` : `删除「${agent.name}」？`,
    content: connected
      ? "接入凭证会立即失效，平台不能再给它派任务。那台机器或外部服务上的 Agent 不受影响。"
      : "删除后不能恢复，正在使用它的 Claw 和项目将无法继续调用。",
    okText: connected ? "解除" : "删除",
    okButtonProps: { status: "danger" },
    cancelText: "取消",
    onOk: () => {
      removeAgent(agent.id);
      globalMessage.ok(connected ? "解除" : "删除");
      onRemoved?.();
    },
  });
}
