"use client";

import { useState, type ReactNode } from "react";
import { Link as ArcoLink, type TableColumnProps } from "@arco-design/web-react";
import { DataTable } from "@/components/agentos/shared/data-table";
import { SearchWithRefresh } from "@/components/aiux/components/SearchBox";
import { TableColumnFilterTitle } from "@/components/aiux/components/TableColumnFilterTitle";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import {
  AUDIT_CATEGORY_LABEL,
  AUDIT_RESULT_LABEL,
  type AuditCategory,
  type AuditRecord,
  type AuditResult,
} from "@/lib/mock/agentos/releases";
import { AuditDrawer } from "./audit-drawer";
import { AuditResultDot } from "./audit-result-dot";

const toOptions = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }));

/** 审计记录表。审计管理看全部，发布中心只看和发布有关的。 */
export function AuditTable({
  records,
  filters,
  actions,
  hideCategory,
  hideSearch,
}: {
  records: AuditRecord[];
  filters?: ReactNode;
  /** 右上角的操作，参数是当前筛选出的记录 */
  actions?: (rows: AuditRecord[]) => ReactNode;
  hideCategory?: boolean;
  hideSearch?: boolean;
}) {
  const [category, setCategory] = useState<AuditCategory | null>(null);
  const [result, setResult] = useState<AuditResult | null>(null);
  const [viewing, setViewing] = useState<AuditRecord>();
  const [keyword, setKeyword] = useState("");
  // 搜索放在这里做，导出的才是表里看到的这些。
  const query = keyword.trim().toLowerCase();
  const rows = records.filter(
    (item) =>
      (!category || item.category === category) &&
      (!result || item.result === result) &&
      (!query || `${item.action} ${item.object} ${item.detail} ${item.user} ${item.id}`.toLowerCase().includes(query))
  );

  const categoryColumn: TableColumnProps<AuditRecord> = {
    title: (
      <TableColumnFilterTitle
        title="操作类型"
        options={toOptions(AUDIT_CATEGORY_LABEL)}
        value={category}
        onChange={(value) => setCategory(value as AuditCategory | null)}
      />
    ),
    width: 128,
    render: (_, item) => AUDIT_CATEGORY_LABEL[item.category],
  };

  return (
    <>
      <DataTable<AuditRecord>
        rows={rows}
        rowKey={(item) => item.id}
        filters={
          hideSearch ? undefined : (
            <>
              <SearchWithRefresh placeholder="搜索操作、对象或说明" value={keyword} onChange={setKeyword} searchWrapStyle={{ width: 240 }} />
              {filters}
            </>
          )
        }
        actions={actions?.(rows)}
        scrollX={hideCategory ? 960 : 1088}
        columns={[
          { title: "时间", width: 152, dataIndex: "time" },
          { title: "操作人", width: 88, dataIndex: "user" },
          ...(hideCategory ? [] : [categoryColumn]),
          { title: "操作", width: 120, dataIndex: "action" },
          { title: "对象", width: 216, render: (_, item) => <TableEllipsisCell tooltip={item.object}>{item.object}</TableEllipsisCell> },
          { title: "说明", width: 240, render: (_, item) => <TableEllipsisCell tooltip={item.detail}>{item.detail}</TableEllipsisCell> },
          {
            title: (
              <TableColumnFilterTitle
                title="结果"
                options={toOptions(AUDIT_RESULT_LABEL)}
                value={result}
                onChange={(value) => setResult(value as AuditResult | null)}
              />
            ),
            width: 96,
            render: (_, item) => <AuditResultDot result={item.result} />,
          },
          {
            title: "操作",
            key: "actions",
            width: 72,
            fixed: "right",
            render: (_, item) => (
              <span className="service-manage-actions inline-flex items-center gap-3">
                <ArcoLink onClick={() => setViewing(item)}>详情</ArcoLink>
              </span>
            ),
          },
        ]}
      />
      <AuditDrawer record={viewing} onSelect={setViewing} onClose={() => setViewing(undefined)} />
    </>
  );
}
