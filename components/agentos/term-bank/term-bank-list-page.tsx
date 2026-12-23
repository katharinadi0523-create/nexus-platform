"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Button, Link as ArcoLink, Modal, type TableColumnProps } from "@arco-design/web-react";
import { DataTable } from "@/components/agentos/shared/data-table";
import { PageHeader } from "@/components/agentos/shared/page-header";
import {
  TableColumnFilterTitle,
  TableColumnSortTitle,
  type TableColumnFilterSortOrder,
} from "@/components/aiux/components/TableColumnFilterTitle";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { LIST_TABLE_NAME_LINK_CLASSNAME } from "@/components/aiux/patterns/listTableNameLink";
import { removeTermBank, termEntryCount, useTermBanks, type TermBank } from "@/lib/mock/agentos/term-banks";
import { TermBankDrawer } from "./term-bank-drawer";

type SortField = "count" | "updatedAt" | "createdAt";

interface SortState {
  field: SortField | null;
  order: TableColumnFilterSortOrder;
}

const COMPARE: Record<SortField, (a: TermBank, b: TermBank) => number> = {
  count: (a, b) => termEntryCount(a) - termEntryCount(b),
  updatedAt: (a, b) => a.updatedAt.localeCompare(b.updatedAt),
  createdAt: (a, b) => a.createdAt.localeCompare(b.createdAt),
};

function confirmDelete(bank: TermBank) {
  Modal.confirm({
    title: `确定要删除「${bank.name}」吗？`,
    content: `删除后不可恢复，库内 ${termEntryCount(bank)} 条词条会一并删除，使用该术语库的 Agent 将无法继续引用。`,
    okText: "确定",
    cancelText: "取消",
    onOk: () => {
      removeTermBank(bank.id);
      globalMessage.ok("删除");
    },
  });
}

export function TermBankListPage() {
  const banks = useTermBanks();
  const [creatorFilter, setCreatorFilter] = useState<string | null>(null);
  const [sort, setSort] = useState<SortState>({ field: null, order: null });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<TermBank | null>(null);

  const creatorOptions = useMemo(
    () => [...new Set(banks.map((bank) => bank.creator))].map((name) => ({ label: name, value: name })),
    [banks]
  );

  const rows = useMemo(() => {
    const filtered = banks.filter((bank) => !creatorFilter || bank.creator === creatorFilter);
    if (!sort.field || !sort.order) return filtered;
    const compare = COMPARE[sort.field];
    const direction = sort.order === "ascend" ? 1 : -1;
    return filtered.sort((a, b) => compare(a, b) * direction);
  }, [banks, creatorFilter, sort]);

  const sortControl = (field: SortField) => ({
    order: sort.field === field ? sort.order : null,
    onClick: () =>
      setSort((current) => {
        if (current.field !== field) return { field, order: "ascend" };
        if (current.order === "ascend") return { field, order: "descend" };
        return { field: null, order: null };
      }),
  });

  const openDrawer = (bank: TermBank | null) => {
    setEditing(bank);
    setDrawerOpen(true);
  };

  const columns: TableColumnProps<TermBank>[] = [
    {
      title: "名称",
      dataIndex: "name",
      width: 180,
      render: (name: string, bank) => (
        <Link href={`/term-bank/${bank.id}`} className={LIST_TABLE_NAME_LINK_CLASSNAME}>
          {name}
        </Link>
      ),
    },
    {
      title: <TableColumnSortTitle title="词条数量" sort={sortControl("count")} />,
      dataIndex: "entries",
      width: 120,
      render: (_: unknown, bank) => <span className="tabular-nums">{termEntryCount(bank)}</span>,
    },
    {
      title: "描述",
      dataIndex: "description",
      ellipsis: true,
      width: 260,
      render: (description: string) => (
        <TableEllipsisCell tooltip={description}>{description || "—"}</TableEllipsisCell>
      ),
    },
    {
      title: (
        <TableColumnFilterTitle
          title="创建人"
          options={creatorOptions}
          value={creatorFilter}
          onChange={setCreatorFilter}
        />
      ),
      dataIndex: "creator",
      width: 110,
    },
    {
      title: <TableColumnSortTitle title="更新时间" sort={sortControl("updatedAt")} />,
      dataIndex: "updatedAt",
      width: 176,
      render: (time: string) => <span className="tabular-nums">{time}</span>,
    },
    {
      title: <TableColumnSortTitle title="创建时间" sort={sortControl("createdAt")} />,
      dataIndex: "createdAt",
      width: 176,
      render: (time: string) => <span className="tabular-nums">{time}</span>,
    },
    {
      title: "操作",
      dataIndex: "id",
      width: 120,
      fixed: "right",
      render: (_: unknown, bank) => (
        <span className="service-manage-actions inline-flex items-center gap-3">
          <ArcoLink onClick={() => openDrawer(bank)}>编辑</ArcoLink>
          <ArcoLink status="error" onClick={() => confirmDelete(bank)}>
            删除
          </ArcoLink>
        </span>
      ),
    },
  ];

  return (
    <div className="flex min-h-full min-w-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader title="术语库" />
      <div className="flex flex-1 flex-col p-6">
        <DataTable<TermBank>
          rows={rows}
          columns={columns}
          rowKey={(bank) => bank.id}
          searchPlaceholder="搜索术语库名称或描述"
          searchText={(bank) => `${bank.name} ${bank.description}`}
          scrollX={1132}
          showJumper
          actions={
            <Button type="primary" onClick={() => openDrawer(null)}>
              创建术语库
            </Button>
          }
        />
      </div>
      <TermBankDrawer visible={drawerOpen} record={editing} onClose={() => setDrawerOpen(false)} />
    </div>
  );
}
