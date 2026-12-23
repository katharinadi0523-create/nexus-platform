"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Link as ArcoLink, Modal, Tag, Tooltip, type TableColumnProps } from "@arco-design/web-react";
import { DataTable } from "@/components/agentos/shared/data-table";
import { FieldList, type Field } from "@/components/agentos/shared/field-list";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { TableColumnFilterTitle } from "@/components/aiux/components/TableColumnFilterTitle";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { LIST_TABLE_NAME_LINK_CLASSNAME } from "@/components/aiux/patterns/listTableNameLink";
import {
  DATASET_SOURCE_CONFIG,
  type DatasetSource,
  type EvalCase,
} from "@/lib/mock/agentos/evaluation";
import { CaseFormDrawer } from "./case-form-drawer";
import { evaluationActions, useEvaluationState } from "./store";
import { TraceImportModal } from "./trace-import-modal";

const SOURCE_OPTIONS = DATASET_SOURCE_CONFIG.map((item) => ({
  label: item.label,
  value: item.value,
}));

const SOURCE_LABEL: Record<DatasetSource, string> = {
  manual: "手动添加",
  trace: "从 Trace 加入",
};

export function DatasetDetailPage({ datasetId }: { datasetId: string }) {
  const router = useRouter();
  const { datasets, runs } = useEvaluationState();
  const [sourceFilter, setSourceFilter] = useState<string | null>(null);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [editingCase, setEditingCase] = useState<EvalCase | null>(null);
  const [traceVisible, setTraceVisible] = useState(false);

  const dataset = datasets.find((item) => item.id === datasetId);
  const linkedRuns = useMemo(
    () => runs.filter((run) => run.datasetId === datasetId),
    [runs, datasetId]
  );

  const visibleCases = useMemo(() => {
    if (!dataset) return [];
    return dataset.cases.filter((item) => (sourceFilter ? item.source === sourceFilter : true));
  }, [dataset, sourceFilter]);

  if (!dataset) {
    return (
      <div className="flex min-h-full min-w-0 flex-col bg-[color:var(--color-bg-2)]">
        <PageHeader title="评测集详情" backHref="/agent-evaluation?tab=datasets" />
        <div className="flex flex-1 flex-col p-6">
          <PageLevelEmpty
            title="未找到该评测集"
            description="该评测集可能已被删除，请返回列表查看其他评测集"
            actions={
              <Button type="primary" onClick={() => router.push("/agent-evaluation?tab=datasets")}>
                返回评测集
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  const infoFields: Field[] = [
    { label: "用例数", value: `${dataset.cases.length} 条` },
    { label: "来源", value: SOURCE_LABEL[dataset.source] },
    { label: "最近更新", value: dataset.updatedAt },
    {
      label: "被任务使用",
      value:
        linkedRuns.length > 0 ? (
          <span className="inline-flex flex-wrap gap-2">
            {linkedRuns.map((run) => (
              <Link
                key={run.id}
                href={`/agent-evaluation/runs/${run.id}`}
                className={LIST_TABLE_NAME_LINK_CLASSNAME}
              >
                {run.name}
              </Link>
            ))}
          </span>
        ) : (
          "暂无任务使用"
        ),
    },
    { label: "说明", value: dataset.description || "—", wide: true },
  ];

  const openAddCase = () => {
    setEditingCase(null);
    setDrawerVisible(true);
  };

  const openEditCase = (item: EvalCase) => {
    setEditingCase(item);
    setDrawerVisible(true);
  };

  const confirmDeleteCase = (item: EvalCase) => {
    Modal.confirm({
      title: `确定要删除用例「${item.title}」吗？`,
      content: "删除后后续评测任务将不再包含该用例，历史评测结果不受影响。",
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        evaluationActions.deleteDatasetCase(dataset.id, item.id);
        globalMessage.ok("删除");
      },
    });
  };

  const columns: TableColumnProps<EvalCase>[] = [
    {
      title: "任务输入",
      dataIndex: "title",
      width: 280,
      render: (_: unknown, row: EvalCase) => (
        <TableEllipsisCell tooltip={`${row.title}：${row.input}`}>
          <span className="font-semibold text-[color:var(--color-text-1)]">{row.title}</span>
          <span className="ml-2 text-[color:var(--color-text-3)]">{row.input}</span>
        </TableEllipsisCell>
      ),
    },
    {
      title: "初始文件",
      dataIndex: "initialFiles",
      width: 170,
      render: (files: string[]) => {
        if (files.length === 0) {
          return <span className="text-[color:var(--color-text-3)]">无</span>;
        }
        const joined = files.join("、");
        return <TableEllipsisCell tooltip={joined}>{joined}</TableEllipsisCell>;
      },
    },
    {
      title: "验收条件",
      dataIndex: "acceptanceCriteria",
      width: 240,
      render: (criteria: string[]) => {
        if (criteria.length === 0) return "—";
        const tip = criteria.map((item, idx) => `${idx + 1}. ${item}`).join("\n");
        return (
          <Tooltip
            content={
              <div className="whitespace-pre-line text-[12px] leading-[18px]">{tip}</div>
            }
          >
            <span className="block truncate">
              {criteria[0]}
              {criteria.length > 1 ? `（共 ${criteria.length} 条）` : ""}
            </span>
          </Tooltip>
        );
      },
    },
    {
      title: "禁止动作",
      dataIndex: "forbiddenActions",
      width: 180,
      render: (actions: string[]) => {
        if (actions.length === 0) {
          return <span className="text-[color:var(--color-text-3)]">无</span>;
        }
        const joined = actions.join("；");
        return (
          <TableEllipsisCell tooltip={joined}>
            <span className="text-[color:rgb(var(--danger-6))]">{joined}</span>
          </TableEllipsisCell>
        );
      },
    },
    {
      title: "多轮对话",
      dataIndex: "multiTurn",
      width: 132,
      render: (_: unknown, row: EvalCase) =>
        row.multiTurn ? (
          <Tooltip content={`角色：${row.userRole ?? "—"}；目标：${row.userGoal ?? "—"}`}>
            <Tag size="small" color="arcoblue" bordered={false}>
              是 · {row.userRole}
            </Tag>
          </Tooltip>
        ) : (
          <span className="text-[color:var(--color-text-3)]">否</span>
        ),
    },
    {
      title: (
        <TableColumnFilterTitle
          title="来源"
          options={SOURCE_OPTIONS}
          value={sourceFilter}
          onChange={setSourceFilter}
        />
      ),
      dataIndex: "source",
      width: 120,
      render: (source: DatasetSource) => SOURCE_LABEL[source],
    },
    {
      title: "操作",
      dataIndex: "actions",
      width: 120,
      fixed: "right",
      render: (_: unknown, row: EvalCase) => (
        <span className="service-manage-actions inline-flex items-center gap-3">
          <ArcoLink onClick={() => openEditCase(row)}>编辑</ArcoLink>
          <ArcoLink status="error" onClick={() => confirmDeleteCase(row)}>
            删除
          </ArcoLink>
        </span>
      ),
    },
  ];

  return (
    <div className="flex min-h-full min-w-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader
        title={dataset.name}
        backHref="/agent-evaluation?tab=datasets"
      />
      <div className="flex flex-1 flex-col gap-4 p-6">
        <SectionCard title="评测集信息">
          <FieldList fields={infoFields} columns={2} labelWidth={88} />
        </SectionCard>

        <SectionCard title={`用例列表（${dataset.cases.length}）`}>
          <DataTable<EvalCase>
            rows={visibleCases}
            columns={columns}
            rowKey={(row) => row.id}
            searchPlaceholder="搜索任务输入、文件名或验收条件"
            searchText={(row) =>
              `${row.title} ${row.input} ${row.initialFiles.join(" ")} ${row.acceptanceCriteria.join(" ")}`
            }
            actions={
              <>
                <Button type="secondary" style={{ height: 32 }} onClick={() => setTraceVisible(true)}>
                  从 Trace 加入
                </Button>
                <Button type="primary" style={{ height: 32 }} onClick={openAddCase}>
                  添加用例
                </Button>
              </>
            }
            scrollX={1160}
          />
        </SectionCard>
      </div>

      <CaseFormDrawer
        datasetId={dataset.id}
        editingCase={editingCase}
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

      <TraceImportModal
        datasetId={dataset.id}
        datasetName={dataset.name}
        visible={traceVisible}
        onClose={() => setTraceVisible(false)}
      />
    </div>
  );
}
