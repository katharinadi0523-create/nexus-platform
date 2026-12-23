"use client";

import { createBrowserStore } from "@/lib/agentos/browser-store";
import { formatDateTime } from "@/lib/agentos/format";
import { INTENT_ANALYSIS_WORKFLOW } from "@/lib/mock/workflow-data";

export type WorkflowStatus = "published" | "draft";

export const WORKFLOW_STATUS_LABEL: Record<WorkflowStatus, string> = {
  published: "已发布",
  draft: "未发布",
};

export interface WorkflowRecord {
  id: string;
  name: string;
  description: string;
  status: WorkflowStatus;
  nodeCount: number;
  usedByAgentIds: string[];
  creator: string;
  updatedAt: string;
  editorKey: string;
}

const INITIAL: WorkflowRecord[] = [
  {
    id: "agent-intent-analysis",
    name: "意图分析工作流",
    description: "解析输入报告，查询关联对象并给出处置动作。",
    status: "published",
    nodeCount: INTENT_ANALYSIS_WORKFLOW.nodes.length,
    usedByAgentIds: ["claw-risk-review", "hosted-tender"],
    creator: "赵士杰",
    updatedAt: "2026-12-23 09:06",
    editorKey: "agent-intent-analysis",
  },
  {
    id: "wf-ticket-route",
    name: "工单分流",
    description: "按工单类型分到对应处理路径。",
    status: "published",
    nodeCount: 4,
    usedByAgentIds: ["claw-ops-watch", "api-ticket"],
    creator: "邸若楠",
    updatedAt: "2026-12-22 18:20",
    editorKey: "wf-ticket-route",
  },
  {
    id: "wf-policy-qa",
    name: "制度问答编排",
    description: "先检索制度库，再组织答复。",
    status: "published",
    nodeCount: 4,
    usedByAgentIds: ["legacy-faq", "claw-office-assist"],
    creator: "雷艳艳",
    updatedAt: "2026-12-22 11:44",
    editorKey: "wf-policy-qa",
  },
  {
    id: "wf-invoice",
    name: "票据核验",
    description: "识别票据字段并核对附件是否齐全。",
    status: "draft",
    nodeCount: 4,
    usedByAgentIds: [],
    creator: "Rowan",
    updatedAt: "2026-12-21 16:02",
    editorKey: "wf-invoice",
  },
  {
    id: "wf-research",
    name: "课题资料汇总",
    description: "汇总课题文档并生成阶段说明。",
    status: "draft",
    nodeCount: 4,
    usedByAgentIds: ["claw-scientific-research"],
    creator: "雷艳艳",
    updatedAt: "2026-12-20 10:18",
    editorKey: "wf-research",
  },
  {
    id: "wf-supplier",
    name: "供应商询价",
    description: "整理询价条件并汇总回复。",
    status: "published",
    nodeCount: 4,
    usedByAgentIds: ["a2a-supplier"],
    creator: "Rowan",
    updatedAt: "2026-12-19 15:36",
    editorKey: "wf-supplier",
  },
];

const store = createBrowserStore<WorkflowRecord[]>("agentos.workflows.v2", INITIAL);
export const useWorkflows = store.use;

export function findWorkflow(id: string) {
  return store.get().find((item) => item.id === id);
}

const now = () => formatDateTime(Date.now());

export function addWorkflow(name: string, description: string, creator: string) {
  const id = `wf-new-${Date.now().toString(36)}`;
  const item: WorkflowRecord = {
    id,
    name,
    description,
    status: "draft",
    nodeCount: 4,
    usedByAgentIds: [],
    creator,
    updatedAt: now(),
    editorKey: id,
  };
  store.set((records) => [item, ...records]);
  return item;
}

export function updateWorkflowMeta(id: string, patch: Partial<Pick<WorkflowRecord, "name" | "description" | "status" | "updatedAt">>) {
  store.set((records) => records.map((item) => (item.id === id ? { ...item, ...patch, updatedAt: patch.updatedAt ?? now() } : item)));
}

export function copyWorkflow(id: string) {
  const source = store.get().find((item) => item.id === id);
  if (!source) return null;
  const nextId = `wf-copy-${Date.now().toString(36)}`;
  const item: WorkflowRecord = {
    ...source,
    id: nextId,
    name: `${source.name} 副本`,
    status: "draft",
    usedByAgentIds: [],
    updatedAt: now(),
    editorKey: source.editorKey,
  };
  store.set((records) => [item, ...records]);
  return item;
}

export function removeWorkflow(id: string) {
  store.set((records) => records.filter((item) => item.id !== id));
}
