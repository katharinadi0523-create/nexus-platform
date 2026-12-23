"use client";

import { Table } from "@arco-design/web-react";
import type { AuditChange } from "@/lib/mock/agentos/releases";

/** 改动前后对照。 */
export function ChangeTable({
  changes,
  beforeTitle = "改动前",
  afterTitle = "改动后",
}: {
  changes: AuditChange[];
  beforeTitle?: string;
  afterTitle?: string;
}) {
  const cell = (value: string) => <span className="break-words whitespace-pre-line">{value}</span>;
  return (
    <Table<AuditChange>
      className="service-detail-table"
      border={false}
      pagination={false}
      rowKey="label"
      data={changes}
      columns={[
        { title: "改动项", dataIndex: "label", width: 104 },
        { title: beforeTitle, dataIndex: "before", render: cell },
        { title: afterTitle, dataIndex: "after", render: cell },
      ]}
    />
  );
}
