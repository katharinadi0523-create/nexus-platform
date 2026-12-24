"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Checkbox, Dropdown, Link as ArcoLink, Menu, type TableColumnProps } from "@arco-design/web-react";
import { AddedResources } from "@/components/agentos/plaza/knowledge/added-resources";
import { DataTable } from "@/components/agentos/shared/data-table";
import {
  TableColumnFilterTitle,
  TableColumnSortTitle,
  type TableColumnFilterSortOrder,
} from "@/components/aiux/components/TableColumnFilterTitle";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { LIST_TABLE_NAME_LINK_CLASSNAME } from "@/components/aiux/patterns/listTableNameLink";
import { useMemoryStores, type MemoryStore } from "@/lib/mock/agentos/memory-stores";
import { confirmArchiveStore, confirmDeleteStore } from "./confirm-actions";
import { createDreamPath, STORE_KIND_LABEL, storePath, StoreStatusDot, toOptions } from "./memory-labels";
import { StoreDrawer } from "./store-drawer";

interface DrawerState {
  record?: MemoryStore;
  copyFrom?: MemoryStore;
}

export function StoreTable() {
  const router = useRouter();
  const stores = useMemoryStores();
  const [kind, setKind] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [timeSort, setTimeSort] = useState<TableColumnFilterSortOrder>(null);
  const [drawer, setDrawer] = useState<DrawerState>({});
  const [drawerOpen, setDrawerOpen] = useState(false);

  const rows = useMemo(() => {
    const filtered = stores.filter((store) => (showArchived || !store.archivedAt) && (!kind || store.kind === kind));
    if (!timeSort) return filtered;
    const direction = timeSort === "ascend" ? 1 : -1;
    return filtered.sort((a, b) => a.updatedAt.localeCompare(b.updatedAt) * direction);
  }, [stores, kind, showArchived, timeSort]);

  const openDrawer = (state: DrawerState) => {
    setDrawer(state);
    setDrawerOpen(true);
  };

  const columns: TableColumnProps<MemoryStore>[] = [
    {
      title: "名称",
      dataIndex: "name",
      width: 180,
      render: (name: string, store) => (
        <Link href={storePath(store.id)} className={LIST_TABLE_NAME_LINK_CLASSNAME}>
          {name}
        </Link>
      ),
    },
    {
      title: "描述",
      dataIndex: "description",
      ellipsis: true,
      width: 260,
      render: (description: string) => <TableEllipsisCell tooltip={description}>{description}</TableEllipsisCell>,
    },
    {
      title: (
        <TableColumnFilterTitle title="类型" options={toOptions(STORE_KIND_LABEL)} value={kind} onChange={setKind} />
      ),
      dataIndex: "kind",
      width: 120,
      render: (_: unknown, store) => STORE_KIND_LABEL[store.kind],
    },
    {
      title: "记忆",
      dataIndex: "memories",
      width: 80,
      render: (_: unknown, store) => <span className="tabular-nums">{store.memories.length} 条</span>,
    },
    {
      title: "挂载",
      dataIndex: "mounts",
      width: 110,
      render: (_: unknown, store) => (
        <ArcoLink onClick={() => router.push(`${storePath(store.id)}?tab=mounts`)}>{store.mounts.length} 个智能体</ArcoLink>
      ),
    },
    {
      title: "状态",
      dataIndex: "archivedAt",
      width: 100,
      render: (_: unknown, store) => <StoreStatusDot store={store} />,
    },
    {
      title: (
        <TableColumnSortTitle
          title="更新时间"
          sort={{
            order: timeSort,
            onClick: () =>
              setTimeSort((current) => (current === null ? "ascend" : current === "ascend" ? "descend" : null)),
          }}
        />
      ),
      dataIndex: "updatedAt",
      width: 176,
      render: (time: string) => <span className="tabular-nums">{time}</span>,
    },
    {
      title: "操作",
      dataIndex: "id",
      width: 180,
      fixed: "right",
      render: (_: unknown, store) => {
        const archived = Boolean(store.archivedAt);
        return (
          <span className="service-manage-actions inline-flex items-center gap-3">
            <ArcoLink disabled={archived} onClick={() => openDrawer({ record: store })}>
              编辑
            </ArcoLink>
            <ArcoLink disabled={archived} onClick={() => router.push(createDreamPath(store.id))}>
              记忆沉淀
            </ArcoLink>
            <Dropdown
              trigger="click"
              position="br"
              droplist={
                <Menu
                  onClickMenuItem={(key) => {
                    if (key === "copy") openDrawer({ copyFrom: store });
                    if (key === "archive") confirmArchiveStore(store);
                    if (key === "delete") confirmDeleteStore(store);
                  }}
                >
                  <Menu.Item key="copy">复制</Menu.Item>
                  {store.kind === "shared" && !archived ? <Menu.Item key="archive">归档</Menu.Item> : null}
                  {store.kind === "shared" ? <Menu.Item key="delete">删除</Menu.Item> : null}
                </Menu>
              }
            >
              <ArcoLink>更多</ArcoLink>
            </Dropdown>
          </span>
        );
      },
    },
  ];

  return (
    <>
      <AddedResources type="memory" />
      <DataTable<MemoryStore>
        rows={rows}
        columns={columns}
        rowKey={(store) => store.id}
        searchPlaceholder="搜索记忆库名称或描述"
        searchText={(store) => `${store.name} ${store.description}`}
        scrollX={1206}
        filters={
          <Checkbox checked={showArchived} onChange={setShowArchived}>
            显示已归档
          </Checkbox>
        }
        actions={
          <Button type="primary" onClick={() => openDrawer({})}>
            创建记忆库
          </Button>
        }
      />
      <StoreDrawer
        visible={drawerOpen}
        {...drawer}
        onClose={() => setDrawerOpen(false)}
        onCreated={(store) => router.push(storePath(store.id))}
      />
    </>
  );
}
