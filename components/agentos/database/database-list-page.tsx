"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Link as ArcoLink, Modal } from "@arco-design/web-react";
import { IconPlus } from "@arco-design/web-react/icon";
import { AddedResources } from "@/components/agentos/plaza/knowledge/added-resources";
import { DataTable } from "@/components/agentos/shared/data-table";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { TableColumnFilterTitle, TableColumnSortTitle } from "@/components/aiux/components/TableColumnFilterTitle";
import { LIST_TABLE_NAME_LINK_CLASSNAME } from "@/components/aiux/patterns/listTableNameLink";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import {
  addDatabaseConnection,
  DATABASE_TYPE_LABEL,
  DATABASE_TYPES,
  databaseCreators,
  removeDatabaseConnection,
  updateDatabaseConnection,
  useDatabaseConnections,
  type DatabaseConnection,
  type DatabaseType,
} from "@/lib/mock/agentos/databases";
import { DatabaseDrawer } from "./database-drawer";

type SortOrder = "ascend" | "descend" | null;

export function DatabaseListPage() {
  const router = useRouter();
  const rows = useDatabaseConnections();
  const [typeFilter, setTypeFilter] = useState<string | null>(null);
  const [creatorFilter, setCreatorFilter] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<SortOrder>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<DatabaseConnection | null>(null);

  const filtered = useMemo(() => {
    let next = rows.filter((row) => {
      if (typeFilter && row.type !== typeFilter) return false;
      if (creatorFilter && row.creator !== creatorFilter) return false;
      return true;
    });
    if (sortOrder) {
      const dir = sortOrder === "ascend" ? 1 : -1;
      next = [...next].sort((a, b) => a.createdAt.localeCompare(b.createdAt) * dir);
    }
    return next;
  }, [rows, typeFilter, creatorFilter, sortOrder]);

  const cycleSort = () => {
    setSortOrder((current) => (current === null ? "ascend" : current === "ascend" ? "descend" : null));
  };

  const confirmDelete = (row: DatabaseConnection) => {
    Modal.confirm({
      title: `确定要删除「${row.name}」吗？`,
      content: "删除后不可恢复，已配置给智能体的表和字段将一并失效。",
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        removeDatabaseConnection(row.id);
        globalMessage.ok("删除");
      },
    });
  };

  return (
    <div className="flex min-h-full min-w-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader title="数据库" />
      <div className="flex flex-1 flex-col p-6">
        <AddedResources type="database" />
        <DataTable
          rows={filtered}
          rowKey={(row) => row.id}
          searchPlaceholder="搜索数据库名称或描述"
          searchText={(row) => `${row.name} ${row.description}`}
          scrollX={1100}
          actions={
            <Button
              type="primary"
              icon={<IconPlus />}
              onClick={() => {
                setEditing(null);
                setDrawerOpen(true);
              }}
            >
              添加数据库
            </Button>
          }
          columns={[
            {
              title: "数据库名称",
              dataIndex: "name",
              width: 180,
              render: (name: string, row: DatabaseConnection) => (
                <Link href={`/database/${row.id}`} className={LIST_TABLE_NAME_LINK_CLASSNAME}>
                  {name}
                </Link>
              ),
            },
            {
              title: (
                <TableColumnFilterTitle
                  title="数据库类型"
                  options={DATABASE_TYPES.map((item) => ({ label: item.label, value: item.value }))}
                  value={typeFilter}
                  onChange={setTypeFilter}
                />
              ),
              width: 140,
              render: (_: unknown, row: DatabaseConnection) => DATABASE_TYPE_LABEL[row.type as DatabaseType],
            },
            { title: "数据库描述", dataIndex: "description", width: 280 },
            {
              title: (
                <TableColumnFilterTitle
                  title="创建人"
                  options={databaseCreators().map((name) => ({ label: name, value: name }))}
                  value={creatorFilter}
                  onChange={setCreatorFilter}
                />
              ),
              width: 120,
              render: (_: unknown, row: DatabaseConnection) => row.creator,
            },
            {
              title: <TableColumnSortTitle title="创建时间" sort={{ order: sortOrder, onClick: cycleSort }} />,
              dataIndex: "createdAt",
              width: 160,
            },
            {
              title: "操作",
              width: 180,
              fixed: "right",
              render: (_: unknown, row: DatabaseConnection) => (
                <span className="service-manage-actions inline-flex items-center gap-3">
                  <ArcoLink onClick={() => router.push(`/database/${row.id}`)}>配置</ArcoLink>
                  <ArcoLink
                    onClick={() => {
                      setEditing(row);
                      setDrawerOpen(true);
                    }}
                  >
                    编辑
                  </ArcoLink>
                  <ArcoLink status="error" onClick={() => confirmDelete(row)}>
                    删除
                  </ArcoLink>
                </span>
              ),
            },
          ]}
        />
      </div>
      <DatabaseDrawer
        visible={drawerOpen}
        record={editing}
        onClose={() => setDrawerOpen(false)}
        onSubmit={(input) => {
          if (editing) {
            updateDatabaseConnection(editing.id, input);
            globalMessage.ok("保存");
          } else {
            addDatabaseConnection(input, "邸若楠");
            globalMessage.ok("创建");
          }
        }}
      />
    </div>
  );
}
