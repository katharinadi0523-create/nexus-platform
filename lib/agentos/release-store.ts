"use client";

import { useMemo } from "react";
import { currentTimestamp, CURRENT_USER, updateAgent, useAgentDetails } from "@/lib/agentos/agent-store";
import { createBrowserStore } from "@/lib/agentos/browser-store";
import { coveredOrgIds, PUBLIC_SCOPE, publishScopeText } from "@/lib/agentos/publish-scope";
import type { AgentDetail } from "@/lib/mock/agentos/agent-details";
import type { AgentRecord } from "@/lib/mock/agentos/agents";
import { addKnowledgeToSpace, clearKnowledgeUsage } from "@/lib/mock/agentos/knowledge-plaza";
import {
  APPROVAL_TYPE_LABEL,
  configFromDetail,
  INITIAL_APPROVALS,
  INITIAL_AUDITS,
  INITIAL_FLOWS,
  INITIAL_TARGETS,
  INITIAL_VERSIONS,
  personIp,
  RELEASE_CHANNELS,
  type AgentVersion,
  type ApprovalEffect,
  type ApprovalFlow,
  type ApprovalRequest,
  type ApprovalStep,
  type ApprovalType,
  type AuditRecord,
  type LabeledValue,
  type ReleaseScope,
  type ReleaseTarget,
} from "@/lib/mock/agentos/releases";

/** 发布中心、准入与审批、审计管理共用的一份数据：发布产生审批，每一步都留下审计记录。 */
interface ReleaseState {
  /** 演示时以谁的身份操作 */
  identity: string;
  versions: AgentVersion[];
  /** 线上版本的渠道和上架范围，按智能体 id 存 */
  targets: Record<string, ReleaseTarget>;
  approvals: ApprovalRequest[];
  flows: Record<ApprovalType, ApprovalFlow>;
  audits: AuditRecord[];
  sequence: number;
}

const SYSTEM_USER = "系统";

const store = createBrowserStore<ReleaseState>("agentos.releases.v2", {
  identity: CURRENT_USER,
  versions: INITIAL_VERSIONS,
  targets: INITIAL_TARGETS,
  approvals: INITIAL_APPROVALS,
  flows: INITIAL_FLOWS,
  audits: INITIAL_AUDITS,
  sequence: 1049,
});

export const useReleaseState = store.use;

/* ---------- 读取 ---------- */

/** 刚新建、还没有版本记录的智能体，按当前配置补一个 v1.0。 */
function versionsOf(versions: AgentVersion[], agent: AgentRecord, detail?: AgentDetail): AgentVersion[] {
  const own = versions.filter((item) => item.agentId === agent.id);
  if (own.length > 0) return own;
  return [
    {
      id: `${agent.id}@v1.0`,
      agentId: agent.id,
      version: "v1.0",
      note: "首个版本。",
      status: agent.publish === "published" ? "online" : "draft",
      createdBy: agent.owner,
      createdAt: agent.updatedAt,
      releasedAt: agent.publish === "published" ? agent.updatedAt : undefined,
      config: configFromDetail(detail),
    },
  ];
}

export interface AgentRelease {
  agent: AgentRecord;
  versions: AgentVersion[];
  online?: AgentVersion;
  canary?: AgentVersion;
  reviewing?: AgentVersion;
  target?: ReleaseTarget;
  /** 这个智能体还没处理完的发布或范围变更 */
  pending?: ApprovalRequest;
}

export function buildRelease(state: ReleaseState, agent: AgentRecord, detail?: AgentDetail): AgentRelease {
  const versions = versionsOf(state.versions, agent, detail);
  const online = versions.find((item) => item.status === "online");
  return {
    agent,
    versions,
    online,
    canary: versions.find((item) => item.status === "canary"),
    reviewing: versions.find((item) => item.status === "reviewing"),
    target: online ? (state.targets[agent.id] ?? DEFAULT_TARGET) : undefined,
    pending: state.approvals.find(
      (item) => item.status === "pending" && item.effect && "agentId" in item.effect && item.effect.agentId === agent.id
    ),
  };
}

export const DEFAULT_TARGET: ReleaseTarget = { channels: ["plaza"], scope: PUBLIC_SCOPE };

export function useAgentReleases(agents: AgentRecord[]) {
  const state = useReleaseState();
  const details = useAgentDetails();
  return useMemo(() => agents.map((agent) => buildRelease(state, agent, details[agent.id])), [state, agents, details]);
}

export function currentStepIndex(approval: ApprovalRequest) {
  return approval.status === "pending" ? approval.steps.findIndex((step) => !step.decision) : -1;
}

