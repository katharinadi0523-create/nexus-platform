"use client";

import { useMemo, useState } from "react";
import { Button, Drawer, Form, Input, Link as ArcoLink, Modal } from "@arco-design/web-react";
import { DataTable } from "@/components/agentos/shared/data-table";
import { FieldList } from "@/components/agentos/shared/field-list";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { TableColumnFilterTitle } from "@/components/aiux/components/TableColumnFilterTitle";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { FORM_DRAWER_ARCO_CLASS, FORM_DRAWER_WIDTH } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import {
  APPROVAL_REQUEST_STATUS_LABEL,
  handleApprovalRequest,
  RISK_LEVEL_LABEL,
  type ApprovalRequest,
  type ApprovalRequestStatus,
} from "@/lib/mock/agentos/security-controls";
import { RiskTag } from "./approval-rules-panel";

const STATUS_COLOR: Record<ApprovalRequestStatus, string> = {
  pending: STATUS_DOT_COLOR.warning,
  approved: STATUS_DOT_COLOR.success,
  rejected: STATUS_DOT_COLOR.failed,
  timeout: STATUS_DOT_COLOR.stopped,
};

const STATUS_OPTIONS = (Object.keys(APPROVAL_REQUEST_STATUS_LABEL) as ApprovalRequestStatus[]).map((value) => ({
  value,
  label: APPROVAL_REQUEST_STATUS_LABEL[value],
}));

function StatusDot({ status }: { status: ApprovalRequestStatus }) {
  return <ListTableStatusDot color={STATUS_COLOR[status]} label={APPROVAL_REQUEST_STATUS_LABEL[status]} />;
}

export function ApprovalRequestsPanel({ requests }: { requests: ApprovalRequest[] }) {
  const [form] = Form.useForm<{ comment: string }>();
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [viewing, setViewing] = useState<ApprovalRequest | null>(null);
  const [rejecting, setRejecting] = useState<ApprovalRequest | null>(null);

  const rows = useMemo(
    () => requests.filter((request) => !statusFilter || request.status === statusFilter),
    [requests, statusFilter]
  );

  const confirmApprove = (request: ApprovalRequest) =>
    Modal.confirm({
      title: "确定要同意这个动作吗？",
      content: `同意后「${request.agentName}」会立即${request.action}。`,
      okText: "同意",
      cancelText: "取消",
      onOk: () => {
        handleApprovalRequest(request.id, "approved");
        setViewing(null);
        globalMessage.ok("审批");
      },
    });

  return (
    <>
      <DataTable<ApprovalRequest>
        rows={rows}
        rowKey={(row) => row.id}
        searchPlaceholder="搜索动作、智能体或发起人"
        searchText={(row) => `${row.action} ${row.ruleName} ${row.agentName} ${row.requester}`}
        scrollX={1180}
        columns={[
          {
            title: "要做什么",
            width: 195,
            render: (_: unknown, row) => (
              <TableEllipsisCell tooltip={row.action}>
                <span className="font-medium text-[color:var(--color-text-1)]">{row.action}</span>
              </TableEllipsisCell>
            ),
          },
          {
            title: "命中规则",
            width: 150,
            render: (_: unknown, row) => <TableEllipsisCell tooltip={row.ruleName}>{row.ruleName}</TableEllipsisCell>,
          },
          { title: "风险", width: 70, render: (_: unknown, row) => <RiskTag risk={row.risk} /> },
          { title: "智能体", dataIndex: "agentName", width: 150 },
          { title: "发起人", dataIndex: "requester", width: 80 },
          {
            title: (
              <TableColumnFilterTitle title="状态" options={STATUS_OPTIONS} value={statusFilter} onChange={setStatusFilter} />
            ),
            width: 105,
            render: (_: unknown, row) => <StatusDot status={row.status} />,
          },
          {
            title: "处理人",
            width: 115,
            render: (_: unknown, row) =>
              row.handler ? <TableEllipsisCell tooltip={row.handler}>{row.handler}</TableEllipsisCell> : "—",
          },
          { title: "发起时间", dataIndex: "createdAt", width: 165 },
          {
            title: "操作",
            width: 150,
            fixed: "right",
            render: (_: unknown, row) => (
              <span className="service-manage-actions inline-flex items-center gap-3">
                <ArcoLink onClick={() => setViewing(row)}>查看</ArcoLink>
                {row.status === "pending" ? (
                  <>
                    <ArcoLink onClick={() => confirmApprove(row)}>同意</ArcoLink>
                    <ArcoLink onClick={() => setRejecting(row)}>拒绝</ArcoLink>
                  </>
                ) : null}
              </span>
            ),
          },
        ]}
      />

      <Drawer
        className={FORM_DRAWER_ARCO_CLASS}
        width={FORM_DRAWER_WIDTH}
        title="审批详情"
        visible={Boolean(viewing)}
        onCancel={() => setViewing(null)}
        unmountOnExit
        footer={
          <div className="flex items-center gap-3">
            {viewing?.status === "pending" ? (
              <>
                <Button type="primary" onClick={() => confirmApprove(viewing)}>
                  同意
                </Button>
                <Button
                  type="secondary"
                  onClick={() => {
                    setRejecting(viewing);
                    setViewing(null);
                  }}
                >
                  拒绝
                </Button>
              </>
            ) : null}
            <Button type="secondary" onClick={() => setViewing(null)}>
              关闭
            </Button>
          </div>
        }
      >
        {viewing ? (
          <FieldList
            columns={1}
            fields={[
              { label: "要做什么", value: viewing.action },
              { label: "具体内容", value: viewing.detail },
              { label: "命中规则", value: viewing.ruleName },
              { label: "风险", value: RISK_LEVEL_LABEL[viewing.risk] },
              { label: "智能体", value: viewing.agentName },
              { label: "发起人", value: viewing.requester },
              { label: "发起时间", value: viewing.createdAt },
              { label: "状态", value: <StatusDot status={viewing.status} /> },
              { label: "处理人", value: viewing.handler },
              { label: "处理时间", value: viewing.handledAt },
              { label: "说明", value: viewing.comment },
            ]}
          />
        ) : null}
      </Drawer>

      <FormDrawer<{ comment: string }>
        title="拒绝这个动作"
        visible={Boolean(rejecting)}
        form={form}
        okText="拒绝"
        onClose={() => setRejecting(null)}
        onSubmit={({ comment }) => {
          if (!rejecting) return;
          handleApprovalRequest(rejecting.id, "rejected", comment.trim());
          globalMessage.ok("拒绝");
        }}
      >
        <p className="mb-4 text-[14px] leading-[22px] text-[color:var(--color-text-2)]">
          {rejecting ? `${rejecting.agentName}：${rejecting.action}` : null}
        </p>
        <Form.Item label="原因" field="comment" rules={[{ required: true, match: /\S/, message: "请填写原因" }]}>
          <Input.TextArea placeholder="原因会告诉发起人和智能体" maxLength={100} showWordLimit autoSize={{ minRows: 3, maxRows: 5 }} />
        </Form.Item>
      </FormDrawer>
    </>
  );
}
