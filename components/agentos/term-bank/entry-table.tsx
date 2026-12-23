"use client";

import { useMemo, useState } from "react";
import { Button, Link as ArcoLink, Modal, Tooltip, type TableColumnProps } from "@arco-design/web-react";
import { DataTable } from "@/components/agentos/shared/data-table";
import { TableColumnSortTitle, type TableColumnFilterSortOrder } from "@/components/aiux/components/TableColumnFilterTitle";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import {
  removeTermEntries,
  TERM_ENTRY_LIMIT,
  type TermBank,
  type TermEntry,
  type TermEntryKind,
} from "@/lib/mock/agentos/term-banks";
import { EntryDrawer } from "./entry-drawer";
import { ENTRY_KIND_TEXT } from "./entry-kinds";
import { ImportDrawer } from "./import-drawer";

/** 术语库里的一类词条：搜索、批量删除、导入、创建和编辑。 */
export function EntryTable({ bank, kind }: { bank: TermBank; kind: TermEntryKind }) {
  const text = ENTRY_KIND_TEXT[kind];
  const entries = bank.entries[kind];
  const full = entries.length >= TERM_ENTRY_LIMIT;
  const [timeSort, setTimeSort] = useState<TableColumnFilterSortOrder>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<TermEntry | null>(null);
  const [importOpen, setImportOpen] = useState(false);

  const rows = useMemo(() => {
    if (!timeSort) return entries;
    const direction = timeSort === "ascend" ? 1 : -1;
    return [...entries].sort((a, b) => a.updatedAt.localeCompare(b.updatedAt) * direction);
  }, [entries, timeSort]);

  const openDrawer = (entry: TermEntry | null) => {
    setEditing(entry);
    setDrawerOpen(true);
  };

  const confirmDelete = (ids: string[], title: string) => {
    Modal.confirm({
      title,
      content: "删除后不可恢复，使用该术语库的 Agent 将不再识别这些词条。",
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        removeTermEntries(bank.id, kind, ids);
        setSelected((current) => current.filter((id) => !ids.includes(id)));
        globalMessage.ok("删除");
      },
    });
  };

  const columns: TableColumnProps<TermEntry>[] = [
    {
      title: text.wordLabel,
      dataIndex: "word",
      ellipsis: true,
      width: 220,
      render: (word: string) => (
        <TableEllipsisCell tooltip={word}>
          <span className="font-semibold text-[color:var(--color-text-1)]">{word}</span>
        </TableEllipsisCell>
      ),
    },
    {
      title: text.contentLabel,
      dataIndex: "content",
      ellipsis: true,
      width: 420,
      render: (_: unknown, entry) => {
        const content = kind === "synonym" ? entry.synonyms.join("、") : entry.definition;
        return <TableEllipsisCell tooltip={content}>{content || "—"}</TableEllipsisCell>;
      },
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
      width: 180,
      render: (time: string) => <span className="tabular-nums">{time}</span>,
    },
    {
      title: "操作",
      dataIndex: "id",
      width: 120,
      fixed: "right",
      render: (_: unknown, entry) => (
        <span className="service-manage-actions inline-flex items-center gap-3">
          <ArcoLink onClick={() => openDrawer(entry)}>编辑</ArcoLink>
          <ArcoLink status="error" onClick={() => confirmDelete([entry.id], `确定要删除「${entry.word}」吗？`)}>
            删除
          </ArcoLink>
        </span>
      ),
    },
  ];

  const limitTip = `${text.name}最多 ${TERM_ENTRY_LIMIT} 条`;

  return (
    <>
      <p className="mb-4 text-[14px] leading-[22px] text-[color:var(--color-text-3)]">
        {text.hint}
        {limitTip}。
      </p>
      <DataTable<TermEntry>
        rows={rows}
        columns={columns}
        rowKey={(entry) => entry.id}
        searchPlaceholder={`搜索${text.wordLabel}或${text.contentLabel}`}
        searchText={(entry) => `${entry.word} ${entry.synonyms.join(" ")} ${entry.definition}`}
        scrollX={980}
        showJumper
        rowSelection={{
          type: "checkbox",
          preserveSelectedRowKeys: true,
          selectedRowKeys: selected,
          onChange: (keys) => setSelected(keys.map(String)),
        }}
        actions={
          <>
            <Button
              type="secondary"
              disabled={selected.length === 0}
              onClick={() => confirmDelete(selected, `确定要删除选中的 ${selected.length} 条${text.name}吗？`)}
            >
              批量删除{selected.length > 0 ? `（${selected.length}）` : ""}
            </Button>
            <Tooltip content={limitTip} disabled={!full}>
              <Button type="secondary" disabled={full} onClick={() => setImportOpen(true)}>
                文件导入
              </Button>
            </Tooltip>
            <Tooltip content={limitTip} disabled={!full}>
              <Button type="primary" disabled={full} onClick={() => openDrawer(null)}>
                创建{text.name}
              </Button>
            </Tooltip>
          </>
        }
      />
      <EntryDrawer bank={bank} kind={kind} visible={drawerOpen} record={editing} onClose={() => setDrawerOpen(false)} />
      <ImportDrawer bank={bank} kind={kind} visible={importOpen} onClose={() => setImportOpen(false)} />
    </>
  );
}
