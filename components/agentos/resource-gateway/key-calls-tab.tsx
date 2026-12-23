"use client";

import { useMemo, useState } from "react";
import { DataTable } from "@/components/agentos/shared/data-table";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { TableColumnFilterTitle } from "@/components/aiux/components/TableColumnFilterTitle";
import {
  GATEWAY_RESOURCE_KINDS,
  gatewayResourceKindLabel,
  getTodayCalls,
  type GatewayCall,
  type GatewayKey,
} from "@/lib/mock/agentos/resource-gateway";

const KIND_OPTIONS = GATEWAY_RESOURCE_KINDS.map(({ key, label }) => ({ value: key, label }));
const RESULT_OPTIONS = [
  { value: "ok", label: "成功" },
  { value: "failed", label: "失败" },
];

export function KeyCallsTab({ gatewayKey }: { gatewayKey: GatewayKey }) {
  const [kindFilter, setKindFilter] = useState<string | null>(null);
  const [resultFilter, setResultFilter] = useState<string | null>(null);

  const rows = useMemo(
    () =>
      getTodayCalls(gatewayKey.id).filter(
        (call) =>
          (!kindFilter || call.kind === kindFilter) &&
          (!resultFilter || (call.failReason ? "failed" : "ok") === resultFilter)
      ),
    [gatewayKey.id, kindFilter, resultFilter]
  );

  return (
    <SectionCard title="今日调用记录" description="只记录谁在什么时候调了什么，不记录调用内容。">
      <DataTable
        rows={rows}
        rowKey={(row) => row.id}
        searchPlaceholder="搜索来源或资源"
        searchText={(row) => `${row.source} ${row.resource}`}
        scrollX={960}
        columns={[
          { title: "时间", dataIndex: "at", width: 160 },
          { title: "来源", dataIndex: "source", width: 160 },
          {
            title: <TableColumnFilterTitle title="资源类型" options={KIND_OPTIONS} value={kindFilter} onChange={setKindFilter} />,
            width: 110,
            render: (_: unknown, row: GatewayCall) => gatewayResourceKindLabel(row.kind),
          },
          { title: "资源", dataIndex: "resource", width: 200 },
          {
            title: <TableColumnFilterTitle title="结果" options={RESULT_OPTIONS} value={resultFilter} onChange={setResultFilter} />,
            width: 220,
            render: (_: unknown, row: GatewayCall) => (
              <ListTableStatusDot
                color={row.failReason ? STATUS_DOT_COLOR.failed : STATUS_DOT_COLOR.success}
                label={row.failReason ? `失败：${row.failReason}` : "成功"}
              />
            ),
          },
          { title: "耗时", width: 100, render: (_: unknown, row: GatewayCall) => `${row.durationMs} 毫秒` },
        ]}
      />
    </SectionCard>
  );
}
