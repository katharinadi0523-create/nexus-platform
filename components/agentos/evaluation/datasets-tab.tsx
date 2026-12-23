"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Button,
  Form,
  Input,
  Link as ArcoLink,
  Modal,
  Radio,
  Tooltip,
  type TableColumnProps,
} from "@arco-design/web-react";
import { DataTable } from "@/components/agentos/shared/data-table";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import {
  TableColumnFilterTitle,
  TableColumnSortTitle,
  type TableColumnFilterSortOrder,
} from "@/components/aiux/components/TableColumnFilterTitle";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { LIST_TABLE_NAME_LINK_CLASSNAME } from "@/components/aiux/patterns/listTableNameLink";
import {
  DATASET_SOURCE_CONFIG,
  type DatasetSource,
  type EvalDataset,
} from "@/lib/mock/agentos/evaluation";
import { evaluationActions, useEvaluationState } from "./store";
import { TraceImportModal } from "./trace-import-modal";

interface CreateDatasetFormValues {
  name: string;
  description: string;
  source: DatasetSource;
}

const SOURCE_OPTIONS = DATASET_SOURCE_CONFIG.map((item) => ({
  label: item.label,
  value: item.value,
}));

const SOURCE_LABEL: Record<DatasetSource, string> = {
  manual: "手动添加",
  trace: "从 Trace 加入",
};

export function DatasetsTab() {
  const router = useRouter();
  const { datasets, runs } = useEvaluationState();
  const [sourceFilter, setSourceFilter] = useState<string | null>(null);
  const [timeSort, setTimeSort] = useState<TableColumnFilterSortOrder>(null);
  const [createVisible, setCreateVisible] = useState(false);
  const [traceTarget, setTraceTarget] = useState<EvalDataset | null>(null);
  const [form] = Form.useForm<CreateDatasetFormValues>();

  const usedByRunsMap = useMemo(() => {
    const map: Record<string, { id: string; name: string }[]> = {};
    for (const run of runs) {
      if (!map[run.datasetId]) map[run.datasetId] = [];
      map[run.datasetId].push({ id: run.id, name: run.name });
    }
    return map;
  }, [runs]);

  const visibleRows = useMemo(() => {
    let list = datasets.filter((ds) => (sourceFilter ? ds.source === sourceFilter : true));
    if (timeSort) {
      const dir = timeSort === "ascend" ? 1 : -1;
      list = [...list].sort((a, b) => a.updatedAt.localeCompare(b.updatedAt) * dir);
    }
    return list;
  }, [datasets, sourceFilter, timeSort]);

  const cycleTimeSort = () => {
    setTimeSort((prev) => (prev === null ? "ascend" : prev === "ascend" ? "descend" : null));
  };

  const confirmDelete = (dataset: EvalDataset) => {
    Modal.confirm({
      title: `确定要删除「${dataset.name}」吗？`,
      content: `删除后该评测集下的 ${dataset.cases.length} 条用例将无法恢复，已完成的评测结果保留只读记录。`,
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        evaluationActions.deleteDataset(dataset.id);
        globalMessage.ok("删除");
      },
    });
  };

  const columns: TableColumnProps<EvalDataset>[] = [
    {
      title: "名称",
      dataIndex: "name",
      width: 220,
      render: (_: unknown, row: EvalDataset) => (
        <Link href={`/agent-evaluation/datasets/${row.id}`} className={LIST_TABLE_NAME_LINK_CLASSNAME}>
          {row.name}
        </Link>
      ),
    },
    {
      title: "用例数",
      dataIndex: "cases",
      width: 96,
      render: (_: unknown, row: EvalDataset) => (
        <span className="tabular-nums">{row.cases.length} 条</span>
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
      width: 140,
      render: (source: DatasetSource) => SOURCE_LABEL[source],
    },
    {
      title: (
        <TableColumnSortTitle
          title="最近更新"
          sort={{ order: timeSort, onClick: cycleTimeSort }}
        />
      ),
      dataIndex: "updatedAt",
      width: 164,
      render: (value: string) => <span className="tabular-nums">{value}</span>,
    },
    {
      title: "被哪些任务使用",
      dataIndex: "id",
      width: 260,
      render: (_: unknown, row: EvalDataset) => {
        const linkedRuns = usedByRunsMap[row.id] ?? [];
        if (linkedRuns.length === 0) {
          return <span className="text-[color:var(--color-text-3)]">暂无任务使用</span>;
        }
        const first = linkedRuns[0];
        const restCount = linkedRuns.length - 1;
        return (
          <div className="flex min-w-0 items-center gap-1.5">
            <Link
              href={`/agent-evaluation/runs/${first.id}`}
              className={LIST_TABLE_NAME_LINK_CLASSNAME}
            >
              {first.name}
            </Link>
            {restCount > 0 ? (
              <Tooltip content={linkedRuns.map((item) => item.name).join("、")}>
                <span className="shrink-0 text-[12px] text-[color:var(--color-text-3)]">
                  等 {linkedRuns.length} 个
                </span>
              </Tooltip>
            ) : null}
          </div>
        );
      },
    },
    {
      title: "操作",
      dataIndex: "actions",
      width: 196,
      fixed: "right",
      render: (_: unknown, row: EvalDataset) => (
        <span className="service-manage-actions inline-flex items-center gap-3">
          <ArcoLink onClick={() => router.push(`/agent-evaluation/datasets/${row.id}`)}>
            查看
          </ArcoLink>
          <ArcoLink onClick={() => setTraceTarget(row)}>从 Trace 加入</ArcoLink>
          <ArcoLink status="error" onClick={() => confirmDelete(row)}>
            删除
          </ArcoLink>
        </span>
      ),
    },
  ];

  const handleCreateDataset = (values: CreateDatasetFormValues) => {
    evaluationActions.createDataset(values);
    globalMessage.ok("创建");
  };

  return (
    <>
      <DataTable<EvalDataset>
        rows={visibleRows}
        columns={columns}
        rowKey={(row) => row.id}
        searchPlaceholder="搜索评测集名称或说明"
        searchText={(row) => `${row.name} ${row.description}`}
        actions={
          <Button type="primary" style={{ height: 32 }} onClick={() => setCreateVisible(true)}>
            新建评测集
          </Button>
        }
        scrollX={1040}
      />

      <FormDrawer<CreateDatasetFormValues>
        title="新建评测集"
        visible={createVisible}
        form={form}
        initialValues={{ name: "", description: "", source: "manual" }}
        onSubmit={handleCreateDataset}
        onClose={() => setCreateVisible(false)}
      >
        <Form.Item
          label="名称"
          field="name"
          rules={[{ required: true, message: "请输入评测集名称" }]}
        >
          <Input placeholder="例如：标书合规检查" allowClear />
        </Form.Item>
        <Form.Item
          label="来源"
          field="source"
          rules={[{ required: true, message: "请选择来源" }]}
        >
          <Radio.Group>
            {DATASET_SOURCE_CONFIG.map((item) => (
              <Radio key={item.value} value={item.value}>
                {item.label}
              </Radio>
            ))}
          </Radio.Group>
        </Form.Item>
        <Form.Item label="说明" field="description">
          <Input.TextArea
            placeholder="说明这个评测集覆盖的任务场景和验收重点"
            autoSize={{ minRows: 3, maxRows: 5 }}
          />
        </Form.Item>
      </FormDrawer>

      <TraceImportModal
        datasetId={traceTarget?.id ?? null}
        datasetName={traceTarget?.name}
        visible={Boolean(traceTarget)}
        onClose={() => setTraceTarget(null)}
      />
    </>
  );
}
