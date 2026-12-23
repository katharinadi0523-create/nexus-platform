"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Link as ArcoLink } from "@arco-design/web-react";
import { DataTable } from "@/components/agentos/shared/data-table";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { TableColumnFilterTitle } from "@/components/aiux/components/TableColumnFilterTitle";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { LIST_TABLE_NAME_LINK_CLASSNAME } from "@/components/aiux/patterns/listTableNameLink";
import { canDecide, useReleaseState } from "@/lib/agentos/release-store";
import {
  APPROVAL_STATUS_LABEL,
  APPROVAL_TYPE_LABEL,
  APPROVAL_TYPES,
  type ApprovalRequest,
  type ApprovalStatus,
  type ApprovalType,
} from "@/lib/mock/agentos/releases";
import { ApplyDrawer } from "./apply-drawer";
import { ApprovalStatusDot, waitingText } from "./approval-status";
import { DecisionModal, type Decision } from "./decision-modal";
import { FlowsTab } from "./flows-tab";
import { IdentitySelect } from "./identity-select";
import { useImageApprovals } from "./image-approvals";

type TabKey = "todo" | "mine" | "all" | "flows";
const TAB_KEYS: TabKey[] = ["todo", "mine", "all", "flows"];

const TYPE_FILTERS = APPROVAL_TYPES.map(({ value, label }) => ({ value, label }));
const STATUS_FILTERS = Object.entries(APPROVAL_STATUS_LABEL).map(([value, label]) => ({ value, label }));

function ApprovalTable({ rows, showStatusFilter, onApply }: { rows: ApprovalRequest[]; showStatusFilter: boolean; onApply: () => void }) {
  const router = useRouter();
  const { identity } = useReleaseState();
  const [type, setType] = useState<ApprovalType | null>(null);
  const [status, setStatus] = useState<ApprovalStatus | null>(null);
  const [deciding, setDeciding] = useState<{ approval: ApprovalRequest; decision?: Decision }>();
  const visible = rows.filter((item) => (!type || item.type === type) && (!status || item.status === status));

  return (
    <>
      <DataTable<ApprovalRequest>
        rows={visible}
        rowKey={(item) => item.id}
        searchPlaceholder="搜索申请、申请人或编号"
        searchText={(item) => `${item.title} ${item.applicant} ${item.id}`}
        scrollX={1080}
        actions={
          <Button type="primary" onClick={onApply}>
            提交申请
          </Button>
        }
        columns={[
          { title: "编号", width: 88, dataIndex: "id" },
          {
            title: "申请",
            width: 264,
            render: (_, item) => (
              <Link href={`/approvals/${item.id}`} className={LIST_TABLE_NAME_LINK_CLASSNAME} title={item.title}>
                {item.title}
              </Link>
            ),
          },
          {
            title: <TableColumnFilterTitle title="类型" options={TYPE_FILTERS} value={type} onChange={(value) => setType(value as ApprovalType | null)} />,
            width: 112,
            render: (_, item) => APPROVAL_TYPE_LABEL[item.type],
          },
          { title: "申请人", width: 88, dataIndex: "applicant" },
          {
            title: showStatusFilter ? (
              <TableColumnFilterTitle title="状态" options={STATUS_FILTERS} value={status} onChange={(value) => setStatus(value as ApprovalStatus | null)} />
            ) : (
              "状态"
            ),
            width: 104,
            render: (_, item) => <ApprovalStatusDot status={item.status} />,
          },
          {
            title: "等待处理",
            width: 144,
            render: (_, item) => <TableEllipsisCell tooltip={waitingText(item)}>{waitingText(item)}</TableEllipsisCell>,
          },
          { title: "提交时间", width: 152, dataIndex: "createdAt" },
          {
            title: "操作",
            width: 128,
            fixed: "right",
            render: (_, item) =>
              canDecide(item, identity) ? (
                <span className="service-manage-actions inline-flex items-center gap-3">
                  <ArcoLink onClick={() => router.push(`/approvals/${item.id}`)}>查看</ArcoLink>
                  <ArcoLink onClick={() => setDeciding({ approval: item, decision: "approved" })}>通过</ArcoLink>
                  <ArcoLink onClick={() => setDeciding({ approval: item, decision: "rejected" })}>驳回</ArcoLink>
                </span>
              ) : (
                <span className="service-manage-actions inline-flex items-center gap-3">
                  <ArcoLink onClick={() => router.push(`/approvals/${item.id}`)}>查看</ArcoLink>
                </span>
              ),
          },
        ]}
      />
      {deciding ? (
        <DecisionModal
          approval={deciding.approval}
          decision={deciding.decision}
          onClose={() => setDeciding((current) => current && { ...current, decision: undefined })}
        />
      ) : null}
    </>
  );
}

export function ApprovalsPage() {
  useImageApprovals();
  const router = useRouter();
  const requested = useSearchParams().get("tab") as TabKey | null;
  const tab = requested && TAB_KEYS.includes(requested) ? requested : "todo";
  const { approvals, identity } = useReleaseState();
  const [applying, setApplying] = useState(false);

  const todo = approvals.filter((item) => canDecide(item, identity));
  const rows = { todo, mine: approvals.filter((item) => item.applicant === identity), all: approvals };

  return (
    <div className="flex min-h-full min-w-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader
        title="准入与审批"
        extra={<IdentitySelect />}
        tabs={[
          { key: "todo", title: `待我处理（${todo.length}）` },
          { key: "mine", title: "我提交的" },
          { key: "all", title: "全部申请" },
          { key: "flows", title: "审批流程" },
        ]}
        activeTab={tab}
        onTabChange={(key) => router.replace(`/approvals?tab=${key}`)}
      />
      <div className="p-6">
        {tab === "flows" ? (
          <FlowsTab />
        ) : (
          <ApprovalTable key={tab} rows={rows[tab]} showStatusFilter={tab !== "todo"} onApply={() => setApplying(true)} />
        )}
      </div>
      <ApplyDrawer visible={applying} onClose={() => setApplying(false)} />
    </div>
  );
}
