"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Button,
  Link as ArcoLink,
  Select,
  type TableColumnProps,
} from "@arco-design/web-react";
import { AgentSelect } from "@/components/agentos/shared/agent-fields";
import { DataTable } from "@/components/agentos/shared/data-table";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { TableColumnFilterTitle } from "@/components/aiux/components/TableColumnFilterTitle";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import {
  SECURITY_APPROVAL_ITEMS,
  SECURITY_APPROVAL_RESULT_LABEL,
  SECURITY_APPROVAL_RESULT_OPTIONS,
  SECURITY_LOG_RECORDS,
  type SecurityApprovalItem,
  type SecurityApprovalResult,
  type SecurityLogRecord,
} from "@/lib/mock/agentos/security";

const TODAY_PREFIX = "2026-12-23";

const RESULT_DOT_COLOR: Record<SecurityApprovalResult, string> = {
  approved: STATUS_DOT_COLOR.success,
  rejected: STATUS_DOT_COLOR.failed,
  auto_rejected: STATUS_DOT_COLOR.warning,
};

const ITEM_FILTER_OPTIONS = SECURITY_APPROVAL_ITEMS.map((item) => ({
  label: item,
  value: item,
}));

const RESULT_FILTER_OPTIONS = SECURITY_APPROVAL_RESULT_OPTIONS.map((item) => ({
  label: item.label,
  value: item.value,
}));

