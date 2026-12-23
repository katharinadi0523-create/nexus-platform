"use client";

import { useMemo, useState } from "react";
import { Drawer, Link as ArcoLink, type TableColumnProps } from "@arco-design/web-react";
import { DataTable } from "@/components/agentos/shared/data-table";
import { TableColumnFilterTitle } from "@/components/aiux/components/TableColumnFilterTitle";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { FORM_DRAWER_ARCO_CLASS } from "@/components/aiux/patterns/formPageLayout";
import type { MemoryStore, MemoryVersion } from "@/lib/mock/agentos/memory-stores";
import { ACTOR_LABEL, actorText, OPERATION_LABEL, OperationTag, toOptions } from "./memory-labels";
import { VersionDetail } from "./version-detail";

/** 全库的变更，包括已删除的记忆。 */
export function ChangeLogTab({ store }: { store: MemoryStore }) {
  const [operation, setOperation] = useState<string | null>(null);
  const [actorType, setActorType] = useState<string | null>(null);
  const [openId, setOpenId] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const opened = store.versions.find((version) => version.id === openId);

  const rows = useMemo(
    () =>
      store.versions.filter(
        (version) =>
          (!operation || version.operation === operation) && (!actorType || version.actor.type === actorType)
      ),
    [store.versions, operation, actorType]
  );

  const open = (version: MemoryVersion) => {
    setOpenId(version.id);
    setDrawerOpen(true);
  };

  const columns: TableColumnProps<MemoryVersion>[] = [
    {
      title: "时间",
      dataIndex: "createdAt",
      width: 176,
      render: (time: string) => <span className="tabular-nums">{time}</span>,
    },
    {
      title: (
        <TableColumnFilterTitle title="操作类型" options={toOptions(OPERATION_LABEL)} value={operation} onChange={setOperation} />
      ),
      dataIndex: "operation",
      width: 120,
      render: (_: unknown, version) => <OperationTag operation={version.operation} />,
    },
    {
      title: "记忆",
      dataIndex: "path",
      ellipsis: true,
      width: 240,
      render: (path: string) => <TableEllipsisCell tooltip={path}>{path}</TableEllipsisCell>,
    },
    {
      title: (
        <TableColumnFilterTitle title="来源" options={toOptions(ACTOR_LABEL)} value={actorType} onChange={setActorType} />
      ),
      dataIndex: "actorType",
      width: 120,
      render: (_: unknown, version) => ACTOR_LABEL[version.actor.type],
    },
    {
      title: "操作人",
      dataIndex: "actor",
      ellipsis: true,
      width: 260,
      render: (_: unknown, version) => (
        <TableEllipsisCell tooltip={actorText(version.actor)}>{actorText(version.actor)}</TableEllipsisCell>
      ),
    },
    {
      title: "操作",
      dataIndex: "id",
      width: 140,
      fixed: "right",
      render: (_: unknown, version) => (
        <span className="service-manage-actions inline-flex items-center gap-3">
          <ArcoLink onClick={() => open(version)}>{version.redacted ? "查看（已擦除）" : "查看"}</ArcoLink>
        </span>
      ),
    },
  ];

  return (
    <>
      <DataTable<MemoryVersion>
        rows={rows}
        columns={columns}
        rowKey={(version) => version.id}
        searchPlaceholder="搜索路径、操作人或会话"
        searchText={(version) => `${version.path} ${actorText(version.actor)}`}
        scrollX={1056}
      />
      <Drawer
        className={FORM_DRAWER_ARCO_CLASS}
        width={720}
        title={opened?.path ?? "变更"}
        visible={drawerOpen && Boolean(opened)}
        footer={null}
        onCancel={() => setDrawerOpen(false)}
        unmountOnExit
      >
        {opened ? <VersionDetail store={store} version={opened} /> : null}
      </Drawer>
    </>
  );
}
