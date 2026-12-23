"use client";

import { CURRENT_USER, currentTimestamp } from "@/lib/agentos/agent-store";
import { createBrowserStore } from "@/lib/agentos/browser-store";
import type { SecurityLevel } from "@/lib/security-level";

/* ---------- 数据访问 ---------- */

export type DataAccessAction = "allow" | "approve" | "deny";

export const DATA_ACCESS_ACTIONS: { value: DataAccessAction; label: string }[] = [
  { value: "allow", label: "直接访问" },
  { value: "approve", label: "审批后访问" },
  { value: "deny", label: "禁止访问" },
];

export const DATA_ACCESS_ACTION_LABEL = Object.fromEntries(
  DATA_ACCESS_ACTIONS.map((item) => [item.value, item.label])
) as Record<DataAccessAction, string>;

export interface DataLevelRule {
  level: SecurityLevel;
  read: DataAccessAction;
  write: DataAccessAction;
  /** 能不能把内容发给平台外的模型 */
  externalModel: boolean;
  /** 单独放行的智能体，不受上面两项限制 */
  exemptAgentIds: string[];
}

export type FieldMaskMode = "mask" | "remove" | "plain";

export const FIELD_MASK_MODES: { value: FieldMaskMode; label: string; description: string }[] = [
  { value: "mask", label: "打码", description: "保留首尾几位，中间用 * 代替" },
  { value: "remove", label: "不返回", description: "查询结果里去掉这个字段" },
  { value: "plain", label: "原样返回", description: "不处理，只留访问记录" },
];

export const FIELD_MASK_LABEL = Object.fromEntries(
  FIELD_MASK_MODES.map((item) => [item.value, item.label])
) as Record<FieldMaskMode, string>;

export interface SensitiveFieldRule {
  id: string;
  name: string;
  /** 按字段名识别，多个用逗号分开 */
  fieldNames: string;
  mode: FieldMaskMode;
  sample: string;
  enabled: boolean;
}

/* ---------- 文件传输 ---------- */

export type TransferDirection = "upload" | "download" | "outbound";
export type TransferHitAction = "block" | "approve" | "mask";

export const TRANSFER_DIRECTIONS: { value: TransferDirection; label: string; description: string }[] = [
  { value: "upload", label: "上传", description: "使用人把文件交给智能体" },
  { value: "download", label: "下载", description: "使用人取走智能体生成的文件" },
  { value: "outbound", label: "外发", description: "智能体把文件发到平台外，如邮件、网盘" },
];

export function transferDirectionLabel(direction: TransferDirection) {
  return TRANSFER_DIRECTIONS.find((item) => item.value === direction)?.label ?? direction;
}

export const TRANSFER_HIT_ACTIONS: { value: TransferHitAction; label: string }[] = [
  { value: "block", label: "拦截" },
  { value: "approve", label: "转人工审批" },
  { value: "mask", label: "打码后放行" },
];

export const TRANSFER_HIT_LABEL = Object.fromEntries(
  TRANSFER_HIT_ACTIONS.map((item) => [item.value, item.label])
) as Record<TransferHitAction, string>;

export const FILE_TYPE_GROUPS = [
  { value: "document", label: "文档（docx、pdf、md、txt）" },
  { value: "sheet", label: "表格（xlsx、csv）" },
  { value: "slide", label: "演示文稿（pptx）" },
  { value: "image", label: "图片（png、jpg、svg）" },
  { value: "media", label: "音视频（mp3、mp4、wav）" },
  { value: "code", label: "代码（py、js、sql、json）" },
  { value: "archive", label: "压缩包（zip、tar.gz）" },
] as const;

export function fileTypeShortLabel(value: string) {
  return FILE_TYPE_GROUPS.find((item) => item.value === value)?.label.split("（")[0] ?? value;
}

export interface TransferRule {
  direction: TransferDirection;
  enabled: boolean;
  fileTypes: string[];
  maxFileMb: number;
  dailyLimitMb: number;
  /** 传输前检查内容里有没有敏感信息 */
  inspect: boolean;
  hitAction: TransferHitAction;
  /** 只有外发用：能发到哪些域名 */
  allowedTargets: string[];
}

export type TransferResult = "passed" | "masked" | "pending" | "blocked";

export const TRANSFER_RESULT_LABEL: Record<TransferResult, string> = {
  passed: "已放行",
  masked: "打码后放行",
  pending: "等待审批",
  blocked: "已拦截",
};