export function LogsTab() {
  const router = useRouter();
  const [agentId, setAgentId] = useState<string | undefined>(undefined);
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const [itemFilter, setItemFilter] = useState<SecurityApprovalItem | null>(null);
  const [resultFilter, setResultFilter] = useState<SecurityApprovalResult | null>(null);
  const [onlyTodayBlocked, setOnlyTodayBlocked] = useState(false);

  const todayBlockedStats = useMemo(() => {
    const blocked = SECURITY_LOG_RECORDS.filter(
      (row) => row.time.startsWith(TODAY_PREFIX) && row.result !== "approved"
    );
    const agents = Array.from(new Set(blocked.map((row) => row.agentName)));
    return { count: blocked.length, agents };
  }, []);

  const sessionOptions = useMemo(() => {
    const scoped = agentId
      ? SECURITY_LOG_RECORDS.filter((row) => row.agentId === agentId)
      : SECURITY_LOG_RECORDS;
    const map = new Map<string, string>();
    for (const row of scoped) {
      if (!map.has(row.sessionId)) {
        map.set(row.sessionId, `${row.sessionId} · ${row.topic}`);
      }
    }
    return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
  }, [agentId]);

  const filteredRows = useMemo(() => {
    return SECURITY_LOG_RECORDS.filter((row) => {
      if (onlyTodayBlocked && (!row.time.startsWith(TODAY_PREFIX) || row.result === "approved")) {
        return false;
      }
      if (agentId && row.agentId !== agentId) return false;
      if (sessionId && row.sessionId !== sessionId) return false;
      if (itemFilter && row.approvalItem !== itemFilter) return false;
      if (resultFilter && row.result !== resultFilter) return false;
      return true;
    });
  }, [agentId, sessionId, itemFilter, resultFilter, onlyTodayBlocked]);

  const hasActiveFilter = Boolean(
    agentId || sessionId || itemFilter || resultFilter || onlyTodayBlocked
  );

  const resetFilters = () => {
    setAgentId(undefined);
    setSessionId(undefined);
    setItemFilter(null);
    setResultFilter(null);
    setOnlyTodayBlocked(false);
  };

  const columns: TableColumnProps<SecurityLogRecord>[] = [
    {
      title: "用户",
      dataIndex: "user",
      width: 76,
    },
    {
      title: "来源",
      dataIndex: "source",
      width: 96,
    },
    {
      title: "对话主题",
      dataIndex: "topic",
      width: 160,
      render: (topic: string, row: SecurityLogRecord) => (
        <TableEllipsisCell tooltip={`${topic}（${row.agentName} · ${row.sessionId}）`}>
          {topic}
        </TableEllipsisCell>
      ),
    },
    {
      title: "用户输入",
      dataIndex: "userInput",
      width: 176,
      render: (userInput: string) => (
        <TableEllipsisCell tooltip={userInput}>{userInput}</TableEllipsisCell>
      ),
    },
    {
      title: (
        <TableColumnFilterTitle
          title="审批项"
          options={ITEM_FILTER_OPTIONS}
          value={itemFilter}
          onChange={(next) => setItemFilter(next as SecurityApprovalItem | null)}
        />
      ),
      dataIndex: "approvalItem",
      width: 112,
    },
    {
      title: "审批内容",
      dataIndex: "approvalContent",
      width: 200,
      render: (content: string) => (
        <TableEllipsisCell tooltip={content}>
          <code className="font-mono text-[13px] text-[color:var(--color-text-1)]">{content}</code>
        </TableEllipsisCell>
      ),
    },
    {
      title: "审批策略",
      dataIndex: "policyName",
      width: 180,
      render: (policyName: string) => (
        <TableEllipsisCell tooltip={policyName}>{policyName}</TableEllipsisCell>
      ),
    },
    {
      title: (
        <TableColumnFilterTitle
          title="审批结果"
          options={RESULT_FILTER_OPTIONS}
          value={resultFilter}
          onChange={(next) => setResultFilter(next as SecurityApprovalResult | null)}
        />
      ),
      dataIndex: "result",
      width: 112,
      render: (result: SecurityApprovalResult) => (
        <ListTableStatusDot
          color={RESULT_DOT_COLOR[result]}
          label={SECURITY_APPROVAL_RESULT_LABEL[result]}
        />
      ),
    },
    {
      title: "时间",
      dataIndex: "time",
      width: 156,
      render: (time: string) => <span className="tabular-nums">{time}</span>,
    },
    {
      title: "操作",
      dataIndex: "id",
      width: 104,
      fixed: "right",
      render: (_: string, row: SecurityLogRecord) => (
        <span className="service-manage-actions inline-flex items-center gap-3">
          <ArcoLink onClick={() => router.push(`/trace?agent=${encodeURIComponent(row.agentName)}`)}>查看链路</ArcoLink>
        </span>
      ),
    },
  ];

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-[color:var(--yb-border-2)] bg-[color:var(--color-fill-1)] px-4 py-2.5 text-[13px] leading-[20px] text-[color:var(--color-text-2)]">
        <span>
          今日拦截 {todayBlockedStats.count} 次工具调用，涉及 {todayBlockedStats.agents.length} 个
         智能体（{todayBlockedStats.agents.join("、")}）。
        </span>
        <Button
          size="small"
          type={onlyTodayBlocked ? "primary" : "secondary"}
          onClick={() => setOnlyTodayBlocked((prev) => !prev)}
        >
          {onlyTodayBlocked ? "显示全部日志" : "只看今日拦截"}
        </Button>
      </div>

      <DataTable<SecurityLogRecord>
        rows={filteredRows}
        columns={columns}
        rowKey={(row) => row.id}
        searchPlaceholder="搜索用户、主题、输入或审批内容"
        searchText={(row) =>
          `${row.user} ${row.topic} ${row.userInput} ${row.approvalContent} ${row.policyName} ${row.agentName} ${row.sessionId}`
        }
        scrollX={1364}
        filters={
          <>
            <AgentSelect
              value={agentId}
              allowClear
              placeholder="全部智能体"
              style={{ width: 176 }}
              onChange={(next) => {
                setAgentId(next);
                setSessionId(undefined);
              }}
            />
            <Select
              value={sessionId}
              allowClear
              showSearch
              placeholder="全部会话"
              style={{ width: 176 }}
              onChange={(next) => setSessionId(next as string | undefined)}
            >
              {sessionOptions.map((opt) => (
                <Select.Option key={opt.value} value={opt.value}>
                  {opt.label}
                </Select.Option>
              ))}
            </Select>
            <Select
              value={itemFilter ?? undefined}
              allowClear
              placeholder="全部审批项"
              style={{ width: 124 }}
              onChange={(next) =>
                setItemFilter((next as SecurityApprovalItem | undefined) ?? null)
              }
            >
              {SECURITY_APPROVAL_ITEMS.map((item) => (
                <Select.Option key={item} value={item}>
                  {item}
                </Select.Option>
              ))}
            </Select>
            <Select
              value={resultFilter ?? undefined}
              allowClear
              placeholder="全部结果"
              style={{ width: 124 }}
              onChange={(next) =>
                setResultFilter((next as SecurityApprovalResult | undefined) ?? null)
              }
            >
              {SECURITY_APPROVAL_RESULT_OPTIONS.map((opt) => (
                <Select.Option key={opt.value} value={opt.value}>
                  {opt.label}
                </Select.Option>
              ))}
            </Select>
            {hasActiveFilter ? (
              <Button type="secondary" onClick={resetFilters}>
                重置
              </Button>
            ) : null}
          </>
        }
      />
    </div>
  );
}
