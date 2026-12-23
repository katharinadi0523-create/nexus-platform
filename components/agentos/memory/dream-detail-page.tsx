"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Form, Input, Link as ArcoLink } from "@arco-design/web-react";
import { FieldList } from "@/components/agentos/shared/field-list";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { FORM_FIELD_EXTRA_CLASS } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { formatCompact } from "@/lib/agentos/format";
import {
  dismissDreamJob,
  DREAM_SESSIONS,
  publishDreamJob,
  saveDreamAsNewStore,
  useDreamJobs,
  type DreamChange,
  type DreamJob,
  type DreamStatus,
} from "@/lib/mock/agentos/memory-dreams";
import { useMemoryStores, type MemoryOperation, type MemoryStore } from "@/lib/mock/agentos/memory-stores";
import { confirmAction } from "./confirm-actions";
import { DiffView } from "./diff-view";
import { DREAM_LIST_PATH, DREAM_MODEL_LABEL, DreamStatusDot, Notice, OperationTag, storePath } from "./memory-labels";
import { MemoryNotFound } from "./memory-not-found";

const NO_CHANGES: Record<DreamStatus, { title: string; description: string }> = {
  running: { title: "正在整理", description: "完成后在这里审核每条变化" },
  failed: { title: "整理失败", description: "记忆库没有改动，可以重新发起" },
  pending_review: { title: "没有需要调整的内容", description: "记忆库保持不变" },
  published: { title: "没有需要调整的内容", description: "记忆库保持不变" },
  dismissed: { title: "没有需要调整的内容", description: "记忆库保持不变" },
};

function operationOf(change: DreamChange): MemoryOperation {
  if (change.before === null) return "created";
  return change.after === null ? "deleted" : "modified";
}

function SaveAsDrawer({
  job,
  store,
  visible,
  onClose,
}: {
  job: DreamJob;
  store: MemoryStore;
  visible: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const stores = useMemoryStores();
  const [form] = Form.useForm<{ name: string }>();

  return (
    <FormDrawer<{ name: string }>
      title="另存为新记忆库"
      visible={visible}
      form={form}
      initialValues={{ name: `${store.name}（${job.createdAt.slice(0, 10)}）` }}
      onSubmit={({ name }) => {
        const created = saveDreamAsNewStore(job, store, name.trim());
        globalMessage.ok("创建");
        router.push(storePath(created.id));
      }}
      onClose={onClose}
    >
      <Form.Item
        label="名称"
        field="name"
        extra={<span className={FORM_FIELD_EXTRA_CLASS}>原记忆库不变，整理后的内容存进新库，挂载关系需要重新设置</span>}
        rules={[
          { required: true, message: "请输入名称" },
          {
            validator: (value, callback) => {
              const name = value?.trim();
              if (value && !name) callback("请输入名称");
              else callback(stores.some((item) => item.name === name) ? "已有同名记忆库" : undefined);
            },
          },
        ]}
      >
        <Input maxLength={50} showWordLimit />
      </Form.Item>
    </FormDrawer>
  );
}

export function DreamDetailPage({ id }: { id: string }) {
  const router = useRouter();
  const job = useDreamJobs().find((item) => item.id === id);
  const store = useMemoryStores().find((item) => item.id === job?.storeId);
  const [saveAsOpen, setSaveAsOpen] = useState(false);

  if (!job) return <MemoryNotFound title="记忆沉淀详情" name="任务" backHref={DREAM_LIST_PATH} />;

  const reviewable = job.status === "pending_review" && job.changes.length > 0;
  const writable = Boolean(store && !store.archivedAt);
  const sessions = DREAM_SESSIONS.filter((session) => job.sessionIds.includes(session.id));
  const contentNow = (path: string) => store?.memories.find((memory) => memory.path === path)?.content ?? null;
  const outdated = reviewable && writable ? job.changes.filter((change) => contentNow(change.path) !== change.before) : [];

  const publish = () =>
    confirmAction(
      "确定要发布到记忆库吗？",
      `${job.changes.length} 处变化会写入「${job.storeName}」，挂载它的智能体随后就能读到。旧内容保留在历史版本里。`,
      "发布",
      () => publishDreamJob(job)
    );

  const dismiss = () =>
    confirmAction("确定要驳回这次整理吗？", "记忆库保持不变，这次的结果不能再发布。", "驳回", () => dismissDreamJob(job.id));

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader
        title={job.name}
        status={<DreamStatusDot status={job.status} />}
        backHref={DREAM_LIST_PATH}
        extra={
          reviewable ? (
            <>
              <Button type="secondary" onClick={dismiss}>
                驳回
              </Button>
              {store ? (
                <Button type="secondary" onClick={() => setSaveAsOpen(true)}>
                  另存为新库
                </Button>
              ) : null}
              <Button type="primary" disabled={!writable} onClick={publish}>
                发布
              </Button>
            </>
          ) : null
        }
      />
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-auto p-6">
        <FieldList
          labelWidth={88}
          fields={[
            {
              label: "目标记忆库",
              value: store ? (
                <ArcoLink onClick={() => router.push(storePath(store.id))}>{store.name}</ArcoLink>
              ) : (
                `${job.storeName}（已删除）`
              ),
            },
            { label: "模型档位", value: DREAM_MODEL_LABEL[job.model] },
            { label: "创建人", value: job.creator },
            { label: "创建时间", value: job.createdAt },
            { label: "现有记忆", value: job.useStoreContent ? "一起整理" : "不整理" },
            { label: "Token", value: formatCompact(job.tokens) },
            {
              label: "过往会话",
              value: sessions.length > 0 ? sessions.map((item) => `${item.title}（${item.agentName}）`).join("、") : undefined,
              wide: true,
            },
            { label: "整理要求", value: job.instructions || undefined, wide: true },
          ]}
        />
        <section className="flex min-w-0 flex-col gap-4">
          <h2 className="text-[16px] leading-6 font-semibold text-[color:var(--color-text-1)]">
            内容变化{job.changes.length > 0 ? `（${job.changes.length}）` : ""}
          </h2>
          {job.status === "pending_review" && !writable ? (
            <Notice>目标记忆库已{store ? "归档" : "删除"}，不能发布。</Notice>
          ) : null}
          {outdated.length > 0 ? (
            <Notice>{outdated.map((change) => change.path).join("、")} 在整理后又被改过，发布会覆盖后来的修改。</Notice>
          ) : null}
          {job.changes.length > 0 ? (
            job.changes.map((change) => (
              <article key={change.path} className="min-w-0">
                <h3 className="mb-2 flex min-w-0 items-center gap-2 text-[14px] leading-[22px] font-semibold text-[color:var(--color-text-1)]">
                  <OperationTag operation={operationOf(change)} />
                  <span className="min-w-0 truncate">{change.path}</span>
                </h3>
                <DiffView before={change.before} after={change.after} />
              </article>
            ))
          ) : (
            <PageLevelEmpty layout="inline" {...NO_CHANGES[job.status]} />
          )}
        </section>
      </div>
      {store ? <SaveAsDrawer job={job} store={store} visible={saveAsOpen} onClose={() => setSaveAsOpen(false)} /> : null}
    </div>
  );
}
