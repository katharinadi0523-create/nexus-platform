"use client";

import { useState } from "react";
import { Button, Checkbox, Input, Switch } from "@arco-design/web-react";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import {
  findDatabaseConnection,
  updateDatabaseTables,
  useDatabaseConnections,
  type DatabaseConnection,
  type DatabaseTable,
} from "@/lib/mock/agentos/databases";

function DatabaseConfigEditor({ record }: { record: DatabaseConnection }) {
  const [draft, setDraft] = useState<DatabaseTable[]>();
  const tables = draft ?? record.tables;

  const patchTable = (tableName: string, patch: Partial<DatabaseTable>) => {
    setDraft((current = record.tables) => current.map((table) => (table.name === tableName ? { ...table, ...patch } : table)));
  };

  return (
    <div className="flex min-h-full min-w-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader
        title={record.name}
        backHref="/database"
        extra={
          <Button
            type="primary"
            onClick={() => {
              updateDatabaseTables(record.id, tables);
              globalMessage.ok("保存");
            }}
          >
            保存
          </Button>
        }
      />
      <div className="flex flex-1 flex-col gap-4 p-6">
        <SectionCard title="访问方式">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-[14px] leading-[22px] text-[color:var(--color-text-1)]">只读</div>
              <div className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">Agent 只能查询，不能改写数据。</div>
            </div>
            <Switch checked disabled />
          </div>
        </SectionCard>
        <SectionCard title="给 Agent 使用的表和字段" description="勾选后，Agent 才能在查询中使用对应表和字段。">
          <div className="flex flex-col gap-6">
            {tables.map((table) => (
              <div key={table.name} className="rounded-[4px] border border-[color:var(--yb-border-2)] p-4">
                <Checkbox
                  checked={table.enabled}
                  onChange={(enabled) =>
                    patchTable(table.name, {
                      enabled,
                      fields: table.fields.map((field) => ({ ...field, enabled })),
                    })
                  }
                >
                  {table.name}
                </Checkbox>
                <div className="mt-3 flex flex-col gap-2">
                  {table.fields.map((field) => (
                    <div key={field.name} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)] items-center gap-3">
                      <Checkbox
                        checked={field.enabled}
                        disabled={!table.enabled}
                        onChange={(enabled) =>
                          patchTable(table.name, {
                            fields: table.fields.map((item) => (item.name === field.name ? { ...item, enabled } : item)),
                          })
                        }
                      >
                        {field.name}
                      </Checkbox>
                      <span className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">{field.type}</span>
                      <Input
                        value={field.label}
                        placeholder="中文说明"
                        disabled={!table.enabled}
                        onChange={(label) =>
                          patchTable(table.name, {
                            fields: table.fields.map((item) => (item.name === field.name ? { ...item, label } : item)),
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}

export function DatabaseConfigPage({ id }: { id: string }) {
  const rows = useDatabaseConnections();
  const record = rows.find((item) => item.id === id) ?? findDatabaseConnection(id);

  if (!record) {
    return (
      <div className="flex min-h-full min-w-0 flex-col bg-[color:var(--color-bg-2)]">
        <PageHeader title="数据库连接" backHref="/database" />
        <div className="p-6">
          <PageLevelEmpty layout="page" title="未找到该数据库连接" description="请返回列表重新选择。" />
        </div>
      </div>
    );
  }

  return <DatabaseConfigEditor key={record.id} record={record} />;
}
