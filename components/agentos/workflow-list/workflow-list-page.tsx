"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Form, Input, Link as ArcoLink, Modal } from "@arco-design/web-react";
import { IconPlus } from "@arco-design/web-react/icon";
import { DataTable } from "@/components/agentos/shared/data-table";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { TableColumnFilterTitle } from "@/components/aiux/components/TableColumnFilterTitle";
import { LIST_TABLE_NAME_LINK_CLASSNAME } from "@/components/aiux/patterns/listTableNameLink";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { findAgent } from "@/lib/mock/agentos/agents";
import {
  addWorkflow,
  copyWorkflow,
  removeWorkflow,
  updateWorkflowMeta,
  useWorkflows,
  WORKFLOW_STATUS_LABEL,
  type WorkflowRecord,
  type WorkflowStatus,
} from "@/lib/mock/agentos/workflows";

interface CreateValues {
  name: string;
  description: string;
}

export function WorkflowListPage() {
  const router = useRouter();
  const rows = useWorkflows();
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [form] = Form.useForm<CreateValues>();

  const filtered = useMemo(
    () => rows.filter((row) => (statusFilter ? row.status === statusFilter : true)),
    [rows, statusFilter]
  );

  const confirmDelete = (row: WorkflowRecord) => {
    const names = row.usedByAgentIds.map((id) => findAgent(id)?.name).filter(Boolean);
    Modal.confirm({
      title: `确定要删除「${row.name}」吗？`,
      content:
        names.length > 0
          ? `删除后不可恢复。以下 Agent 正在使用该工作流：${names.join("、")}。`
          : "删除后不可恢复。",
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        removeWorkflow(row.id);
        globalMessage.ok("删除");
      },
    });
  };

  const togglePublish = (row: WorkflowRecord) => {
    const next: WorkflowStatus = row.status === "published" ? "draft" : "published";
    const action = next === "published" ? "发布" : "下线";
    Modal.confirm({
      title: `确定要${action}「${row.name}」吗？`,
      content: next === "published" ? "发布后，已关联的 Agent 可以调用该工作流。" : "下线后，Agent 将无法继续调用该工作流。",
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        updateWorkflowMeta(row.id, { status: next });
        globalMessage.ok(action);
      },
    });
  };

  return (
    <div className="flex min-h-full min-w-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader title="工作流" />
      <div className="flex flex-1 flex-col p-6">
        <DataTable
          rows={filtered}
          rowKey={(row) => row.id}
          searchPlaceholder="搜索工作流名称或描述"
          searchText={(row) => `${row.name} ${row.description}`}
          scrollX={1180}
          actions={
            <Button type="primary" icon={<IconPlus />} onClick={() => setCreating(true)}>
              新建工作流
            </Button>
          }
          columns={[
            {
              title: "名称",
              dataIndex: "name",
              width: 180,
              render: (name: string, row: WorkflowRecord) => (
                <Link href={`/workflow/${row.id}`} className={LIST_TABLE_NAME_LINK_CLASSNAME}>
                  {name}
                </Link>
              ),
            },
            { title: "描述", dataIndex: "description", width: 260 },
            {
              title: (
                <TableColumnFilterTitle
                  title="状态"
                  options={(Object.keys(WORKFLOW_STATUS_LABEL) as WorkflowStatus[]).map((status) => ({
                    label: WORKFLOW_STATUS_LABEL[status],
                    value: status,
                  }))}
                  value={statusFilter}
                  onChange={setStatusFilter}
                />
              ),
              width: 120,
              render: (_: unknown, row: WorkflowRecord) => (
                <ListTableStatusDot
                  color={row.status === "published" ? STATUS_DOT_COLOR.success : STATUS_DOT_COLOR.stopped}
                  label={WORKFLOW_STATUS_LABEL[row.status]}
                />
              ),
            },
            { title: "节点数", dataIndex: "nodeCount", width: 80 },
            {
              title: "使用的 Agent",
              width: 110,
              render: (_: unknown, row: WorkflowRecord) => row.usedByAgentIds.length,
            },
            { title: "创建人", dataIndex: "creator", width: 100 },
            { title: "更新时间", dataIndex: "updatedAt", width: 160 },
            {
              title: "操作",
              width: 220,
              fixed: "right",
              render: (_: unknown, row: WorkflowRecord) => (
                <span className="service-manage-actions inline-flex items-center gap-3">
                  <ArcoLink onClick={() => router.push(`/workflow/${row.id}`)}>编辑</ArcoLink>
                  <ArcoLink onClick={() => togglePublish(row)}>{row.status === "published" ? "下线" : "发布"}</ArcoLink>
                  <ArcoLink
                    onClick={() => {
                      copyWorkflow(row.id);
                      globalMessage.ok("复制");
                    }}
                  >
                    复制
                  </ArcoLink>
                  <ArcoLink status="error" onClick={() => confirmDelete(row)}>
                    删除
                  </ArcoLink>
                </span>
              ),
            },
          ]}
        />
      </div>
      <FormDrawer<CreateValues>
        title="新建工作流"
        visible={creating}
        form={form}
        initialValues={{ name: "", description: "" }}
        okText="确定"
        onClose={() => setCreating(false)}
        onSubmit={(values) => {
          const item = addWorkflow(values.name.trim(), values.description.trim(), "邸若楠");
          globalMessage.ok("创建");
          router.push(`/workflow/${item.id}`);
        }}
      >
        <Form.Item label="名称" field="name" rules={[{ required: true, message: "请输入名称" }]}>
          <Input placeholder="例如：工单分流" />
        </Form.Item>
        <Form.Item label="描述" field="description">
          <Input.TextArea placeholder="说明这个工作流做什么" autoSize={{ minRows: 2, maxRows: 4 }} />
        </Form.Item>
      </FormDrawer>
    </div>
  );
}