export interface TransferRecord {
  id: string;
  fileName: string;
  sizeMb: number;
  direction: TransferDirection;
  user: string;
  agentName: string;
  target?: string;
  result: TransferResult;
  reason?: string;
  time: string;
}

export const TRANSFER_RECORDS: TransferRecord[] = [
  { id: "tr-1", fileName: "供应商报价汇总.xlsx", sizeMb: 2.4, direction: "outbound", user: "Rowan", agentName: "供应商询价 Agent", target: "supplier.example.com", result: "passed", time: "2026-12-23 09:48" },
  { id: "tr-2", fileName: "客户联系人名单.csv", sizeMb: 0.8, direction: "outbound", user: "雷艳艳", agentName: "办公助理 Claw", target: "mail.example.com", result: "pending", reason: "含 126 个手机号", time: "2026-12-23 09:31" },
  { id: "tr-3", fileName: "投标文件正文.pdf", sizeMb: 18.6, direction: "upload", user: "赵士杰", agentName: "标书审查 Agent", result: "passed", time: "2026-12-23 09:20" },
  { id: "tr-4", fileName: "员工信息表.xlsx", sizeMb: 1.1, direction: "download", user: "孙佳怡", agentName: "办公助理 Claw", result: "masked", reason: "身份证号、手机号已打码", time: "2026-12-23 08:55" },
  { id: "tr-5", fileName: "部署脚本.tar.gz", sizeMb: 64, direction: "upload", user: "周天野", agentName: "部署助手", result: "blocked", reason: "不允许上传压缩包", time: "2026-12-22 18:12" },
  { id: "tr-6", fileName: "季度财务报表.xlsx", sizeMb: 3.2, direction: "outbound", user: "赵士杰", agentName: "风控审核 Claw", target: "pan.example.net", result: "blocked", reason: "目标不在允许名单里", time: "2026-12-22 16:40" },
  { id: "tr-7", fileName: "实验数据.csv", sizeMb: 42, direction: "upload", user: "雷艳艳", agentName: "科研 Claw", result: "passed", time: "2026-12-22 15:03" },
  { id: "tr-8", fileName: "版本评审纪要.docx", sizeMb: 0.4, direction: "download", user: "周天野", agentName: "研发生命周期 Claw", result: "passed", time: "2026-12-22 11:26" },
];

/* ---------- 高风险动作审批 ---------- */

export type RiskLevel = "high" | "critical";
export const RISK_LEVEL_LABEL: Record<RiskLevel, string> = { high: "高", critical: "极高" };

export type ApproverType = "owner" | "admin" | "member";
export const APPROVER_TYPES: { value: ApproverType; label: string }[] = [
  { value: "owner", label: "智能体负责人" },
  { value: "admin", label: "空间管理员" },
  { value: "member", label: "指定人员" },
];

export type ApprovalTimeoutAction = "reject" | "escalate";
export const TIMEOUT_ACTIONS: { value: ApprovalTimeoutAction; label: string }[] = [
  { value: "reject", label: "自动拒绝" },
  { value: "escalate", label: "转给空间管理员" },
];

export const TIMEOUT_ACTION_LABEL = Object.fromEntries(
  TIMEOUT_ACTIONS.map((item) => [item.value, item.label])
) as Record<ApprovalTimeoutAction, string>;

export interface ApprovalRule {
  id: string;
  name: string;
  /** 什么情况下要审批 */
  condition: string;
  risk: RiskLevel;
  approverType: ApproverType;
  approvers: string[];
  /** 指定多人时，是否要全部同意 */
  requireAll: boolean;
  timeoutMinutes: number;
  onTimeout: ApprovalTimeoutAction;
  builtin: boolean;
  enabled: boolean;
}

export type ApprovalRequestStatus = "pending" | "approved" | "rejected" | "timeout";

export const APPROVAL_REQUEST_STATUS_LABEL: Record<ApprovalRequestStatus, string> = {
  pending: "待处理",
  approved: "已同意",
  rejected: "已拒绝",
  timeout: "超时拒绝",
};

export interface ApprovalRequest {
  id: string;
  ruleName: string;
  agentName: string;
  requester: string;
  /** 智能体打算做什么 */
  action: string;
  detail: string;
  risk: RiskLevel;
  status: ApprovalRequestStatus;
  createdAt: string;
  handler?: string;
  handledAt?: string;
  comment?: string;
}

interface SecurityControlsState {
  levels: DataLevelRule[];
  fields: SensitiveFieldRule[];
  maxRows: number;
  transfers: TransferRule[];
  approvalRules: ApprovalRule[];
  approvalRequests: ApprovalRequest[];
}

