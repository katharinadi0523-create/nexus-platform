"use client";

import { useMemo, useState } from "react";
import {
  Alert,
  Button,
  Drawer,
  Link as ArcoLink,
  Modal,
  Table,
} from "@arco-design/web-react";
import { IconExclamationCircle, IconLock } from "@arco-design/web-react/icon";
import { AgentNameLink, agentTypeLabel } from "@/components/agentos/shared/agent-fields";
import { FieldList } from "@/components/agentos/shared/field-list";
import {
  clonePermissionConfig,
  countStricterRules,
  PermissionSettings,
  type PermissionConfig,
} from "@/components/agentos/shared/permission-settings";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import {
  FORM_DRAWER_ARCO_CLASS,
  FORM_DRAWER_WIDTH_MD,
} from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { LIST_TABLE_NO_DATA_ELEMENT } from "@/components/aiux/patterns/listTableNoDataElement";
import { APPROVAL_MODE_LABEL } from "@/lib/agentos/permission-rules";
import { useAgents } from "@/lib/agentos/agent-store";
import { saveSpacePolicy, useSecurityPolicies } from "@/lib/agentos/security-store";
import {
  PLATFORM_PERMISSION_CONFIG,
  type AgentPolicyOverride,
  type SecurityCheckpointKey,
} from "@/lib/mock/agentos/security";
import { BasicControlReadonlyCard, CheckpointPipeline } from "./checkpoint-pipeline";