/** 轮到这个人处理，而且不是自己提交的。 */
export function canDecide(approval: ApprovalRequest, person: string) {
  const step = approval.steps[currentStepIndex(approval)];
  return Boolean(step) && approval.applicant !== person && step.approvers.includes(person);
}

export function channelText(target: ReleaseTarget) {
  return RELEASE_CHANNELS.filter((item) => target.channels.includes(item.value))
    .map((item) => item.label)
    .join("、");
}

export function scopeText({ scope }: ReleaseTarget) {
  return scope.type === "member" ? scope.members.join("、") : publishScopeText(scope);
}

function isWiderScope(before: ReleaseScope, after: ReleaseScope) {
  if (before.type === "public") return false;
  if (before.type === "org" && after.type === "org") {
    const covered = coveredOrgIds(before);
    return [...coveredOrgIds(after)].some((id) => !covered.has(id));
  }
  if (before.type === "member" && after.type === "member") {
    return after.members.some((name) => !before.members.includes(name));
  }
  // 公开一定更宽；组织和成员之间没法直接比较，按扩大处理。
  return true;
}

/** 新增渠道，或让更多人能用，都算扩大，需要审批；收窄直接生效。 */
export function isWiderTarget(before: ReleaseTarget, after: ReleaseTarget) {
  if (after.channels.some((channel) => !before.channels.includes(channel))) return true;
  return isWiderScope(before.scope, after.scope);
}

/* ---------- 内部写入 ---------- */

type AuditInput = Omit<AuditRecord, "id" | "time" | "ip" | "user" | "source" | "result"> &
  Partial<Pick<AuditRecord, "user" | "source" | "result">>;

function withAudit(state: ReleaseState, input: AuditInput): ReleaseState {
  const user = input.user ?? state.identity;
  const record: AuditRecord = {
    result: "success",
    source: user === SYSTEM_USER ? "系统" : "控制台",
    ...input,
    id: `LOG-${state.audits.length + 1}`,
    time: currentTimestamp(),
    user,
    ip: personIp(user),
  };
  return { ...state, audits: [record, ...state.audits] };
}

/** 第一次操作时，把补出来的 v1.0 存下来。 */
function materialize(state: ReleaseState, { agent, versions }: AgentRelease): ReleaseState {
  if (state.versions.some((item) => item.agentId === agent.id)) return state;
  return { ...state, versions: [...versions, ...state.versions] };
}

function patchVersions(
  state: ReleaseState,
  agentId: string,
  change: (version: AgentVersion) => Partial<AgentVersion> | undefined
): ReleaseState {
  return {
    ...state,
    versions: state.versions.map((item) => (item.agentId === agentId ? { ...item, ...change(item) } : item)),
  };
}

const NO_CANARY = { canaryPercent: undefined, canaryTarget: undefined };

/** 让某个版本成为线上版本，原来的线上和灰度版本退为历史。 */
function putOnline(state: ReleaseState, agentId: string, version: string, target?: ReleaseTarget): ReleaseState {
  const next = patchVersions(state, agentId, (item) => {
    if (item.version === version) return { status: "online", releasedAt: currentTimestamp(), ...NO_CANARY };
    return item.status === "online" || item.status === "canary" ? { status: "history", ...NO_CANARY } : undefined;
  });
  return target ? { ...next, targets: { ...next.targets, [agentId]: target } } : next;
}

function onlineVersion(state: ReleaseState, agentId: string) {
  return state.versions.find((item) => item.agentId === agentId && item.status === "online")?.version;
}

function targetChanges(before: ReleaseTarget | undefined, after: ReleaseTarget) {
  return [
    { label: "发布渠道", before: before ? channelText(before) : "无", after: channelText(after) },
    { label: "上架范围", before: before ? scopeText(before) : "无", after: scopeText(after) },
  ].filter((item) => item.before !== item.after);
}

/** 智能体列表、广场里的发布状态跟着这里走。 */
function syncAgent(agentId: string) {
  const own = store.get().versions.filter((item) => item.agentId === agentId);
  const has = (...statuses: AgentVersion["status"][]) => own.some((item) => statuses.includes(item.status));
  updateAgent(agentId, {
    publish: has("online", "canary") ? "published" : has("reviewing") ? "pending" : "draft",
    updatedAt: currentTimestamp(),
    updatedBy: store.get().identity,
  });
}

/** 知识广场的使用申请处理完后，更新资源在本空间的状态。 */
function syncKnowledge({ effect, status }: ApprovalRequest) {
  if (effect?.kind !== "knowledge") return;
  if (status === "approved") addKnowledgeToSpace(effect.itemId);
  else if (status !== "pending") clearKnowledgeUsage(effect.itemId);
}

