"use client";

import { Collapse, Table } from "@arco-design/web-react";
import type { KnowledgePlazaItem } from "@/lib/mock/agentos/knowledge-plaza";

/** 详情里的内容预览，三类资源各看各的。 */
export function ResourceContent({ item }: { item: KnowledgePlazaItem }) {
  if (item.type === "knowledge") {
    return (
      <>
        <Table
          className="service-detail-table"
          border={false}
          pagination={false}
          rowKey="name"
          data={item.documents}
          columns={[
            { title: "文档", dataIndex: "name" },
            { title: "大小", dataIndex: "size", width: 120 },
            { title: "更新时间", dataIndex: "updatedAt", width: 176 },
          ]}
        />
        {item.documentCount > item.documents.length ? (
          <p className="mt-3 text-[14px] leading-[22px] text-[color:var(--color-text-3)]">
            共 {item.documentCount} 个文档，这里显示最近更新的 {item.documents.length} 个。
          </p>
        ) : null}
      </>
    );
  }

  if (item.type === "database") {
    return (
      <Collapse defaultActiveKey={item.tables[0]?.name}>
        {item.tables.map((table) => (
          <Collapse.Item key={table.name} name={table.name} header={`${table.name} · ${table.description}`}>
            <Table
              className="service-detail-table"
              border={false}
              pagination={false}
              rowKey="name"
              data={table.fields}
              columns={[
                { title: "字段", dataIndex: "name", width: 220 },
                { title: "类型", dataIndex: "type", width: 140 },
                { title: "说明", dataIndex: "description" },
              ]}
            />
          </Collapse.Item>
        ))}
      </Collapse>
    );
  }

  return (
    <Collapse defaultActiveKey={item.memories[0]?.path}>
      {item.memories.map((memory) => (
        <Collapse.Item key={memory.path} name={memory.path} header={memory.path}>
          <div className="text-[14px] leading-6 whitespace-pre-wrap text-[color:var(--color-text-1)]">{memory.content}</div>
        </Collapse.Item>
      ))}
    </Collapse>
  );
}
