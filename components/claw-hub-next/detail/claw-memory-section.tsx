"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, Form, Input, Link as ArcoLink, Select, Tag } from "@arco-design/web-react";
import { confirmAction } from "@/components/agentos/memory/confirm-actions";
import { ACCESS_LABEL, STORE_KIND_LABEL, storePath } from "@/components/agentos/memory/memory-labels";
import { MEMORY_ACCESS_OPTIONS } from "@/components/agentos/memory/mount-drawer";
import { DataTable } from "@/components/agentos/shared/data-table";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { OptionCards } from "@/components/agentos/shared/option-cards";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { LIST_TABLE_NAME_LINK_CLASSNAME } from "@/components/aiux/patterns/listTableNameLink";
import { SectionCard } from "@/components/claw-hub-next/detail/section-card";
import {
  MEMORY_INSTRUCTIONS_MAX_LENGTH,
  MOUNTS_PER_AGENT,
  removeMemoryMount,
  saveMemoryMount,
  useMemoryStores,
  type MemoryAccess,
} from "@/lib/mock/agentos/memory-stores";

interface MountValues {
  storeId: string;
  access: MemoryAccess;
  instructions: string;
}

/** 这个 Claw 挂载了哪些记忆库。和记忆库详情里的“挂载”是同一份数据。 */
export function ClawMemorySection({ clawId, clawName }: { clawId: string; clawName: string }) {
  const stores = useMemoryStores().filter((store) => !store.archivedAt);
  const [form] = Form.useForm<MountValues>();
  const [editing, setEditing] = useState<string | "new">();
  const rows = stores.flatMap((store) => store.mounts.filter((mount) => mount.agentId === clawId).map((mount) => ({ store, mount })));
  const current = rows.find((row) => row.store.id === editing);
  const available = stores.filter((store) => store.kind === "shared" && !rows.some((row) => row.store.id === store.id));

  return (
    <SectionCard
      title="记忆"
      description={`挂载记忆库后，它可以在任务里查阅；设成可读写时还能写入。最多挂载 ${MOUNTS_PER_AGENT} 个。`}
      action={
        <Button type="primary" disabled={!available.length || rows.length >= MOUNTS_PER_AGENT} onClick={() => setEditing("new")}>
          挂载记忆库
        </Button>
      }
    >
      <DataTable
        rows={rows}
        rowKey={(row) => row.store.id}
        scrollX={820}
        columns={[
          {
            title: "记忆库",
            width: 200,
            render: (_, { store }) => (
              <Link href={storePath(store.id)} className={LIST_TABLE_NAME_LINK_CLASSNAME}>
                {store.name}
              </Link>
            ),
          },
          { title: "类型", width: 110, render: (_, { store }) => STORE_KIND_LABEL[store.kind] },
          {
            title: "权限",
            width: 100,
            render: (_, { mount }) => (
              <Tag bordered={false} color={mount.access === "read_write" ? "orange" : "gray"}>
                {ACCESS_LABEL[mount.access]}
              </Tag>
            ),
          },
          { title: "使用说明", width: 300, render: (_, { mount }) => <TableEllipsisCell tooltip={mount.instructions}>{mount.instructions || "—"}</TableEllipsisCell> },
          {
            title: "操作",
            width: 110,
            fixed: "right",
            render: (_, { store }) => (
              <span className="service-manage-actions inline-flex items-center gap-3">
                <ArcoLink onClick={() => setEditing(store.id)}>编辑</ArcoLink>
                <ArcoLink
                  status="error"
                  disabled={store.kind === "builtin"}
                  onClick={() =>
                    confirmAction(`确定要移除「${store.name}」吗？`, `移除后，${clawName}的新会话读不到这个库。它写过的记忆会保留。`, "移除", () => removeMemoryMount(store.id, clawId))
                  }
                >
                  移除
                </ArcoLink>
              </span>
            ),
          },
        ]}
      />
      <FormDrawer<MountValues>
        title={editing === "new" ? "挂载记忆库" : "编辑挂载"}
        visible={Boolean(editing)}
        form={form}
        initialValues={{ storeId: current?.store.id, access: current?.mount.access ?? "read_only", instructions: current?.mount.instructions ?? "" }}
        onClose={() => setEditing(undefined)}
        onSubmit={({ storeId, access, instructions }) => {
          saveMemoryMount(storeId, { agentId: clawId, access, instructions: instructions?.trim() ?? "" });
          globalMessage.ok(editing === "new" ? "挂载" : "保存");
        }}
      >
        <Form.Item label="记忆库" field="storeId" disabled={Boolean(current)} rules={[{ required: true, message: "请选择记忆库" }]}>
          <Select placeholder="请选择记忆库" options={(current ? [current.store] : available).map((store) => ({ value: store.id, label: store.name }))} />
        </Form.Item>
        <Form.Item label="权限" field="access">
          <OptionCards options={MEMORY_ACCESS_OPTIONS} columns={2} ariaLabel="权限" />
        </Form.Item>
        <Form.Item label="使用说明" field="instructions" extra="告诉它什么时候查、什么内容可以写。新会话开始生效">
          <Input.TextArea maxLength={MEMORY_INSTRUCTIONS_MAX_LENGTH} showWordLimit autoSize={{ minRows: 4, maxRows: 10 }} />
        </Form.Item>
      </FormDrawer>
    </SectionCard>
  );
}
