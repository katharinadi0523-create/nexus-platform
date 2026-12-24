import type { AgentKind } from "@/lib/agentos/agent-kinds";
import type { SecurityLevel } from "@/lib/security-level";

export type AgentHealth = "running" | "abnormal" | "offline" | "stopped";
export type AgentPublishState = "published" | "pending" | "draft";

export interface AgentRecord {
  id: string;
  name: string;
  kind: AgentKind;
  framework?: string;
  /** 运行位置：平台，或具体的机器、外部服务 */
  location: string;
  health: AgentHealth;
  publish: AgentPublishState;
  owner: string;
  updatedAt: string;
  updatedBy: string;
  href: string;
  /** 新建时填写的描述和密级 */
  description?: string;
  securityLevel?: SecurityLevel;
}

export const AGENT_HEALTH_LABEL: Record<AgentHealth, string> = {
  running: "运行中",
  abnormal: "异常",
  offline: "离线",
  stopped: "已停用",
};

export const AGENT_PUBLISH_LABEL: Record<AgentPublishState, string> = {
  published: "已发布",
  pending: "审批中",
  draft: "未发布",
};

const claw = (id: string) => `/claw-hub-next/claws/${id}`;
const detail = (id: string) => `/agents/${id}`;

/** 本空间的 Agent。各模块都从这里取，名称和状态保持一致。 */
export const agentRecords: AgentRecord[] = [
  { id: "claw-ops-watch", name: "运维值守 Claw", kind: "claw", location: "平台", health: "running", publish: "published", owner: "邸若楠", updatedAt: "2026-12-23 09:36", updatedBy: "邸若楠", href: claw("claw-ops-watch") },
  { id: "claw-office-assist", name: "办公助理 Claw", kind: "claw", location: "平台", health: "running", publish: "published", owner: "雷艳艳", updatedAt: "2026-12-22 17:20", updatedBy: "孙佳怡", href: claw("claw-office-assist") },
  { id: "claw-research-pm", name: "研发生命周期 Claw", kind: "claw", location: "平台", health: "running", publish: "published", owner: "周天野", updatedAt: "2026-12-22 15:08", updatedBy: "周天野", href: claw("claw-research-pm") },
  { id: "claw-scientific-research", name: "科研 Claw", kind: "claw", location: "平台", health: "running", publish: "published", owner: "雷艳艳", updatedAt: "2026-12-21 10:30", updatedBy: "雷艳艳", href: claw("claw-scientific-research") },
  { id: "claw-risk-review", name: "风控审核 Claw", kind: "claw", location: "平台", health: "abnormal", publish: "published", owner: "赵士杰", updatedAt: "2026-12-23 08:52", updatedBy: "刘浩然", href: claw("claw-risk-review") },
  { id: "claw-sales-pilot", name: "销售陪练 Claw", kind: "claw", location: "平台", health: "stopped", publish: "draft", owner: "Rowan", updatedAt: "2026-12-19 14:05", updatedBy: "陈雨桐", href: claw("claw-sales-pilot") },
  { id: "team-bidding", name: "投标 Team Agent", kind: "team", location: "平台", health: "running", publish: "published", owner: "赵士杰", updatedAt: "2026-12-23 09:20", updatedBy: "赵士杰", href: detail("team-bidding"), securityLevel: "内部" },
  { id: "multi-agent-scientific-research", name: "科研多智能体", kind: "multi", location: "平台", health: "running", publish: "published", owner: "雷艳艳", updatedAt: "2026-12-16 10:30", updatedBy: "雷艳艳", href: "/multi-agent/create?id=multi-agent-scientific-research" },
  { id: "flow-01", name: "数据清洗工作流", kind: "workflow", location: "平台", health: "running", publish: "published", owner: "赵士杰", updatedAt: "2026-12-22 16:10", updatedBy: "赵士杰", href: "/agent/flow-01" },
  { id: "process-09", name: "审批流程智能体", kind: "workflow", location: "平台", health: "stopped", publish: "draft", owner: "邸若楠", updatedAt: "2026-12-18 11:35", updatedBy: "邸若楠", href: "/agent/process-09" },
  { id: "hosted-tender", name: "标书审查智能体", kind: "hosted", framework: "dsh", location: "平台", health: "running", publish: "published", owner: "赵士杰", updatedAt: "2026-12-22 11:46", updatedBy: "赵士杰", href: detail("hosted-tender"), securityLevel: "内部" },
  { id: "hosted-test", name: "回归测试智能体", kind: "hosted", framework: "dsh", location: "平台", health: "running", publish: "pending", owner: "周天野", updatedAt: "2026-12-23 09:12", updatedBy: "周天野", href: detail("hosted-test"), securityLevel: "内部" },
  { id: "cli-code", name: "代码助手", kind: "local-cli", framework: "dsh", location: "MacBook Pro", health: "offline", publish: "draft", owner: "周天野", updatedAt: "2026-12-20 16:30", updatedBy: "周天野", href: detail("cli-code") },
  { id: "cli-deploy", name: "部署助手", kind: "local-cli", framework: "dsh", location: "build-server-02", health: "running", publish: "published", owner: "邸若楠", updatedAt: "2026-12-18 19:02", updatedBy: "邸若楠", href: detail("cli-deploy") },
  { id: "a2a-supplier", name: "供应商询价智能体", kind: "a2a", location: "外部服务", health: "running", publish: "published", owner: "Rowan", updatedAt: "2026-12-17 13:25", updatedBy: "Rowan", href: detail("a2a-supplier") },
  { id: "api-ticket", name: "工单分类智能体", kind: "api", location: "外部服务", health: "running", publish: "pending", owner: "邸若楠", updatedAt: "2026-12-22 18:40", updatedBy: "邸若楠", href: detail("api-ticket") },
  { id: "legacy-faq", name: "OSINT开源情报整编", kind: "legacy", location: "平台", health: "running", publish: "published", owner: "雷艳艳", updatedAt: "2026-11-28 09:15", updatedBy: "雷艳艳", href: "/agent/osint-01" },
];

export function findAgent(id: string) {
  return agentRecords.find((agent) => agent.id === id);
}