const INITIAL: SecurityControlsState = {
  levels: [
    { level: "公开", read: "allow", write: "allow", externalModel: true, exemptAgentIds: [] },
    { level: "内部", read: "allow", write: "approve", externalModel: true, exemptAgentIds: ["claw-office-assist"] },
    { level: "秘密", read: "approve", write: "approve", externalModel: false, exemptAgentIds: ["claw-risk-review", "hosted-tender"] },
    { level: "机密", read: "approve", write: "deny", externalModel: false, exemptAgentIds: [] },
    { level: "绝密", read: "deny", write: "deny", externalModel: false, exemptAgentIds: [] },
  ],
  fields: [
    { id: "field-phone", name: "手机号", fieldNames: "phone, mobile, tel", mode: "mask", sample: "138****6021", enabled: true },
    { id: "field-id", name: "身份证号", fieldNames: "id_card, id_no", mode: "mask", sample: "3201**********1234", enabled: true },
    { id: "field-bank", name: "银行卡号", fieldNames: "bank_card, card_no", mode: "remove", sample: "—", enabled: true },
    { id: "field-salary", name: "薪资", fieldNames: "salary, bonus", mode: "remove", sample: "—", enabled: true },
    { id: "field-mail", name: "邮箱", fieldNames: "email, mail", mode: "plain", sample: "zhou@example.com", enabled: false },
  ],
  maxRows: 1000,
  transfers: [
    { direction: "upload", enabled: true, fileTypes: ["document", "sheet", "slide", "image", "code"], maxFileMb: 50, dailyLimitMb: 500, inspect: true, hitAction: "mask", allowedTargets: [] },
    { direction: "download", enabled: true, fileTypes: ["document", "sheet", "slide", "image", "code", "archive"], maxFileMb: 100, dailyLimitMb: 1000, inspect: true, hitAction: "mask", allowedTargets: [] },
    { direction: "outbound", enabled: true, fileTypes: ["document", "sheet"], maxFileMb: 20, dailyLimitMb: 100, inspect: true, hitAction: "approve", allowedTargets: ["supplier.example.com", "mail.example.com"] },
  ],
  approvalRules: [
    { id: "risk-mail", name: "对外发送邮件或消息", condition: "收件人不在本组织", risk: "high", approverType: "owner", approvers: [], requireAll: false, timeoutMinutes: 60, onTimeout: "reject", builtin: true, enabled: true },
    { id: "risk-delete", name: "批量删除数据", condition: "一次删除超过 100 条记录或 20 个文件", risk: "critical", approverType: "admin", approvers: [], requireAll: false, timeoutMinutes: 30, onTimeout: "reject", builtin: true, enabled: true },
    { id: "risk-db", name: "修改业务数据库", condition: "执行新增、更新或结构变更语句", risk: "critical", approverType: "member", approvers: ["邸若楠", "周天野"], requireAll: true, timeoutMinutes: 30, onTimeout: "reject", builtin: true, enabled: true },
    { id: "risk-deploy", name: "执行部署或重启服务", condition: "目标是生产环境", risk: "critical", approverType: "member", approvers: ["邸若楠"], requireAll: false, timeoutMinutes: 15, onTimeout: "escalate", builtin: true, enabled: true },
    { id: "risk-payment", name: "提交付款或报销", condition: "单笔金额超过 5000 元", risk: "critical", approverType: "member", approvers: ["赵士杰"], requireAll: false, timeoutMinutes: 240, onTimeout: "escalate", builtin: true, enabled: true },
    { id: "risk-share", name: "创建公开分享链接", condition: "链接不需要登录就能打开", risk: "high", approverType: "owner", approvers: [], requireAll: false, timeoutMinutes: 60, onTimeout: "reject", builtin: true, enabled: false },
    { id: "risk-inquiry", name: "向供应商发起询价", condition: "一次询价超过 5 家供应商", risk: "high", approverType: "member", approvers: ["Rowan"], requireAll: false, timeoutMinutes: 120, onTimeout: "reject", builtin: false, enabled: true },
  ],
  approvalRequests: [
    { id: "req-1", ruleName: "执行部署或重启服务", agentName: "部署助手", requester: "周天野", action: "重启生产环境的工单服务", detail: "systemctl restart ticket-service（build-server-02）", risk: "critical", status: "pending", createdAt: "2026-12-23 09:52" },
    { id: "req-2", ruleName: "对外发送邮件或消息", agentName: "办公助理 Claw", requester: "雷艳艳", action: "给 3 位客户发送会议纪要", detail: "收件人：3 个外部邮箱；附件：版本评审纪要.docx", risk: "high", status: "pending", createdAt: "2026-12-23 09:34" },
    { id: "req-3", ruleName: "修改业务数据库", agentName: "运维值守 Claw", requester: "邸若楠", action: "把 12 张工单改成已关闭", detail: "UPDATE tickets SET status = 'closed' WHERE …（运维工单库，12 行）", risk: "critical", status: "approved", createdAt: "2026-12-23 08:40", handler: "邸若楠、周天野", handledAt: "2026-12-23 08:46" },
    { id: "req-4", ruleName: "向供应商发起询价", agentName: "供应商询价 Agent", requester: "Rowan", action: "向 8 家供应商询价", detail: "物料：服务器内存条 200 根", risk: "high", status: "approved", createdAt: "2026-12-22 16:18", handler: "Rowan", handledAt: "2026-12-22 16:25" },
    { id: "req-5", ruleName: "批量删除数据", agentName: "运维值守 Claw", requester: "邸若楠", action: "清理 90 天前的告警记录", detail: "DELETE FROM alerts …（运维工单库，4210 行）", risk: "critical", status: "rejected", createdAt: "2026-12-22 14:02", handler: "Rowan", handledAt: "2026-12-22 14:10", comment: "先归档再删除" },
    { id: "req-6", ruleName: "提交付款或报销", agentName: "办公助理 Claw", requester: "孙佳怡", action: "提交会议场地报销", detail: "金额 6800 元", risk: "critical", status: "timeout", createdAt: "2026-12-21 17:30", handledAt: "2026-12-21 21:30" },
  ],
};