function runEffect(state: ReleaseState, approval: ApprovalRequest): ReleaseState {
  const { effect } = approval;
  if (!effect || effect.kind === "image" || effect.kind === "knowledge") return state;
  const trigger = approval.steps.length > 0 ? "审批通过后" : "没有开启审批，提交后";
  if (effect.kind === "target") {
    const changes = targetChanges(state.targets[effect.agentId], effect.target);
    return withAudit(
      { ...state, targets: { ...state.targets, [effect.agentId]: effect.target } },
      { user: SYSTEM_USER, category: "permission", action: "修改上架范围", object: approval.subject, agentId: effect.agentId, detail: `${trigger}自动生效。`, changes, approvalId: approval.id }
    );
  }
  const { agentId, version, target, canaryPercent } = effect;
  // 审批期间线上版本被下架了，就没有可以对比的版本，直接全量。
  if (canaryPercent && onlineVersion(state, agentId)) {
    return withAudit(
      patchVersions(state, agentId, (item) =>
        item.version === version
          ? { status: "canary", releasedAt: currentTimestamp(), canaryPercent, canaryTarget: target }
          : undefined
      ),
      { user: SYSTEM_USER, category: "release", action: "开始灰度", object: `${approval.subject} ${version}`, agentId, detail: `${trigger}自动执行，${canaryPercent}% 的新会话使用 ${version}。`, approvalId: approval.id }
    );
  }
  const before = onlineVersion(state, agentId);
  return withAudit(putOnline(state, agentId, version, target), {
    user: SYSTEM_USER,
    category: "release",
    action: "全量发布",
    object: `${approval.subject} ${version}`,
    agentId,
    detail: before ? `${trigger}自动执行，替换线上的 ${before}。` : `${trigger}自动执行，首次上线。`,
    changes: [{ label: "线上版本", before: before ?? "无", after: version }],
    approvalId: approval.id,
  });
}

/** 发布申请没通过时，版本回到可以修改或重新提交的状态。 */
function releaseVersion(state: ReleaseState, effect: ApprovalEffect | undefined, status: "rejected" | "draft"): ReleaseState {
  if (effect?.kind !== "release") return state;
  return patchVersions(state, effect.agentId, (item) =>
    item.version === effect.version && item.status === "reviewing"
      ? { status }
      : undefined
  );
}

export interface ApprovalInput {
  type: ApprovalType;
  title: string;
  subject: string;
  agentId?: string;
  reason: string;
  fields: LabeledValue[];
  effect?: ApprovalEffect;
  /** 不传就是当前操作人 */
  applicant?: string;
}

function withApproval(state: ReleaseState, input: ApprovalInput): { state: ReleaseState; approval: ApprovalRequest } {
  const flow = state.flows[input.type];
  const now = currentTimestamp();
  const sequence = state.sequence + 1;
  const approval: ApprovalRequest = {
    ...input,
    id: `SP-${sequence}`,
    applicant: input.applicant ?? state.identity,
    createdAt: now,
    steps: flow.enabled ? flow.steps.map((step) => ({ ...step })) : [],
    status: flow.enabled ? "pending" : "approved",
    finishedAt: flow.enabled ? undefined : now,
  };
  let next: ReleaseState = { ...state, sequence, approvals: [approval, ...state.approvals] };
  next = withAudit(next, {
    user: approval.applicant,
    category: input.type === "release" ? "release" : "approval",
    action: input.type === "release" ? "提交发布" : "提交申请",
    object: input.title,
    agentId: input.agentId,
    detail: flow.enabled ? input.reason : `${input.reason}（${APPROVAL_TYPE_LABEL[input.type]}没有开启审批，自动通过）`,
    approvalId: approval.id,
  });
  return { state: flow.enabled ? next : runEffect(next, approval), approval };
}

/* ---------- 操作 ---------- */

export function setIdentity(identity: string) {
  store.set((state) => ({ ...state, identity }));
}

/** 其他模块要留审计记录时调用。 */
export function logAudit(input: AuditInput) {
  store.set((state) => withAudit(state, input));
}

/** 其他模块要发起审批时调用。 */
export function submitApproval(input: ApprovalInput): ApprovalRequest {
  const result = withApproval(store.get(), input);
  store.set(() => result.state);
  syncKnowledge(result.approval);
  return result.approval;
}

