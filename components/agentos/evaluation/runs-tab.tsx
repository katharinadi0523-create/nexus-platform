"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Link as ArcoLink, Modal, type TableColumnProps } from "@arco-design/web-react";
import { DataTable } from "@/components/agentos/shared/data-table";
import { ListTableStatusDot } from "@/components/aiux/components/ListTableStatusDot";
import {
  TableColumnFilterTitle,
  TableColumnSortTitle,
  type TableColumnFilterSortOrder,
} from "@/components/aiux/components/TableColumnFilterTitle";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { LIST_TABLE_NAME_LINK_CLASSNAME } from "@/components/aiux/patterns/listTableNameLink";
import { formatPercent } from "@/lib/agentos/format";
import { findAgent } from "@/lib/mock/agentos/agents";
import {
  RUN_STATUS_CONFIG,
  type EvalRun,
  type RunStatus,
} from "@/lib/mock/agentos/evaluation";
import { CreateRunDrawer } from "./create-run-drawer";
import { computeRunMetrics, evaluationActions, useEvaluationState } from "./store";

const STATUS_FILTER_OPTIONS = Object.values(RUN_STATUS_CONFIG).map((item) => ({
  label: item.label,
  value: item.value,
}));

export function RunsTab() {
  const router = useRouter();
  const { runs, datasets, graders } = useEvaluationState();
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [timeSort, setTimeSort] = useState<TableColumnFilterSortOrder>(null);
  const [createVisible, setCreateVisible] = useState(false);

  const datasetsById = useMemo(
    () => Object.fromEntries(datasets.map((ds) => [ds.id, ds])),
    [datasets]
  );

  const metricsByRunId = useMemo(
    () => Object.fromEntries(runs.map((run) => [run.id, computeRunMetrics(run, graders)])),
    [runs, graders]
  );

  const visibleRows = useMemo(() => {
    let list = runs.filter((run) => (statusFilter ? run.status === statusFilter : true));
    if (timeSort) {
      const dir = timeSort === "ascend" ? 1 : -1;
      list = [...list].sort((a, b) => a.completedAt.localeCompare(b.completedAt) * dir);
    }
    return list;
  }, [runs, statusFilter, timeSort]);

  const cycleTimeSort = () => {
    setTimeSort((prev) => (prev === null ? "ascend" : prev === "ascend" ? "descend" : null));
  };

  const confirmDelete = (run: EvalRun) => {
    Modal.confirm({
      title: `确定要删除「${run.name}」吗？`,
      content: "删除后本次评测记录及人工复核结论将无法恢复。",
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        evaluationActions.deleteRun(run.id);
        globalMessage.ok("删除");
      },
    });
  };

  const handleRerun = (run: EvalRun) => {
    evaluationActions.rerunEval(run.id);
    globalMessage.ok("提交");
  };

  const columns: TableColumnProps<EvalRun>[] = [
    {
      title: "名称",
      dataIndex: "name",
      width: 204,
      render: (_: unknown, row: EvalRun) => (
        <Link href={`/agent-evaluation/runs/${row.id}`} className={LIST_TABLE_NAME_LINK_CLASSNAME}>
          {row.name}
        </Link>
      ),
    },
    {
      title: "Agent 和版本",
      dataIndex: "agentId",
      width: 224,
      render: (_: unknown, row: EvalRun) => {
        const agentName = findAgent(row.agentId)?.name ?? row.agentId;
        const versionText = row.compareVersion
          ? `${agentName} ${row.version}（对比 ${row.compareVersion}）`
          : `${agentName} ${row.version}`;
        return <TableEllipsisCell tooltip={versionText}>{versionText}</TableEllipsisCell>;
      },
    },
    {
      title: "评测集",
      dataIndex: "datasetId",
      width: 140,
      render: (_: unknown, row: EvalRun) => {
        const ds = datasetsById[row.datasetId];
        if (!ds) return "—";
        return (
          <Link href={`/agent-evaluation/datasets/${ds.id}`} className={LIST_TABLE_NAME_LINK_CLASSNAME}>
            {ds.name}
          </Link>
        );
      },
    },
    {
      title: "每条运行次数",
      dataIndex: "runsPerCase",
      width: 116,
      render: (count: number) => `${count} 次`,
    },
    {
      title: "通过率",
      dataIndex: "id",
      width: 88,
      render: (_: unknown, row: EvalRun) => {
        const m = metricsByRunId[row.id];
        return m?.hasResults ? (
          <span className="tabular-nums">{formatPercent(m.passRate)}</span>
        ) : (
          "—"
        );
      },
    },
    {
      title: "每次都通过的比例",
      dataIndex: "version",
      width: 156,
      render: (_: unknown, row: EvalRun) => {
        const m = metricsByRunId[row.id];
        return m?.hasResults ? (
          <span className="tabular-nums">{formatPercent(m.allPassRate)}</span>
        ) : (
          "—"
        );
      },
    },
    {
      title: (
        <TableColumnFilterTitle
          title="状态"
          options={STATUS_FILTER_OPTIONS}
          value={statusFilter}
          onChange={setStatusFilter}
        />
      ),
      dataIndex: "status",
      width: 110,
      render: (status: RunStatus) => {
        const meta = RUN_STATUS_CONFIG[status];
        return <ListTableStatusDot color={meta.dotColor} label={meta.label} />;
      },
    },
    {
      title: "创建人",
      dataIndex: "creator",
      width: 88,
    },
    {
      title: (
        <TableColumnSortTitle
          title="完成时间"
          sort={{ order: timeSort, onClick: cycleTimeSort }}
        />
      ),
      dataIndex: "completedAt",
      width: 156,
      render: (value: string) => <span className="tabular-nums">{value}</span>,
    },
    {
      title: "操作",
      dataIndex: "actions",
      width: 168,
      fixed: "right",
      render: (_: unknown, row: EvalRun) => (
        <span className="service-manage-actions inline-flex items-center gap-3">
          <ArcoLink onClick={() => router.push(`/agent-evaluation/runs/${row.id}`)}>
            查看
          </ArcoLink>
          <ArcoLink onClick={() => handleRerun(row)}>再次运行</ArcoLink>
          <ArcoLink status="error" onClick={() => confirmDelete(row)}>
            删除
          </ArcoLink>
        </span>
      ),
    },
  ];

  return (
    <>
      <DataTable<EvalRun>
        rows={visibleRows}
        columns={columns}
        rowKey={(row) => row.id}
        searchPlaceholder="搜索任务名称、Agent 或创建人"
        searchText={(row) => {
          const agentName = findAgent(row.agentId)?.name ?? "";
          const datasetName = datasetsById[row.datasetId]?.name ?? "";
          return `${row.name} ${agentName} ${row.version} ${datasetName} ${row.creator}`;
        }}
        actions={
          <Button type="primary" style={{ height: 32 }} onClick={() => setCreateVisible(true)}>
            新建评测任务
          </Button>
        }
        scrollX={1280}
      />
      <CreateRunDrawer visible={createVisible} onClose={() => setCreateVisible(false)} />
    </>
  );
}
