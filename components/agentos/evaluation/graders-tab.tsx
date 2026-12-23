"use client";

import { useMemo, useState } from "react";
import { Alert, Button, Link as ArcoLink, Modal, Tag, type TableColumnProps } from "@arco-design/web-react";
import { DataTable } from "@/components/agentos/shared/data-table";
import { TableColumnFilterTitle } from "@/components/aiux/components/TableColumnFilterTitle";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import {
  GRADER_DIMENSION_CONFIG,
  GRADER_TYPE_CONFIG,
  type EvalGrader,
  type GraderDimension,
  type GraderType,
} from "@/lib/mock/agentos/evaluation";
import { GraderDetailDrawer } from "./grader-detail-drawer";
import { GraderFormDrawer } from "./grader-form-drawer";
import { evaluationActions, useEvaluationState } from "./store";

const TYPE_OPTIONS = GRADER_TYPE_CONFIG.map((item) => ({ label: item.label, value: item.value }));
const DIMENSION_OPTIONS = GRADER_DIMENSION_CONFIG.map((item) => ({
  label: item.label,
  value: item.value,
}));
const SOURCE_OPTIONS = [
  { label: "内置", value: "builtin" },
  { label: "自定义", value: "custom" },
];

const TYPE_LABEL: Record<GraderType, string> = Object.fromEntries(
  GRADER_TYPE_CONFIG.map((item) => [item.value, item.label])
) as Record<GraderType, string>;

const DIMENSION_LABEL: Record<GraderDimension, string> = Object.fromEntries(
  GRADER_DIMENSION_CONFIG.map((item) => [item.value, item.label])
) as Record<GraderDimension, string>;

export function GradersTab() {
  const { graders, runs, onlineRules } = useEvaluationState();
  const [typeFilter, setTypeFilter] = useState<string | null>(null);
  const [dimensionFilter, setDimensionFilter] = useState<string | null>(null);
  const [sourceFilter, setSourceFilter] = useState<string | null>(null);
  const [formVisible, setFormVisible] = useState(false);
  const [editingGrader, setEditingGrader] = useState<EvalGrader | null>(null);
  const [viewingGrader, setViewingGrader] = useState<EvalGrader | null>(null);

  const usageMap = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const run of runs) {
      for (const id of run.graderIds) {
        counts[id] = (counts[id] ?? 0) + 1;
      }
    }
    for (const rule of onlineRules) {
      for (const id of rule.graderIds) {
        counts[id] = (counts[id] ?? 0) + 1;
      }
    }
    return counts;
  }, [runs, onlineRules]);

  const visibleRows = useMemo(
    () =>
      graders.filter((item) => {
        if (typeFilter && item.type !== typeFilter) return false;
        if (dimensionFilter && item.dimension !== dimensionFilter) return false;
        if (sourceFilter === "builtin" && !item.builtin) return false;
        if (sourceFilter === "custom" && item.builtin) return false;
        return true;
      }),
    [graders, typeFilter, dimensionFilter, sourceFilter]
  );

  const confirmDelete = (grader: EvalGrader) => {
    Modal.confirm({
      title: `确定要删除评分器「${grader.name}」吗？`,
      content: "删除后新建评测任务和抽检规则将无法再选用该评分器。",
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        evaluationActions.deleteGrader(grader.id);
        globalMessage.ok("删除");
      },
    });
  };

  const columns: TableColumnProps<EvalGrader>[] = [
    {
      title: "名称",
      dataIndex: "name",
      width: 240,
      render: (_: unknown, row: EvalGrader) => (
        <button
          type="button"
          onClick={() => setViewingGrader(row)}
          className="min-w-0 max-w-full cursor-pointer truncate border-0 bg-transparent p-0 text-left text-[14px] font-semibold text-[color:var(--color-text-1)] hover:text-[color:rgb(var(--primary-6))]"
        >
          <TableEllipsisCell tooltip={`${row.name}：${row.description}`}>
            {row.name}
          </TableEllipsisCell>
        </button>
      ),
    },
    {
      title: (
        <TableColumnFilterTitle
          title="类型"
          options={TYPE_OPTIONS}
          value={typeFilter}
          onChange={setTypeFilter}
        />
      ),
      dataIndex: "type",
      width: 120,
      render: (type: GraderType) => TYPE_LABEL[type],
    },
    {
      title: (
        <TableColumnFilterTitle
          title="看什么"
          options={DIMENSION_OPTIONS}
          value={dimensionFilter}
          onChange={setDimensionFilter}
        />
      ),
      dataIndex: "dimension",
      width: 120,
      render: (dimension: GraderDimension) => (
        <Tag
          size="small"
          bordered={false}
          color={dimension === "safety" ? "red" : dimension === "process" ? "arcoblue" : "gray"}
        >
          {DIMENSION_LABEL[dimension]}
        </Tag>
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
      dataIndex: "builtin",
      width: 110,
      render: (builtin: boolean) => (builtin ? "内置" : "自定义"),
    },
    {
      title: "使用次数",
      dataIndex: "id",
      width: 104,
      render: (id: string) => <span className="tabular-nums">{usageMap[id] ?? 0} 次</span>,
    },
    {
      title: "说明",
      dataIndex: "description",
      width: 300,
      render: (description: string) => (
        <TableEllipsisCell tooltip={description}>{description}</TableEllipsisCell>
      ),
    },
    {
      title: "操作",
      dataIndex: "actions",
      width: 168,
      fixed: "right",
      render: (_: unknown, row: EvalGrader) => (
        <span className="service-manage-actions inline-flex items-center gap-3">
          <ArcoLink onClick={() => setViewingGrader(row)}>查看规则</ArcoLink>
          {!row.builtin ? (
            <>
              <ArcoLink
                onClick={() => {
                  setEditingGrader(row);
                  setFormVisible(true);
                }}
              >
                编辑
              </ArcoLink>
              <ArcoLink status="error" onClick={() => confirmDelete(row)}>
                删除
              </ArcoLink>
            </>
          ) : null}
        </span>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <Alert
        type="info"
        content="判定规则：安全类评分器不合格时，整条用例直接判定为不通过；过程类评分器在看不到执行过程的外部 Agent（A2A / API）上不生效。"
      />
      <DataTable<EvalGrader>
        rows={visibleRows}
        columns={columns}
        rowKey={(row) => row.id}
        searchPlaceholder="搜索评分器名称或规则说明"
        searchText={(row) => `${row.name} ${row.description}`}
        actions={
          <Button
            type="primary"
            style={{ height: 32 }}
            onClick={() => {
              setEditingGrader(null);
              setFormVisible(true);
            }}
          >
            新建评分器
          </Button>
        }
        scrollX={1060}
      />

      <GraderFormDrawer
        editingGrader={editingGrader}
        visible={formVisible}
        onClose={() => setFormVisible(false)}
      />

      <GraderDetailDrawer
        grader={viewingGrader}
        usageCount={viewingGrader ? usageMap[viewingGrader.id] ?? 0 : 0}
        visible={Boolean(viewingGrader)}
        onClose={() => setViewingGrader(null)}
      />
    </div>
  );
}