function nextVersionName(versions: AgentVersion[]) {
  const numbers = versions.map((item) => item.version.replace(/^v/, "").split(".").map(Number));
  const [major, minor] = numbers.reduce((top, item) => (item[0] > top[0] || (item[0] === top[0] && item[1] > top[1]) ? item : top));
  return `v${major}.${minor + 1}`;
}

/** 把当前配置存成新版本。 */
export function createVersion(release: AgentRelease, note: string, config: LabeledValue[]) {
  const { agent, versions: own } = release;
  store.set((current) => {
    const state = materialize(current, release);
    const version = nextVersionName(own);
    const created: AgentVersion = {
      id: `${agent.id}@${version}`,
      agentId: agent.id,
      version,
      note,
      status: "draft",
      createdBy: state.identity,
      createdAt: currentTimestamp(),
      config: config.length > 0 ? config : own[0].config,
    };
    return withAudit(
      { ...state, versions: [created, ...state.versions] },
      { category: "agent", action: "生成版本", object: `${agent.name} ${version}`, agentId: agent.id, detail: note }
    );
  });
}

export function submitRelease(
  release: AgentRelease,
  input: { version: string; target: ReleaseTarget; canaryPercent?: number; reason: string; evaluation: string }
): ApprovalRequest {
  const { agent } = release;
  const { version, target, canaryPercent, reason, evaluation } = input;
  const ready = patchVersions(materialize(store.get(), release), agent.id, (item) =>
    item.version === version ? { status: "reviewing" } : undefined
  );
  const result = withApproval(ready, {
    type: "release",
    title: `${canaryPercent ? "灰度发布" : "发布"} ${agent.name} ${version}`,
    subject: agent.name,
    agentId: agent.id,
    reason,
    fields: [
      { label: "版本", value: version },
      { label: "发布渠道", value: channelText(target) },
      { label: "上架范围", value: scopeText(target) },
      { label: "上线方式", value: canaryPercent ? `灰度发布，先给 ${canaryPercent}% 的新会话` : "全量发布" },
      { label: "评测结果", value: evaluation },
    ],
    effect: { kind: "release", agentId: agent.id, version, target, canaryPercent },
  });
  store.set(() => result.state);
  syncAgent(agent.id);
  return result.approval;
}

export function setCanaryPercent(agent: AgentRecord, version: AgentVersion, percent: number) {
  store.set((state) =>
    withAudit(
      patchVersions(state, agent.id, (item) => (item.version === version.version ? { canaryPercent: percent } : undefined)),
      {
        category: "release",
        action: "调整灰度",
        object: `${agent.name} ${version.version}`,
        agentId: agent.id,
        detail: "只影响之后的新会话。",
        changes: [{ label: "灰度比例", before: `${version.canaryPercent}%`, after: `${percent}%` }],
      }
    )
  );
}

export function promoteCanary(agent: AgentRecord, version: AgentVersion) {
  store.set((state) => {
    const before = onlineVersion(state, agent.id);
    return withAudit(putOnline(state, agent.id, version.version, version.canaryTarget), {
      category: "release",
      action: "全量发布",
      object: `${agent.name} ${version.version}`,
      agentId: agent.id,
      detail: "灰度结束，全部新会话使用这个版本。",
      changes: [
        { label: "线上版本", before: before ?? "无", after: version.version },
        ...(version.canaryTarget ? targetChanges(state.targets[agent.id], version.canaryTarget) : []),
      ],
    });
  });
  syncAgent(agent.id);
}

/** 终止后版本回到未发布，修好可以再次提交。 */
export function stopCanary(agent: AgentRecord, version: AgentVersion, reason: string) {
  store.set((state) =>
    withAudit(
      patchVersions(state, agent.id, (item) =>
        item.version === version.version ? { status: "draft", ...NO_CANARY } : undefined
      ),
      { category: "release", action: "终止灰度", object: `${agent.name} ${version.version}`, agentId: agent.id, detail: reason }
    )
  );
  syncAgent(agent.id);
}

export function rollback(agent: AgentRecord, version: string, reason: string) {
  store.set((state) => {
    const before = onlineVersion(state, agent.id);
    return withAudit(putOnline(state, agent.id, version), {
      category: "release",
      action: "回滚",
      object: agent.name,
      agentId: agent.id,
      detail: reason,
      changes: [{ label: "线上版本", before: before ?? "无", after: version }],
    });
  });
  syncAgent(agent.id);
}

