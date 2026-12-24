"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Pagination, Table, type TableColumnProps, type TableProps } from "@arco-design/web-react";
import { SearchWithRefresh } from "@/components/aiux/components/SearchBox";
import { LIST_DEFAULT_PAGE_SIZE } from "@/components/aiux/patterns/listPageLayout";
import { LIST_TABLE_NO_DATA_ELEMENT } from "@/components/aiux/patterns/listTableNoDataElement";

/** 标准列表：搜索、筛选、操作按钮、表格、分页。列里的筛选由调用方先过滤 rows。 */
export function DataTable<Row>({
  rows,
  columns,
  rowKey,
  searchPlaceholder,
  searchText,
  filters,
  actions,
  scrollX = 860,
  rowSelection,
  showJumper,
  initialKeyword,
  onKeywordChange,
}: {
  rows: Row[];
  columns: TableColumnProps<Row>[];
  rowKey: (row: Row) => string;
  /** 不传就不显示搜索框 */
  searchPlaceholder?: string;
  /** 参与搜索的文字 */
  searchText?: (row: Row) => string;
  filters?: ReactNode;
  actions?: ReactNode;
  scrollX?: number;
  /** 需要批量操作时传入 */
  rowSelection?: TableProps<Row>["rowSelection"];
  /** 分页显示“前往 X 页” */
  showJumper?: boolean;
  /** 进入页面时带上的搜索词，不传则仍从空开始 */
  initialKeyword?: string;
  onKeywordChange?: (value: string) => void;
}) {
  const [keyword, setKeyword] = useState(initialKeyword ?? "");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(LIST_DEFAULT_PAGE_SIZE);

  const filtered = useMemo(() => {
    const query = keyword.trim().toLowerCase();
    if (!query || !searchText) return rows;
    return rows.filter((row) => searchText(row).toLowerCase().includes(query));
  }, [rows, keyword, searchText]);

  const lastPage = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, lastPage);
  const paged = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="flex min-w-0 flex-col">
      {searchPlaceholder || filters || actions ? (
        <div className="mb-4 flex min-w-0 shrink-0 flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {searchPlaceholder ? (
              <SearchWithRefresh
                placeholder={searchPlaceholder}
                value={keyword}
                onChange={(value: string) => {
                  setKeyword(value);
                  setPage(1);
                  onKeywordChange?.(value);
                }}
                searchWrapStyle={{ width: 280 }}
              />
            ) : null}
            {filters}
          </div>
          {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}
      <div className="min-w-0 shrink-0 overflow-x-auto">
        <Table<Row>
          className="service-manage-table service-manage-list-table--row48-flex"
          border={false}
          pagination={false}
          columns={columns}
          data={paged}
          rowKey={rowKey}
          noDataElement={LIST_TABLE_NO_DATA_ELEMENT}
          scroll={{ x: scrollX }}
          rowSelection={rowSelection}
        />
      </div>
      <div className="mt-4 flex shrink-0 items-center justify-between">
        <span className="text-[12px] leading-[18px] text-[color:var(--yb-text-2)]">共 {filtered.length} 条</span>
        <Pagination
          current={currentPage}
          pageSize={pageSize}
          total={filtered.length}
          showTotal={false}
          showJumper={showJumper}
          sizeCanChange
          pageSizeChangeResetCurrent
          onChange={(next: number, size: number) => {
            setPage(next);
            setPageSize(size);
          }}
        />
      </div>
    </div>
  );
}
