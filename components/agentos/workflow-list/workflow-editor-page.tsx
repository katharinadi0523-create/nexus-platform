"use client";

import { Button, Modal } from "@arco-design/web-react";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { WorkflowEditor } from "@/components/workflow/workflow-editor";
import {
  findWorkflow,
  updateWorkflowMeta,
  useWorkflows,
  WORKFLOW_STATUS_LABEL,
} from "@/lib/mock/agentos/workflows";

export function WorkflowEditorPage({ id }: { id: string }) {
  const rows = useWorkflows();
  const record = rows.find((item) => item.id === id) ?? findWorkflow(id);

  if (!record) {
    return (
      <div className="flex min-h-full min-w-0 flex-col bg-[color:var(--color-bg-2)]">
        <PageHeader title="工作流" backHref="/workflow" />
        <div className="p-6">
          <PageLevelEmpty layout="page" title="未找到该工作流" description="请返回列表重新选择。" />
        </div>
      </div>
    );
  }

  const published = record.status === "published";

  const togglePublish = () => {
    const action = published ? "下线" : "发布";
    Modal.confirm({
      title: `确定要${action}「${record.name}」吗？`,
      content: published ? "下线后，Agent 将无法继续调用该工作流。" : "发布后，已关联的 Agent 可以调用该工作流。",
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        updateWorkflowMeta(record.id, { status: published ? "draft" : "published" });
        globalMessage.ok(action);
      },
    });
  };

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader
        title={record.name}
        backHref="/workflow"
        status={
          <ListTableStatusDot
            color={published ? STATUS_DOT_COLOR.success : STATUS_DOT_COLOR.stopped}
            label={WORKFLOW_STATUS_LABEL[record.status]}
          />
        }
        extra={
          <Button type="primary" onClick={togglePublish}>
            {published ? "下线" : "发布"}
          </Button>
        }
      />
      <div className="relative min-h-0 flex-1 overflow-hidden [&_.h-screen]:!h-full">
        <WorkflowEditor agentId={record.editorKey} />
      </div>
    </div>
  );
}
