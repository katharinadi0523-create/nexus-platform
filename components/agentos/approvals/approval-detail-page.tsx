"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, Modal, Steps } from "@arco-design/web-react";
import { AuditTable } from "@/components/agentos/audit/audit-table";
import { VersionDrawer } from "@/components/agentos/release/version-drawer";
import { VersionEvaluationDot } from "@/components/agentos/release/version-evaluation";
import { FieldList, type Field } from "@/components/agentos/shared/field-list";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { useAgents } from "@/lib/agentos/agent-store";
import { buildRelease, canDecide, currentStepIndex, useReleaseState, withdrawApproval } from "@/lib/agentos/release-store";
import { APPROVAL_TYPE_LABEL, type ApprovalRequest, type ApprovalStep, type AgentVersion } from "@/lib/mock/agentos/releases";
import { ApprovalStatusDot } from "./approval-status";
import { DecisionModal, effectText, type Decision } from "./decision-modal";
import { IdentitySelect } from "./identity-select";

const LIST_PATH = "/approvals";
const linkClass = "text-[color:rgb(var(--primary-6))] no-underline";

function StepDescription({ step, approval, current }: { step: ApprovalStep; approval: ApprovalRequest; current: boolean }) {
  if (step.decision) {
    return (
      <>
        <span className="block">
          {step.by} {step.decision === "approved" ? "通过" : "驳回"}，{step.at}
        </span>
        {step.comment ? <span className="block text-[color:var(--color-text-1)]">{step.comment}</span> : null}
      </>
    );
  }
  const people = step.approvers.filter((person) => person !== approval.applicant).join("或");
  if (current) return <>等待{people}处理</>;
  return <>{approval.status === "pending" ? `之后由${people}处理` : "没有执行到这一步"}</>;
}

function Progress({ approval }: { approval: ApprovalRequest }) {
  const current = currentStepIndex(approval);
  const { steps } = approval;
  if (steps.length === 0) {
    return <p className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">提交时没有开启审批，自动通过。</p>;
  }
  return (
    <Steps direction="vertical" size="small" current={current + 2}>
      <Steps.Step title="提交申请" status="finish" description={`${approval.applicant}，${approval.createdAt}`} />
      {steps.map((step, index) => (
        <Steps.Step
          key={step.name}
          title={step.name}
          status={step.decision === "approved" ? "finish" : step.decision === "rejected" ? "error" : index === current ? "process" : "wait"}
          description={<StepDescription step={step} approval={approval} current={index === current} />}
        />
      ))}
    </Steps>
  );
}

export function ApprovalDetailPage({ id }: { id: string }) {
  const state = useReleaseState();
  const agents = useAgents();
  const approval = state.approvals.find((item) => item.id === id);
  const [decision, setDecision] = useState<Decision>();
  const [viewing, setViewing] = useState<AgentVersion>();

  if (!approval) {
    return (
      <div className="flex h-full flex-col bg-[color:var(--color-bg-2)]">
        <PageHeader title="准入与审批" backHref={LIST_PATH} />
        <PageLevelEmpty description="没有找到这个申请" />
      </div>
    );
  }

  const agent = agents.find((item) => item.id === approval.agentId);
  const versions = agent ? buildRelease(state, agent).versions : [];
  const versionName = approval.type === "release" ? approval.fields.find((item) => item.label === "版本")?.value : undefined;
  const version = versions.find((item) => item.version === versionName);
  const effect = effectText(approval);

  const fields: Field[] = [
    { label: "申请类型", value: APPROVAL_TYPE_LABEL[approval.type] },
    {
      label: "申请对象",
      value: agent ? (
        <Link href={`/release-center/${agent.id}`} className={linkClass}>
          {agent.name}
        </Link>
      ) : (
        approval.subject
      ),
    },
    { label: "申请人", value: approval.applicant },
    { label: "提交时间", value: approval.createdAt },
    ...approval.fields
      .filter((item) => !(version && item.label === "评测结果"))
      .map((item): Field => {
        if (item.label !== "版本" || !version) return item;
        return {
          label: item.label,
          value: (
            <span className="inline-flex items-center gap-3">
              {version.version}
              <button type="button" onClick={() => setViewing(version)} className={`cursor-pointer border-0 bg-transparent p-0 ${linkClass}`}>
                查看配置和改动
              </button>
            </span>
          ),
        };
      }),
    ...(version ? [{ label: "评测结果", value: <VersionEvaluationDot agentId={version.agentId} version={version.version} /> }] : []),
    { label: "申请理由", value: approval.reason, wide: true },
    ...(approval.status === "pending" && effect ? [{ label: "通过后", value: effect, wide: true }] : []),
  ];

  const withdraw = () =>
    Modal.confirm({
      title: "确定要撤回申请吗？",
      content: "撤回后审批结束，可以修改后重新提交。",
      okText: "撤回",
      cancelText: "取消",
      onOk: () => {
        withdrawApproval(approval.id);
        globalMessage.ok("撤回");
      },
    });

  return (
    <div className="flex h-full min-h-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader
        title={approval.title}
        status={<ApprovalStatusDot status={approval.status} />}
        backHref={LIST_PATH}
        extra={
          <>
            <IdentitySelect />
            {approval.status === "pending" && approval.applicant === state.identity ? (
              <Button type="secondary" onClick={withdraw}>
                撤回
              </Button>
            ) : null}
            {canDecide(approval, state.identity) ? (
              <>
                <Button type="secondary" onClick={() => setDecision("rejected")}>
                  驳回
                </Button>
                <Button type="primary" onClick={() => setDecision("approved")}>
                  通过
                </Button>
              </>
            ) : null}
          </>
        }
      />
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto p-6">
        <SectionCard title="申请信息">
          <FieldList fields={fields} labelWidth={74} />
        </SectionCard>
        <SectionCard title="审批进度">
          <Progress approval={approval} />
        </SectionCard>
        <SectionCard title="操作记录">
          <AuditTable records={state.audits.filter((item) => item.approvalId === approval.id)} hideCategory hideSearch />
        </SectionCard>
      </div>
      <DecisionModal approval={approval} decision={decision} onClose={() => setDecision(undefined)} />
      <VersionDrawer version={viewing} versions={versions} agentName={approval.subject} onClose={() => setViewing(undefined)} />
    </div>
  );
}
