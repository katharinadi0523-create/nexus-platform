"use client";

import type { ReactNode } from "react";
import { Tag, type TagProps } from "@arco-design/web-react";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import type { DreamJob, DreamModel, DreamStatus } from "@/lib/mock/agentos/memory-dreams";
import type {
  MemoryAccess,
  MemoryActor,
  MemoryActorType,
  MemoryOperation,
  MemoryStore,
  MemoryStoreKind,
} from "@/lib/mock/agentos/memory-stores";

export const MEMORY_PATH = "/memory-management";
export const DREAM_LIST_PATH = `${MEMORY_PATH}?tab=dreaming`;
export const storePath = (id: string) => `${MEMORY_PATH}/stores/${id}`;
export const dreamPath = (id: string) => `${MEMORY_PATH}/dreaming/${id}`;
export const createDreamPath = (storeId: string) => `${DREAM_LIST_PATH}&create=1&storeId=${storeId}`;

export const STORE_KIND_LABEL: Record<MemoryStoreKind, string> = { shared: "共享", builtin: "智能体自带" };
export const ACCESS_LABEL: Record<MemoryAccess, string> = { read_only: "只读", read_write: "可读写" };
export const OPERATION_LABEL: Record<MemoryOperation, string> = { created: "新增", modified: "修改", deleted: "删除" };
export const ACTOR_LABEL: Record<MemoryActorType, string> = { user: "成员", agent: "智能体", dream: "记忆沉淀" };
export const DREAM_MODEL_LABEL: Record<DreamModel, string> = { standard: "标准", advanced: "增强" };

export const DREAM_STATUS: Record<DreamStatus, { label: string; color: string }> = {
  running: { label: "运行中", color: STATUS_DOT_COLOR.processing },
  pending_review: { label: "待审核", color: STATUS_DOT_COLOR.warning },
  published: { label: "已发布", color: STATUS_DOT_COLOR.success },
  dismissed: { label: "已驳回", color: STATUS_DOT_COLOR.stopped },
  failed: { label: "失败", color: STATUS_DOT_COLOR.failed },
};

const OPERATION_COLOR: Record<MemoryOperation, TagProps["color"]> = {
  created: "green",
  modified: "arcoblue",
  deleted: "red",
};

export function toOptions<Value extends string>(labels: Record<Value, string>) {
  return (Object.keys(labels) as Value[]).map((value) => ({ value, label: labels[value] }));
}

export function StoreStatusDot({ store }: { store: MemoryStore }) {
  return store.archivedAt ? (
    <ListTableStatusDot color={STATUS_DOT_COLOR.stopped} label="已归档" />
  ) : (
    <ListTableStatusDot color={STATUS_DOT_COLOR.running} label="使用中" />
  );
}

export function DreamStatusDot({ status }: { status: DreamStatus }) {
  return <ListTableStatusDot {...DREAM_STATUS[status]} />;
}

export function OperationTag({ operation }: { operation: MemoryOperation }) {
  return (
    <Tag bordered={false} color={OPERATION_COLOR[operation]}>
      {OPERATION_LABEL[operation]}
    </Tag>
  );
}

/** “运维值守 Claw · 会话：网关超时告警处置” */
export function actorText(actor: MemoryActor) {
  return actor.session ? `${actor.name} · 会话：${actor.session}` : actor.name;
}

export function dreamInputText(job: Pick<DreamJob, "useStoreContent" | "sessionIds">) {
  const parts = [
    job.useStoreContent ? "库里现有记忆" : "",
    job.sessionIds.length > 0 ? `${job.sessionIds.length} 个会话` : "",
  ];
  return parts.filter(Boolean).join("、");
}

/** 内容区里的一行提示。 */
export function Notice({ children }: { children: ReactNode }) {
  return (
    <p className="mb-4 rounded-[4px] bg-[color:var(--color-fill-2)] px-4 py-2 text-[14px] leading-[22px] text-[color:var(--color-text-2)]">
      {children}
    </p>
  );
}
