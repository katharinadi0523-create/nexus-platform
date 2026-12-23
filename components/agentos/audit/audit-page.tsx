"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button, DatePicker, Select } from "@arco-design/web-react";
import { IconDownload } from "@arco-design/web-react/icon";
import { AgentSelect } from "@/components/agentos/shared/agent-fields";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { useAgents } from "@/lib/agentos/agent-store";
import { logAudit, useReleaseState } from "@/lib/agentos/release-store";
import { AUDIT_CATEGORY_LABEL, AUDIT_RESULT_LABEL, type AuditRecord } from "@/lib/mock/agentos/releases";
import { AuditTable } from "./audit-table";

const CSV_COLUMNS: [string, (record: AuditRecord) => string][] = [
  ["记录编号", (item) => item.id],
  ["时间", (item) => item.time],
  ["操作人", (item) => item.user],
  ["IP 地址", (item) => item.ip],
  ["来源", (item) => item.source],
  ["操作类型", (item) => AUDIT_CATEGORY_LABEL[item.category]],
  ["操作", (item) => item.action],
  ["对象", (item) => item.object],
  ["结果", (item) => AUDIT_RESULT_LABEL[item.result]],
  ["说明", (item) => item.detail],
  ["改动内容", (item) => (item.changes ?? []).map((change) => `${change.label}：${change.before} → ${change.after}`).join("；")],
  ["审批单", (item) => item.approvalId ?? ""],
];

/** 以 = + - @ 开头的内容会被表格软件当成公式，前面加单引号。 */
function csvCell(value: string) {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

function downloadCsv(records: AuditRecord[]) {
  const lines = [CSV_COLUMNS.map(([title]) => title), ...records.map((item) => CSV_COLUMNS.map(([, read]) => read(item)))];
  // 开头的 BOM 让 Excel 正确识别中文
  const blob = new Blob(["\uFEFF", lines.map((line) => line.map(csvCell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "审计记录.csv";
  document.body.append(link);
  link.click();
  link.remove();
  // 等浏览器开始下载后再释放
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** 审计管理：谁在什么时间对什么做了什么，只能查看和导出。 */
export function AuditPage() {
  const params = useSearchParams();
  const { audits } = useReleaseState();
  const agents = useAgents();
  const [agentId, setAgentId] = useState<string | undefined>(params.get("agent") ?? undefined);
  const [user, setUser] = useState<string>();
  const [range, setRange] = useState<string[]>();

  const users = useMemo(() => Array.from(new Set(audits.map((item) => item.user))), [audits]);
  const records = useMemo(
    () =>
      audits.filter((item) => {
        const day = item.time.slice(0, 10);
        return (
          (!agentId || item.agentId === agentId) &&
          (!user || item.user === user) &&
          (!range || (day >= range[0] && day <= range[1]))
        );
      }),
    [audits, agentId, user, range]
  );

  const exportRecords = (rows: AuditRecord[]) => {
    downloadCsv(rows);
    logAudit({ category: "system", action: "导出审计记录", object: "审计记录", detail: `导出 ${rows.length} 条。` });
    globalMessage.ok("导出");
  };

  return (
    <div className="flex min-h-full min-w-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader title="审计管理" />
      <div className="p-6">
        <AuditTable
          records={records}
          filters={
            <>
              <Select placeholder="全部操作人" allowClear showSearch value={user} onChange={setUser} options={users} style={{ width: 136 }} />
              <AgentSelect agents={agents} value={agentId} onChange={setAgentId} allowClear placeholder="全部智能体" style={{ width: 184 }} />
              <DatePicker.RangePicker
                value={range}
                onChange={(value) => setRange(value?.length === 2 ? value : undefined)}
                style={{ width: 256 }}
              />
            </>
          }
          actions={(rows) => (
            <Button type="secondary" icon={<IconDownload />} disabled={rows.length === 0} onClick={() => exportRecords(rows)}>
              导出 {rows.length} 条
            </Button>
          )}
        />
      </div>
    </div>
  );
}