const store = createBrowserStore<SecurityControlsState>("agentos.security-controls.v1", INITIAL);

export const useSecurityControls = store.use;

export function saveDataLevelRule(rule: DataLevelRule) {
  store.set((state) => ({ ...state, levels: state.levels.map((item) => (item.level === rule.level ? rule : item)) }));
}

export function saveMaxRows(maxRows: number) {
  store.set((state) => ({ ...state, maxRows }));
}

const MASK_SAMPLE: Record<FieldMaskMode, string> = { mask: "ab****yz", remove: "—", plain: "原值" };

export function saveSensitiveField(input: Pick<SensitiveFieldRule, "name" | "fieldNames" | "mode">, id?: string) {
  store.set((state) => ({
    ...state,
    fields: id
      ? state.fields.map((item) =>
          item.id === id
            ? { ...item, ...input, sample: item.mode === input.mode ? item.sample : MASK_SAMPLE[input.mode] }
            : item
        )
      : [...state.fields, { ...input, id: `field-${Date.now()}`, sample: MASK_SAMPLE[input.mode], enabled: true }],
  }));
}

export function setSensitiveFieldEnabled(id: string, enabled: boolean) {
  store.set((state) => ({ ...state, fields: state.fields.map((item) => (item.id === id ? { ...item, enabled } : item)) }));
}

export function deleteSensitiveField(id: string) {
  store.set((state) => ({ ...state, fields: state.fields.filter((item) => item.id !== id) }));
}

export function saveTransferRule(rule: TransferRule) {
  store.set((state) => ({
    ...state,
    transfers: state.transfers.map((item) => (item.direction === rule.direction ? rule : item)),
  }));
}

export type ApprovalRuleInput = Omit<ApprovalRule, "id" | "builtin" | "enabled">;

export function saveApprovalRule(input: ApprovalRuleInput, id?: string) {
  store.set((state) => ({
    ...state,
    approvalRules: id
      ? state.approvalRules.map((rule) => (rule.id === id ? { ...rule, ...input } : rule))
      : [...state.approvalRules, { ...input, id: `risk-${Date.now()}`, builtin: false, enabled: true }],
  }));
}

export function setApprovalRuleEnabled(id: string, enabled: boolean) {
  store.set((state) => ({
    ...state,
    approvalRules: state.approvalRules.map((rule) => (rule.id === id ? { ...rule, enabled } : rule)),
  }));
}

export function deleteApprovalRule(id: string) {
  store.set((state) => ({ ...state, approvalRules: state.approvalRules.filter((rule) => rule.id !== id) }));
}

export function handleApprovalRequest(id: string, status: "approved" | "rejected", comment?: string) {
  store.set((state) => ({
    ...state,
    approvalRequests: state.approvalRequests.map((request) =>
      request.id === id
        ? { ...request, status, comment: comment || undefined, handler: CURRENT_USER, handledAt: currentTimestamp() }
        : request
    ),
  }));
}
