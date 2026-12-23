"use client";

import { useState } from "react";
import { Link as ArcoLink } from "@arco-design/web-react";
import { DataTable } from "@/components/agentos/shared/data-table";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { useReleaseState } from "@/lib/agentos/release-store";
import { APPROVAL_TYPES, type ApprovalType } from "@/lib/mock/agentos/releases";
import { FlowDrawer } from "./flow-drawer";

/** 四类申请各走什么流程。 */
export function FlowsTab() {
  const { flows } = useReleaseState();
  const [editing, setEditing] = useState<ApprovalType>();

  return (
    <>
      <DataTable
        rows={APPROVAL_TYPES}
        rowKey={(item) => item.value}
        scrollX={960}
        columns={[
          { title: "申请类型", width: 104, render: (_, item) => <span className="font-semibold">{item.label}</span> },
          { title: "什么时候需要", width: 264, dataIndex: "description" },
          {
            title: "审批步骤",
            width: 400,
            render: (_, item) => {
              const text = flows[item.value].enabled
                ? flows[item.value].steps.map((step, index) => `${index + 1}. ${step.name}（${step.approvers.join("、")}）`).join("  ")
                : "提交后立即生效";
              return <TableEllipsisCell tooltip={text}>{text}</TableEllipsisCell>;
            },
          },
          {
            title: "状态",
            width: 104,
            render: (_, item) => (
              <ListTableStatusDot
                color={flows[item.value].enabled ? STATUS_DOT_COLOR.success : STATUS_DOT_COLOR.stopped}
                label={flows[item.value].enabled ? "已开启" : "已关闭"}
              />
            ),
          },
          {
            title: "操作",
            width: 72,
            fixed: "right",
            render: (_, item) => (
              <span className="service-manage-actions inline-flex items-center gap-3">
                <ArcoLink onClick={() => setEditing(item.value)}>设置</ArcoLink>
              </span>
            ),
          },
        ]}
      />
      {editing ? <FlowDrawer key={editing} type={editing} visible onClose={() => setEditing(undefined)} /> : null}
    </>
  );
}