/** 下架后所有渠道停止服务。还在审批的发布不受影响。 */
export function takeDown(release: AgentRelease, reason: string) {
  const { agent } = release;
  store.set((current) => {
    const state = materialize(current, release);
    const before = onlineVersion(state, agent.id);
    const next = patchVersions(state, agent.id, (item) =>
      item.status === "online" || item.status === "canary" ? { status: "history", ...NO_CANARY } : undefined
    );
    return withAudit(next, {
      category: "release",
      action: "下架",
      object: agent.name,
      agentId: agent.id,
      detail: reason,
      changes: [{ label: "线上版本", before: before ?? "无", after: "无" }],
    });
  });
  syncAgent(agent.id);
}

/** 改线上版本的渠道和上架范围。扩大时返回新建的审批，收窄时直接生效。 */
export function changeTarget(release: AgentRelease, target: ReleaseTarget, reason: string): ApprovalRequest | undefined {
  const { agent } = release;
  const state = materialize(store.get(), release);
  const before = state.targets[agent.id] ?? DEFAULT_TARGET;
  const changes = targetChanges(before, target);
  if (!isWiderTarget(before, target)) {
    store.set(() =>
      withAudit(
        { ...state, targets: { ...state.targets, [agent.id]: target } },
        { category: "permission", action: "修改上架范围", object: agent.name, agentId: agent.id, detail: reason, changes }
      )
    );
    return undefined;
  }
  const result = withApproval(
    { ...state, targets: { ...state.targets, [agent.id]: before } },
    {
      type: "permission",
      title: `扩大 ${agent.name} 的上架范围`,
      subject: agent.name,
      agentId: agent.id,
      reason,
      fields: changes.map((item) => ({ label: item.label, value: `${item.before} → ${item.after}` })),
      effect: { kind: "target", agentId: agent.id, target },
    }
  );
  store.set(() => result.state);
  return result.approval;
}

export function decideApproval(id: string, decision: "approved" | "rejected", comment: string) {
  let finished: ApprovalRequest | undefined;
  store.set((state) => {
    const approval = state.approvals.find((item) => item.id === id);
    if (!approval || !canDecide(approval, state.identity)) return state;
    const index = currentStepIndex(approval);
    const at = currentTimestamp();
    const steps: ApprovalStep[] = approval.steps.map((step, i) =>
      i === index ? { ...step, decision, by: state.identity, at, comment: comment || undefined } : step
    );
    const done = decision === "rejected" || index === steps.length - 1;
    const updated: ApprovalRequest = { ...approval, steps, ...(done ? { status: decision, finishedAt: at } : {}) };
    if (done) finished = updated;

    let next = withAudit(
      { ...state, approvals: state.approvals.map((item) => (item.id === id ? updated : item)) },
      {
        category: "approval",
        action: decision === "approved" ? "通过审批" : "驳回审批",
        object: approval.title,
        agentId: approval.agentId,
        detail: `${steps[index].name}${decision === "approved" ? "通过" : "驳回"}${comment ? `：${comment}` : "。"}`,
        approvalId: id,
      }
    );
    if (done) next = decision === "approved" ? runEffect(next, updated) : releaseVersion(next, approval.effect, "rejected");
    return next;
  });
  if (finished?.effect?.kind === "release") syncAgent(finished.effect.agentId);
  if (finished) syncKnowledge(finished);
  return finished;
}

export function withdrawApproval(id: string) {
  const approval = store.get().approvals.find((item) => item.id === id);
  if (!approval || approval.status !== "pending") return;
  store.set((state) =>
    withAudit(
      releaseVersion(
        {
          ...state,
          approvals: state.approvals.map((item) =>
            item.id === id ? { ...item, status: "withdrawn", finishedAt: currentTimestamp() } : item
          ),
        },
        approval.effect,
        "draft"
      ),
      { category: "approval", action: "撤回申请", object: approval.title, agentId: approval.agentId, detail: "申请人撤回。", approvalId: id }
    )
  );
  if (approval.effect?.kind === "release") syncAgent(approval.effect.agentId);
  syncKnowledge({ ...approval, status: "withdrawn" });
}

/** 只影响之后提交的申请，进行中的按提交时的流程走完。 */
export function saveFlow(type: ApprovalType, flow: ApprovalFlow) {
  const describe = (item: ApprovalFlow) =>
    item.enabled ? item.steps.map((step) => `${step.name}（${step.approvers.join("、")}）`).join(" → ") : "不需要审批";
  store.set((state) =>
    withAudit(
      { ...state, flows: { ...state.flows, [type]: flow } },
      {
        category: "approval",
        action: "修改审批流程",
        object: `${APPROVAL_TYPE_LABEL[type]}审批`,
        detail: "只影响之后提交的申请。",
        changes: [{ label: "审批流程", before: describe(state.flows[type]), after: describe(flow) }],
      }
    )
  );
}
