"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Link as ArcoLink, Select } from "@arco-design/web-react";
import { DataTable } from "@/components/agentos/shared/data-table";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { formatCompact } from "@/lib/agentos/format";
import { useRunLog } from "@/lib/agentos/run-log";
import { getAgentRuns, RUN_STATUS_LABEL, toAgentRun, type RunStatus } from "@/lib/mock/agentos/agent-details";
import type { AgentRecord } from "@/lib/mock/agentos/agents";
import { traceIdFromRunId } from "@/lib/mock/agentos/traces";

const RUN_COLOR: Record<RunStatus, string> = {
  success: STATUS_DOT_COLOR.success,
  failed: STATUS_DOT_COLOR.failed,
  running: STATUS_DOT_COLOR.processing,
  rejected: STATUS_DOT_COLOR.stopped,
};

export function AgentRunsTab({ agent }: { agent: AgentRecord }) {
  const [status, setStatus] = useState<RunStatus>();
  const router = useRouter();
  const log = useRunLog();
  const loggedIds = useMemo(() => new Set(log.filter((run) => run.agentId === agent.id).map((run) => run.id)), [agent.id, log]);
  const rows = useMemo(
    () => [...log.filter((run) => run.agentId === agent.id).map(toAgentRun), ...getAgentRuns(agent)].filter((run) => !status || run.status === status),
    [agent, log, status],
  );

  return (
    <DataTable
      rows={rows}
      rowKey={(run) => run.id}
      searchPlaceholder="搜索任务或使用人"
      searchText={(run) => `${run.topic} ${run.user}`}
      scrollX={960}
      filters={
        <Select
          placeholder="全部结果"
          allowClear
          value={status}
          onChange={setStatus}
          options={Object.entries(RUN_STATUS_LABEL).map(([value, label]) => ({ value, label }))}
          style={{ width: 120 }}
        />
      }
      columns={[
        { title: "任务", width: 240, render: (_, run) => <TableEllipsisCell tooltip={run.topic}>{run.topic}</TableEllipsisCell> },
        { title: "来源", width: 90, dataIndex: "source" },
        { title: "使用人", width: 90, dataIndex: "user" },
        { title: "结果", width: 100, render: (_, run) => <ListTableStatusDot color={RUN_COLOR[run.status]} label={RUN_STATUS_LABEL[run.status]} /> },
        { title: "耗时", width: 110, dataIndex: "duration" },
        { title: "Token", width: 100, render: (_, run) => (run.tokens === undefined ? "—" : formatCompact(run.tokens)) },
        { title: "开始时间", width: 160, dataIndex: "startedAt" },
        {
          title: "操作",
          width: 100,
          fixed: "right",
          render: (_, run) => (
            <ArcoLink
              onClick={() => {
                const from = encodeURIComponent(`/agents/${agent.id}?tab=runs`);
                router.push(
                  loggedIds.has(run.id)
                    ? `/trace/${traceIdFromRunId(run.id)}?from=${from}`
                    : `/trace?agent=${encodeURIComponent(agent.name)}`
                );
              }}
            >
              查看链路
            </ArcoLink>
          ),
        },
      ]}
    />
  );
}
