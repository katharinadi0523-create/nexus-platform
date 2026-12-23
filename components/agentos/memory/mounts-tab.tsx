"use client";

import { useMemo, useState } from "react";
import { Button, Link as ArcoLink, Tag, type TableColumnProps } from "@arco-design/web-react";
import { AgentNameLink } from "@/components/agentos/shared/agent-fields";
import { DataTable } from "@/components/agentos/shared/data-table";
import { TableColumnFilterTitle } from "@/components/aiux/components/TableColumnFilterTitle";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { useAgents } from "@/lib/agentos/agent-store";
import { removeMemoryMount, type MemoryMount, type MemoryStore } from "@/lib/mock/agentos/memory-stores";
import { confirmAction } from "./confirm-actions";
import { ACCESS_LABEL, toOptions } from "./memory-labels";
import { MountDrawer } from "./mount-drawer";

/** 哪些智能体在用这个库，能不能写。 */
export function MountsTab({ store }: { store: MemoryStore }) {
  const agents = useAgents();
  const archived = Boolean(store.archivedAt);
  const locked = archived || store.kind === "builtin";
  const [access, setAccess] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<MemoryMount>();

  const agentOf = (id: string) => agents.find((agent) => agent.id === id);
  const nameOf = (id: string) => agentOf(id)?.name ?? "已删除的智能体";
  const rows = useMemo(() => store.mounts.filter((mount) => !access || mount.access === access), [store.mounts, access]);

  const openDrawer = (mount?: MemoryMount) => {
    setEditing(mount);
    setDrawerOpen(true);
  };

  const columns: TableColumnProps<MemoryMount>[] = [
    {
      title: "智能体",
      dataIndex: "agentId",
      width: 200,
      render: (id: string) => {
        const agent = agentOf(id);
        return agent ? <AgentNameLink agent={agent} /> : nameOf(id);
      },
    },
    {
      title: <TableColumnFilterTitle title="权限" options={toOptions(ACCESS_LABEL)} value={access} onChange={setAccess} />,
      dataIndex: "access",
      width: 110,
      render: (_: unknown, mount) => (
        <Tag bordered={false} color={mount.access === "read_write" ? "orange" : "gray"}>
          {ACCESS_LABEL[mount.access]}
        </Tag>
      ),
    },
    {
      title: "使用说明",
      dataIndex: "instructions",
      ellipsis: true,
      width: 360,
      render: (text: string) => <TableEllipsisCell tooltip={text}>{text || "—"}</TableEllipsisCell>,
    },
    {
      title: "更新时间",
      dataIndex: "updatedAt",
      width: 176,
      render: (time: string) => <span className="tabular-nums">{time}</span>,
    },
    {
      title: "操作",
      dataIndex: "id",
      width: 120,
      fixed: "right",
      render: (_: unknown, mount) => (
        <span className="service-manage-actions inline-flex items-center gap-3">
          <ArcoLink disabled={archived} onClick={() => openDrawer(mount)}>
            编辑
          </ArcoLink>
          <ArcoLink
            status="error"
            disabled={locked}
            onClick={() =>
              confirmAction(
                `确定要从「${nameOf(mount.agentId)}」移除吗？`,
                "移除后，这个智能体的新会话读不到这个库。它写过的记忆会保留。",
                "移除",
                () => removeMemoryMount(store.id, mount.agentId)
              )
            }
          >
            移除
          </ArcoLink>
        </span>
      ),
    },
  ];

  return (
    <>
      <DataTable<MemoryMount>
        rows={rows}
        columns={columns}
        rowKey={(mount) => mount.agentId}
        searchPlaceholder="搜索智能体或使用说明"
        searchText={(mount) => `${nameOf(mount.agentId)} ${mount.instructions}`}
        scrollX={966}
        actions={
          locked ? null : (
            <Button type="primary" onClick={() => openDrawer()}>
              挂载给智能体
            </Button>
          )
        }
      />
      <MountDrawer store={store} visible={drawerOpen} record={editing} onClose={() => setDrawerOpen(false)} />
    </>
  );
}
