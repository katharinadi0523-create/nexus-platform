"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button } from "@arco-design/web-react";
import { FieldList } from "@/components/agentos/shared/field-list";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { useMemoryStore } from "@/lib/mock/agentos/memory-stores";
import { ChangeLogTab } from "./change-log-tab";
import { confirmArchiveStore, confirmDeleteStore } from "./confirm-actions";
import { MemoriesTab } from "./memories-tab";
import { createDreamPath, MEMORY_PATH, Notice, STORE_KIND_LABEL, StoreStatusDot } from "./memory-labels";
import { MemoryNotFound } from "./memory-not-found";
import { MountsTab } from "./mounts-tab";
import { StoreDrawer } from "./store-drawer";

const TAB_KEYS = ["memories", "versions", "mounts", "info"] as const;
type DetailTab = (typeof TAB_KEYS)[number];

export function StoreDetailPage({ id }: { id: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const requested = useSearchParams().get("tab");
  const tab: DetailTab = TAB_KEYS.find((key) => key === requested) ?? "memories";
  const store = useMemoryStore(id);
  const [editOpen, setEditOpen] = useState(false);

  if (!store) return <MemoryNotFound title="记忆库详情" name="记忆库" backHref={MEMORY_PATH} />;

  const archived = Boolean(store.archivedAt);

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader
        title={store.name}
        status={<StoreStatusDot store={store} />}
        backHref={MEMORY_PATH}
        extra={
          <>
            {store.kind === "shared" ? (
              <Button type="secondary" status="danger" onClick={() => confirmDeleteStore(store, () => router.push(MEMORY_PATH))}>
                删除
              </Button>
            ) : null}
            {archived ? null : (
              <>
                {store.kind === "shared" ? (
                  <Button type="secondary" onClick={() => confirmArchiveStore(store)}>
                    归档
                  </Button>
                ) : null}
                <Button type="secondary" onClick={() => setEditOpen(true)}>
                  编辑
                </Button>
                <Button type="primary" onClick={() => router.push(createDreamPath(store.id))}>
                  发起记忆沉淀
                </Button>
              </>
            )}
          </>
        }
        tabs={[
          { key: "memories", title: `记忆（${store.memories.length}）` },
          { key: "versions", title: "变更记录" },
          { key: "mounts", title: `挂载的智能体（${store.mounts.length}）` },
          { key: "info", title: "基本信息" },
        ]}
        activeTab={tab}
        onTabChange={(key) => router.replace(`${pathname}?tab=${key}`)}
      />
      {tab === "memories" ? (
        <MemoriesTab store={store} />
      ) : (
        <div className="min-h-0 flex-1 overflow-auto p-6">
          {archived ? <Notice>这个记忆库已于 {store.archivedAt} 归档，只能查看。需要继续使用时，可以复制成一个新库。</Notice> : null}
          {tab === "versions" ? <ChangeLogTab store={store} /> : null}
          {tab === "mounts" ? <MountsTab store={store} /> : null}
          {tab === "info" ? (
            <FieldList
              labelWidth={74}
              fields={[
                { label: "名称", value: store.name },
                { label: "类型", value: STORE_KIND_LABEL[store.kind] },
                { label: "创建人", value: store.creator },
                { label: "创建时间", value: store.createdAt },
                { label: "更新时间", value: store.updatedAt },
                { label: "归档时间", value: store.archivedAt },
                { label: "描述", value: store.description, wide: true },
              ]}
            />
          ) : null}
        </div>
      )}
      <StoreDrawer visible={editOpen} record={store} onClose={() => setEditOpen(false)} />
    </div>
  );
}
