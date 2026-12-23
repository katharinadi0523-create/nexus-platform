"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Alert, Button, Link as ArcoLink, Tooltip } from "@arco-design/web-react";
import { AuditTable } from "@/components/agentos/audit/audit-table";
import { AgentNameLink, agentTypeLabel } from "@/components/agentos/shared/agent-fields";
import { DataTable } from "@/components/agentos/shared/data-table";
import { FieldList } from "@/components/agentos/shared/field-list";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { useAgentDetails, useAgents } from "@/lib/agentos/agent-store";
import {
  buildRelease,
  channelText,
  createVersion,
  currentStepIndex,
  rollback,
  scopeText,
  takeDown,
  useReleaseState,
  type AgentRelease,
} from "@/lib/agentos/release-store";
import { configFromDetail, type AgentVersion } from "@/lib/mock/agentos/releases";
import { CanaryCard } from "./canary-card";
import { ReasonModal } from "./reason-modal";
import { ReleaseDrawer } from "./release-drawer";
import { canPublish, publishableVersions, ReleaseStatusDot, VersionStatusDot } from "./release-status";
import { TargetDrawer } from "./target-drawer";
import { VersionDrawer } from "./version-drawer";
import { VersionEvaluationDot } from "./version-evaluation";

const LIST_PATH = "/release-center";

type Dialog = "publish" | "target" | "version" | "takeDown";

function PendingNotice({ release }: { release: AgentRelease }) {
  const { pending } = release;
  if (!pending) return null;
  const step = pending.steps[currentStepIndex(pending)];
  return (
    <Alert
      type="warning"
      content={
        <>
          「{pending.title}」正在等{step?.approvers.filter((person) => person !== pending.applicant).join("或")}处理，通过后自动生效。
          <Link href={`/approvals/${pending.id}`} className="ml-1 text-[color:rgb(var(--primary-6))] no-underline">
            查看审批
          </Link>
        </>
      }
    />
  );
}

function OnlineCard({ release, onEditTarget }: { release: AgentRelease; onEditTarget: () => void }) {
  const { agent, online, target, pending } = release;
  return (
    <SectionCard
      title="线上版本"
      extra={
        online ? (
          <Button type="secondary" disabled={Boolean(pending)} onClick={onEditTarget}>
            调整渠道和范围
          </Button>
        ) : null
      }
    >
      {online && target ? (
        <FieldList
          columns={3}
          labelWidth={74}
          fields={[
            { label: "版本", value: online.version },
            { label: "上线时间", value: online.releasedAt },
            { label: "评测", value: <VersionEvaluationDot agentId={agent.id} version={online.version} /> },
            { label: "发布渠道", value: channelText(target) },
            { label: "上架范围", value: scopeText(target) },
            { label: "智能体", value: <AgentNameLink agent={agent} /> },
            { label: "版本说明", value: online.note, wide: true },
          ]}
        />
      ) : (
        <p className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">
          现在没有线上版本，用户看不到也用不了「{agent.name}」（{agentTypeLabel(agent)}）。
        </p>
      )}
    </SectionCard>
  );
}