export function PolicyTab() {
  const [activeCheckpoint, setActiveCheckpoint] = useState<SecurityCheckpointKey>("tool");
  const { space: savedPolicy, agents: savedOverrides } = useSecurityPolicies();
  const agents = useAgents();
  const [draft, setDraftPolicy] = useState<PermissionConfig | null>(null);
  const draftPolicy = draft ?? savedPolicy;
  const overrides = useMemo<AgentPolicyOverride[]>(
    () => agents.flatMap((agent) => (savedOverrides[agent.id] ? [{ agent, ...savedOverrides[agent.id] }] : [])),
    [agents, savedOverrides]
  );
  const [hasValidationError, setHasValidationError] = useState(false);
  const [saveConfirmOpen, setSaveConfirmOpen] = useState(false);
  const [platformDrawerOpen, setPlatformDrawerOpen] = useState(false);
  const [viewingOverride, setViewingOverride] = useState<AgentPolicyOverride | null>(null);

  const isDirty = useMemo(
    () => JSON.stringify(draftPolicy) !== JSON.stringify(savedPolicy),
    [draftPolicy, savedPolicy]
  );

  const fullAccessOverrideCount = useMemo(
    () => overrides.filter((item) => item.config.approvalMode === "full").length,
    [overrides]
  );
  const defaultOverrideCount = overrides.length - fullAccessOverrideCount;
  const directInheritedCount = agents.length - overrides.length;
  const affectedAgentCount = directInheritedCount + defaultOverrideCount;

  const handleRequestSave = () => {
    if (hasValidationError) {
      globalMessage.warning("网络名单存在不合法条目，请修正后再保存");
      return;
    }
    setSaveConfirmOpen(true);
  };

  const handleConfirmSave = () => {
    saveSpacePolicy(clonePermissionConfig(draftPolicy));
    setDraftPolicy(null);
    setSaveConfirmOpen(false);
    globalMessage.ok("保存");
  };

  const handleResetDraft = () => {
    setDraftPolicy(null);
    setHasValidationError(false);
    globalMessage.ok("还原");
  };

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <CheckpointPipeline active={activeCheckpoint} onSelect={setActiveCheckpoint} />

      {activeCheckpoint === "input" || activeCheckpoint === "output" ? (
        <BasicControlReadonlyCard checkpoint={activeCheckpoint} />
      ) : null}

      {activeCheckpoint === "tool" ? (
        <SectionCard
          title="工具调用默认策略"
          description="设置本空间的默认工具调用安全策略。没有人在线的任务（API 调用、自动化任务）遇到询问时直接拒绝。"
          extra={
            <div className="flex items-center gap-2">
              <Button type="secondary" onClick={() => setPlatformDrawerOpen(true)}>
                查看全平台策略
              </Button>
              {isDirty ? (
                <Button type="secondary" onClick={handleResetDraft}>
                  还原修改
                </Button>
              ) : null}
              <Button type="primary" onClick={handleRequestSave}>
                保存策略
              </Button>
            </div>
          }
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-[color:var(--yb-border-2)] bg-[color:var(--color-fill-1)] px-4 py-2.5 text-[13px] leading-[20px] text-[color:var(--color-text-2)]">
            <div className="flex min-w-0 items-center gap-2">
              <IconLock className="shrink-0 text-[color:var(--color-text-3)]" style={{ fontSize: 15 }} />
              <span>
                继承自「全平台」只读策略：网络已设为访问默认询问并拒绝{" "}
                {PLATFORM_PERMISSION_CONFIG.network.denyList.length} 个域名，本空间只能配置更严格的选项。
              </span>
            </div>
            <ArcoLink onClick={() => setPlatformDrawerOpen(true)}>查看全平台策略</ArcoLink>
          </div>

          <PermissionSettings
            value={draftPolicy}
            onChange={setDraftPolicy}
            inherited={PLATFORM_PERMISSION_CONFIG}
            onValidationChange={setHasValidationError}
          />

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[color:var(--yb-border-2)] pt-4">
            <div className="flex items-center gap-3">
              <Button type="primary" onClick={handleRequestSave}>
                保存策略
              </Button>
              {isDirty ? (
                <Button type="secondary" onClick={handleResetDraft}>
                  还原修改
                </Button>
              ) : null}
            </div>
            <span className="text-[13px] leading-[20px] text-[color:var(--color-text-3)]">
              没有人在线的任务（API 调用、自动化任务）遇到询问时直接拒绝；保存后下一次请求生效。
            </span>
          </div>
        </SectionCard>
      ) : null}

      {activeCheckpoint === "sandbox" ? (
        <SectionCard
          title="沙箱执行限制"
          description="与「工具调用」共用同一份空间配置中的文件和网络规则，修改后同步更新并在下一次请求生效。"
          extra={
            <div className="flex items-center gap-2">
              {isDirty ? (
                <Button type="secondary" onClick={handleResetDraft}>
                  还原修改
                </Button>
              ) : null}
              <Button type="primary" onClick={handleRequestSave}>
                保存策略
              </Button>
            </div>
          }
        >
          <div className="mb-4 grid grid-cols-2 gap-3">
            <Alert
              type="info"
              content="内网地址始终不能访问：沙箱进程禁止请求私有网段、本机回环及元数据地址，不可放行。"
            />
            <Alert
              type="info"
              content="系统路径始终拒绝：17 条系统关键路径始终拒绝读写与删除，系统内置的规则不能修改。"
            />
          </div>

          <PermissionSettings
            value={draftPolicy}
            onChange={setDraftPolicy}
            inherited={PLATFORM_PERMISSION_CONFIG}
            categories={["file", "network"]}
            onValidationChange={setHasValidationError}
          />

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[color:var(--yb-border-2)] pt-4">
            <div className="flex items-center gap-3">
              <Button type="primary" onClick={handleRequestSave}>
                保存策略
              </Button>
              {isDirty ? (
                <Button type="secondary" onClick={handleResetDraft}>
                  还原修改
                </Button>
              ) : null}
            </div>
            <span className="text-[13px] leading-[20px] text-[color:var(--color-text-3)]">
              没有人在线的任务（API 调用、自动化任务）遇到询问时直接拒绝。
            </span>
          </div>
        </SectionCard>
      ) : null}

      <SectionCard
        title={`单独设置过的 Agent（${overrides.length}）`}
        description="以下 Agent 在空间默认策略之外配置了独立规则或审批模式，其余 Agent 直接沿用本空间默认策略。"
      >
        <div className="min-w-0 overflow-x-auto">
          <Table<AgentPolicyOverride>
            className="service-manage-table service-manage-list-table--row48-flex"
            border={false}
            pagination={false}
            rowKey={(row) => row.agent.id}
            noDataElement={LIST_TABLE_NO_DATA_ELEMENT}
            data={overrides}
            columns={[
              {
                title: "Agent",
                width: 220,
                render: (_: unknown, row: AgentPolicyOverride) => (
                  <AgentNameLink agent={row.agent} />
                ),
              },
              {
                title: "审批模式",
                width: 180,
                render: (_: unknown, row: AgentPolicyOverride) => (
                  <ListTableStatusDot
                    color={
                      row.config.approvalMode === "full"
                        ? STATUS_DOT_COLOR.warning
                        : STATUS_DOT_COLOR.processing
                    }
                    label={APPROVAL_MODE_LABEL[row.config.approvalMode]}
                  />
                ),
              },
              {
                title: "比空间更严的条数",
                width: 168,
                render: (_: unknown, row: AgentPolicyOverride) => {
                  if (row.config.approvalMode === "full") {
                    return <span className="text-[color:var(--color-text-3)]">—</span>;
                  }
                  const count = countStricterRules(row.config, savedPolicy);
                  return <span className="tabular-nums">{count} 条</span>;
                },
              },
              {
                title: "更新时间",
                dataIndex: "updatedAt",
                width: 180,
                render: (updatedAt: string) => (
                  <span className="tabular-nums text-[color:var(--color-text-2)]">{updatedAt}</span>
                ),
              },
              {
                title: "操作",
                width: 96,
                fixed: "right",
                render: (_: unknown, row: AgentPolicyOverride) => (
                  <span className="service-manage-actions inline-flex items-center gap-3">
                    <ArcoLink onClick={() => setViewingOverride(row)}>查看</ArcoLink>
                  </span>
                ),
              },
            ]}
          />
        </div>
      </SectionCard>

      <Modal
        simple
        visible={saveConfirmOpen}
        title={
          <span>
            <IconExclamationCircle style={{ color: "rgb(var(--warning-6))" }} />
            确定要保存空间安全策略吗？
          </span>
        }
        okText="确定"
        cancelText="取消"
        onOk={handleConfirmSave}
        onCancel={() => setSaveConfirmOpen(false)}
      >
        本次修改将影响 {affectedAgentCount} 个 Agent（其中 {directInheritedCount} 个直接沿用空间默认策略，
        {defaultOverrideCount} 个单独配置并受本空间下限约束），保存后将在下一次请求生效。
      </Modal>

      <Drawer
        className={FORM_DRAWER_ARCO_CLASS}
        width={FORM_DRAWER_WIDTH_MD}
        title="全平台默认策略（只读）"
        visible={platformDrawerOpen}
        onCancel={() => setPlatformDrawerOpen(false)}
        unmountOnExit
        footer={
          <div className="flex items-center gap-3">
            <Button type="secondary" onClick={() => setPlatformDrawerOpen(false)}>
              关闭
            </Button>
          </div>
        }
      >
        <PermissionSettings
          value={PLATFORM_PERMISSION_CONFIG}
          onChange={() => undefined}
          readOnly
        />
      </Drawer>

      <Drawer
        className={FORM_DRAWER_ARCO_CLASS}
        width={FORM_DRAWER_WIDTH_MD}
        title={viewingOverride ? `${viewingOverride.agent.name} · 安全策略（只读）` : "Agent 安全策略"}
        visible={Boolean(viewingOverride)}
        onCancel={() => setViewingOverride(null)}
        unmountOnExit
        footer={
          <div className="flex items-center gap-3">
            <Button type="secondary" onClick={() => setViewingOverride(null)}>
              关闭
            </Button>
          </div>
        }
      >
        {viewingOverride ? (
          <div className="flex flex-col gap-5">
            <FieldList
              columns={2}
              labelWidth={112}
              fields={[
                { label: "Agent", value: viewingOverride.agent.name },
                { label: "类型", value: agentTypeLabel(viewingOverride.agent) },
                { label: "负责人", value: viewingOverride.agent.owner },
                {
                  label: "审批模式",
                  value: APPROVAL_MODE_LABEL[viewingOverride.config.approvalMode],
                },
                {
                  label: "比空间更严的条数",
                  value:
                    viewingOverride.config.approvalMode === "full"
                      ? "—"
                      : `${countStricterRules(viewingOverride.config, savedPolicy)} 条`,
                },
                { label: "更新时间", value: viewingOverride.updatedAt },
              ]}
            />
            <PermissionSettings
              value={viewingOverride.config}
              onChange={() => undefined}
              readOnly
              showApprovalMode
              inherited={savedPolicy}
            />
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