export function AgentReleasePage({ agentId }: { agentId: string }) {
  const params = useSearchParams();
  const agents = useAgents();
  const details = useAgentDetails();
  const state = useReleaseState();
  const agent = agents.find((item) => item.id === agentId);

  const [dialog, setDialog] = useState<Dialog | undefined>(params.get("publish") === "1" ? "publish" : undefined);
  const [publishVersion, setPublishVersion] = useState<string>();
  const [viewing, setViewing] = useState<AgentVersion>();
  const [rollbackTo, setRollbackTo] = useState<AgentVersion>();
  const close = () => setDialog(undefined);

  if (!agent) {
    return (
      <div className="flex h-full flex-col bg-[color:var(--color-bg-2)]">
        <PageHeader title="发布中心" backHref={LIST_PATH} />
        <PageLevelEmpty description="没有找到这个智能体，可能已经被删除" />
      </div>
    );
  }

  const release = buildRelease(state, agent, details[agent.id]);
  const { versions, online, canary } = release;
  const publishable = canPublish(release);
  const live = Boolean(online || canary);

  const publish = (version?: string) => {
    setPublishVersion(version);
    setDialog("publish");
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader
        title={agent.name}
        status={<ReleaseStatusDot release={release} />}
        backHref={LIST_PATH}
        extra={
          <>
            {live ? (
              <Button type="secondary" onClick={() => setDialog("takeDown")}>
                下架
              </Button>
            ) : null}
            <Button type="secondary" onClick={() => setDialog("version")}>
              生成新版本
            </Button>
            <Tooltip content={release.pending ? "先等当前审批处理完" : canary ? "先结束当前灰度" : "没有可以发布的新版本"} disabled={publishable}>
              <Button type="primary" disabled={!publishable} onClick={() => publish()}>
                发布
              </Button>
            </Tooltip>
          </>
        }
      />
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto p-6">
        <PendingNotice release={release} />
        {canary ? <CanaryCard release={release} canary={canary} /> : null}
        <OnlineCard release={release} onEditTarget={() => setDialog("target")} />
        <SectionCard title="全部版本">
          <DataTable<AgentVersion>
            rows={versions}
            rowKey={(item) => item.id}
            scrollX={1040}
            columns={[
              { title: "版本", width: 80, dataIndex: "version" },
              { title: "状态", width: 104, render: (_, item) => <VersionStatusDot status={item.status} /> },
              { title: "评测", width: 168, render: (_, item) => <VersionEvaluationDot agentId={agent.id} version={item.version} /> },
              { title: "版本说明", width: 240, render: (_, item) => <TableEllipsisCell tooltip={item.note}>{item.note}</TableEllipsisCell> },
              { title: "创建人", width: 88, dataIndex: "createdBy" },
              { title: "创建时间", width: 152, dataIndex: "createdAt" },
              {
                title: "操作",
                width: 184,
                fixed: "right",
                render: (_, item) => (
                  <span className="service-manage-actions inline-flex items-center gap-3">
                    <ArcoLink onClick={() => setViewing(item)}>查看配置</ArcoLink>
                    {item.status === "history" && online ? (
                      <ArcoLink onClick={() => setRollbackTo(item)}>回滚到此版本</ArcoLink>
                    ) : publishableVersions(release).includes(item) ? (
                      <ArcoLink disabled={!publishable} onClick={() => publish(item.version)}>
                        发布
                      </ArcoLink>
                    ) : null}
                  </span>
                ),
              },
            ]}
          />
        </SectionCard>
        <SectionCard
          title="操作记录"
          extra={
            <Link href={`/audit-logs?agent=${agent.id}`} className="text-[14px] leading-[22px] text-[color:rgb(var(--primary-6))] no-underline">
              在审计管理中查看
            </Link>
          }
        >
          <AuditTable
            records={state.audits.filter((item) => item.agentId === agent.id)}
            hideSearch
          />
        </SectionCard>
      </div>

      <ReleaseDrawer key={publishVersion ?? "latest"} release={release} version={publishVersion} visible={dialog === "publish" && publishable} onClose={close} />
      <TargetDrawer release={release} visible={dialog === "target"} onClose={close} />
      <VersionDrawer version={viewing} versions={versions} agentName={agent.name} onClose={() => setViewing(undefined)} />
      <ReasonModal
        title="生成新版本"
        description="把智能体现在的配置存成一个版本。之后再改配置，不影响这个版本。"
        label="版本说明"
        placeholder="这一版改了什么"
        okText="生成"
        visible={dialog === "version"}
        onClose={close}
        onSubmit={(note) => {
          createVersion(release, note, configFromDetail(details[agent.id]));
          globalMessage.ok("生成");
        }}
      />
      <ReasonModal
        title={`确定要下架「${agent.name}」吗？`}
        description={`所有渠道立即停止接受新会话${canary ? "，灰度同时结束" : ""}。正在进行的任务会继续完成，版本都会保留。`}
        placeholder="例如：业务调整，不再使用"
        okText="下架"
        danger
        visible={dialog === "takeDown"}
        onClose={close}
        onSubmit={(reason) => {
          takeDown(release, reason);
          globalMessage.ok("下架");
        }}
      />
      <ReasonModal
        title={`确定要回滚到 ${rollbackTo?.version ?? ""} 吗？`}
        description={`立即生效，不需要再次审批。新会话从 ${online?.version ?? "当前版本"} 换回 ${rollbackTo?.version ?? ""}${canary ? "，正在进行的灰度同时结束" : ""}，渠道和上架范围不变。`}
        placeholder="例如：线上版本出现误判"
        okText="回滚"
        visible={Boolean(rollbackTo)}
        onClose={() => setRollbackTo(undefined)}
        onSubmit={(reason) => {
          if (rollbackTo) rollback(agent, rollbackTo.version, reason);
          globalMessage.ok("回滚");
        }}
      />
    </div>
  );
}
