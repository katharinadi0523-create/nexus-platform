import { agentDetails } from "@/lib/mock/agentos/agent-details";
import { findAgent } from "@/lib/mock/agentos/agents";

/* ---------- 人员 ---------- */

export interface SpacePerson {
  name: string;
  role: string;
}

/** 本空间参与发布和审批的人。组织和账号仍在基础管控里维护。 */
export const SPACE_PEOPLE: SpacePerson[] = [
  { name: "邸若楠", role: "空间管理员" },
  { name: "孙佳怡", role: "空间管理员" },
  { name: "赵士杰", role: "安全审计员" },
  { name: "刘浩然", role: "安全审计员" },
  { name: "周天野", role: "智能体开发者" },
  { name: "Rowan", role: "智能体开发者" },
  { name: "雷艳艳", role: "运营人员" },
  { name: "陈雨桐", role: "使用者" },
];

export const DEPARTMENTS = ["研发中心", "运维中心", "综合办公室", "采购部", "客服中心", "财务部"];

/* ---------- 版本和发布 ---------- */

export type VersionStatus = "draft" | "reviewing" | "rejected" | "canary" | "online" | "history";
export type ReleaseChannel = "plaza" | "api" | "web" | "im";
export type ScopeType = "all" | "department" | "member";

export const VERSION_STATUS_LABEL: Record<VersionStatus, string> = {
  draft: "未发布",
  reviewing: "审批中",
  rejected: "已驳回",
  canary: "灰度中",
  online: "线上",
  history: "历史版本",
};

export const RELEASE_CHANNELS: { value: ReleaseChannel; label: string; description: string }[] = [
  { value: "plaza", label: "智能体广场", description: "在广场展示，使用端可以直接选用" },
  { value: "api", label: "API 调用", description: "外部系统用访问密钥调用" },
  { value: "web", label: "网页嵌入", description: "以对话窗口嵌入业务系统" },
  { value: "im", label: "企业即时通讯", description: "作为机器人加入企业的聊天工具" },
];

export interface ReleaseScope {
  type: ScopeType;
  /** 部门名或成员名；全空间时为空 */
  values: string[];
}

export interface ReleaseTarget {
  channels: ReleaseChannel[];
  scope: ReleaseScope;
}

export interface LabeledValue {
  label: string;
  value: string;
}

export interface AgentVersion {
  id: string;
  agentId: string;
  version: string;
  note: string;
  status: VersionStatus;
  createdBy: string;
  createdAt: string;
  /** 最近一次上线（含灰度）的时间 */
  releasedAt?: string;
  /** 生成版本时的配置，之后不再变化 */
  config: LabeledValue[];
  /** 灰度期间，新会话里使用这个版本的比例 */
  canaryPercent?: number;
  /** 灰度全量后要生效的渠道和范围 */
  canaryTarget?: ReleaseTarget;
}

/* ---------- 审批 ---------- */

export type ApprovalType = "register" | "access" | "release" | "permission";
export type ApprovalStatus = "pending" | "approved" | "rejected" | "withdrawn";

export const APPROVAL_TYPES: { value: ApprovalType; label: string; description: string }[] = [
  { value: "register", label: "注册", description: "把新的智能体登记到本空间" },
  { value: "access", label: "准入", description: "允许智能体或镜像进入生产环境运行" },
  { value: "release", label: "发布", description: "让某个版本上线给用户使用" },
  { value: "permission", label: "权限变更", description: "扩大智能体能访问的资源或可用范围" },
];

export const APPROVAL_TYPE_LABEL = Object.fromEntries(
  APPROVAL_TYPES.map((item) => [item.value, item.label])
) as Record<ApprovalType, string>;

export const APPROVAL_STATUS_LABEL: Record<ApprovalStatus, string> = {
  pending: "审批中",
  approved: "已通过",
  rejected: "已驳回",
  withdrawn: "已撤回",
};

export interface FlowStep {
  name: string;
  /** 其中一人处理即可 */
  approvers: string[];
}

export interface ApprovalFlow {
  enabled: boolean;
  steps: FlowStep[];
}

export interface ApprovalStep extends FlowStep {
  decision?: "approved" | "rejected";
  by?: string;
  at?: string;
  comment?: string;
}

/** 审批通过后要自动执行的事 */
export type ApprovalEffect =
  | { kind: "release"; agentId: string; version: string; target: ReleaseTarget; canaryPercent?: number }
  | { kind: "target"; agentId: string; target: ReleaseTarget }
  | { kind: "image"; imageId: string }
  | { kind: "knowledge"; itemId: string };

export interface ApprovalRequest {
  id: string;
  type: ApprovalType;
  title: string;
  agentId?: string;
  /** 申请针对的智能体或镜像的名称 */
  subject: string;
  applicant: string;
  createdAt: string;
  reason: string;
  fields: LabeledValue[];
  steps: ApprovalStep[];
  status: ApprovalStatus;
  finishedAt?: string;
  effect?: ApprovalEffect;
}

/* ---------- 审计 ---------- */

export type AuditCategory = "agent" | "release" | "approval" | "permission" | "credential" | "resource" | "system";
export type AuditResult = "success" | "failed" | "denied";

export const AUDIT_CATEGORY_LABEL: Record<AuditCategory, string> = {
  agent: "智能体配置",
  release: "版本发布",
  approval: "审批",
  permission: "权限与范围",
  credential: "凭证与密钥",
  resource: "资源变更",
  system: "登录与系统",
};

export const AUDIT_RESULT_LABEL: Record<AuditResult, string> = {
  success: "成功",
  failed: "失败",
  denied: "被拒绝",
};

export interface AuditChange {
  label: string;
  before: string;
  after: string;
}

export interface AuditRecord {
  id: string;
  time: string;
  user: string;
  ip: string;
  source: "控制台" | "API" | "系统";
  category: AuditCategory;
  action: string;
  /** 被操作的对象 */
  object: string;
  agentId?: string;
  result: AuditResult;
  detail: string;
  changes?: AuditChange[];
  approvalId?: string;
}

/* ---------- 示例数据 ---------- */

const list = (items: string[]) => (items.length > 0 ? items.join("、") : "无");

/** 从智能体当前配置取一份快照。没有详情数据的返回空，由调用方沿用上一版。 */
export function configFromDetail(detail: (typeof agentDetails)[string] | undefined): LabeledValue[] {
  if (!detail) return [];
  if (detail.connection) {
    return [
      { label: "接入协议", value: detail.connection.protocol },
      { label: "接入地址", value: detail.connection.endpoint ?? detail.connection.nodeName ?? "—" },
      { label: "调用凭证", value: detail.connection.credential },
      { label: "用途说明", value: detail.description },
    ];
  }
  if (detail.team) {
    const nameOf = (id: string) => findAgent(id)?.name ?? id;
    return [
      { label: "主智能体", value: nameOf(detail.team.leadId) },
      { label: "成员", value: list(detail.team.members.map((member) => `${nameOf(member.agentId)}（${member.duty}）`)) },
      { label: "目标", value: detail.team.goal },
      { label: "说明", value: detail.team.instructions || "—" },
      { label: "文件", value: list(detail.team.files.map((file) => file.name)) },
    ];
  }
  return [
    { label: "模型", value: detail.model ?? "—" },
    { label: "提示词", value: detail.prompt ?? "—" },
    { label: "技能", value: list(detail.skills) },
    { label: "连接器", value: list(detail.connectors) },
    { label: "凭证", value: list(detail.credentials) },
    ...(detail.runtime ? [{ label: "框架版本", value: detail.runtime.version }] : []),
  ];
}

const CLAW_CONFIG: Record<string, LabeledValue[]> = {
  "claw-ops-watch": [
    { label: "模型", value: "DeepSeek V3" },
    { label: "提示词", value: "你负责运维值守。收到告警后先判断级别，再查日志定位原因，高风险操作先请示值班人。" },
    { label: "技能", value: "日志检索、告警归并、值班通知" },
    { label: "连接器", value: "监控平台、工单系统" },
    { label: "成员", value: "部署助手、工单分类智能体" },
  ],
  "claw-office-assist": [
    { label: "模型", value: "Qwen 2.5 72B" },
    { label: "提示词", value: "你负责日常办公事务。起草通知前先确认收件范围，涉及制度时引用原文。" },
    { label: "技能", value: "公文写作、会议纪要、表格整理" },
    { label: "连接器", value: "日历、邮件" },
    { label: "成员", value: "标书审查智能体" },
  ],
};

const DEFAULT_CLAW_CONFIG: LabeledValue[] = [
  { label: "模型", value: "DeepSeek V3" },
  { label: "提示词", value: "按用户的目标拆分任务，逐步执行并说明依据。" },
  { label: "技能", value: "文档解析、资料检索" },
  { label: "连接器", value: "无" },
];

/** 旧版本相对最新配置的不同之处 */
type ConfigPatch = Record<string, string>;
type VersionSeed = [
  version: string,
  status: VersionStatus,
  createdBy: string,
  createdAt: string,
  note: string,
  releasedAt?: string,
  patch?: ConfigPatch,
];

function seedVersions(agentId: string, seeds: VersionSeed[], extra?: Partial<AgentVersion>): AgentVersion[] {
  const detailConfig = configFromDetail(agentDetails[agentId]);
  const base = detailConfig.length > 0 ? detailConfig : (CLAW_CONFIG[agentId] ?? DEFAULT_CLAW_CONFIG);
  return seeds.map(([version, status, createdBy, createdAt, note, releasedAt, patch]) => ({
    id: `${agentId}@${version}`,
    agentId,
    version,
    status,
    createdBy,
    createdAt,
    note,
    releasedAt,
    config: base.map((item) => ({ ...item, value: patch?.[item.label] ?? item.value })),
    ...(status === "canary" ? extra : {}),
  }));
}

const OPS_TARGET: ReleaseTarget = {
  channels: ["plaza", "api"],
  scope: { type: "department", values: ["运维中心", "研发中心"] },
};

export const INITIAL_VERSIONS: AgentVersion[] = [
  ...seedVersions(
    "claw-ops-watch",
    [
      ["v2.3", "canary", "邸若楠", "2026-12-22 16:40", "告警先归并再通知，减少重复打扰；新增工单系统连接器。", "2026-12-23 09:05"],
      ["v2.2", "online", "邸若楠", "2026-12-15 10:12", "处置前先查最近一次变更记录，修复通知重复。", "2026-12-17 10:00", { 技能: "日志检索、值班通知", 连接器: "监控平台" }],
      ["v2.1", "history", "刘浩然", "2026-12-02 14:20", "调整告警级别的判断口径。", "2026-12-03 10:00", { 技能: "日志检索", 连接器: "监控平台", 成员: "部署助手" }],
    ],
    { canaryPercent: 20, canaryTarget: OPS_TARGET }
  ),
  ...seedVersions("claw-office-assist", [
    ["v1.8", "online", "孙佳怡", "2026-12-22 17:20", "会议纪要增加待办负责人和截止时间。", "2026-12-22 19:02"],
    ["v1.7", "history", "雷艳艳", "2026-12-10 11:05", "接入邮件，支持起草后发送确认。", "2026-12-11 09:20", { 技能: "公文写作、会议纪要" }],
    ["v1.6", "history", "雷艳艳", "2026-11-26 15:48", "公文格式按新版模板输出。", "2026-11-27 10:10", { 技能: "公文写作", 连接器: "日历" }],
  ]),
  ...seedVersions("claw-research-pm", [
    ["v1.2", "online", "周天野", "2026-12-20 15:08", "周报按风险等级排序。", "2026-12-21 09:40"],
    ["v1.1", "history", "周天野", "2026-12-08 10:00", "支持读取迭代看板。", "2026-12-08 18:00"],
  ]),
  ...seedVersions("claw-scientific-research", [
    ["v1.2", "online", "雷艳艳", "2026-12-18 10:30", "文献引用附带出处页码。", "2026-12-19 14:00"],
    ["v1.1", "history", "雷艳艳", "2026-12-01 09:30", "首个正式版本。", "2026-12-01 17:30"],
  ]),
  ...seedVersions("claw-risk-review", [
    ["v1.3", "rejected", "刘浩然", "2026-12-23 08:52", "放宽小额报销的自动通过条件。"],
    ["v1.2", "online", "赵士杰", "2026-12-14 16:10", "补充关联交易识别规则。", "2026-12-15 11:00"],
    ["v1.1", "history", "赵士杰", "2026-12-04 13:00", "首个正式版本。", "2026-12-05 09:00"],
  ]),
  ...seedVersions("claw-sales-pilot", [
    ["v1.1", "history", "陈雨桐", "2026-12-06 14:05", "增加异议处理场景。", "2026-12-07 10:00"],
    ["v1.0", "history", "Rowan", "2026-11-28 10:00", "首个正式版本。", "2026-11-28 16:00"],
  ]),
  ...seedVersions("multi-agent-scientific-research", [
    ["v1.0", "online", "雷艳艳", "2026-12-16 10:30", "首个正式版本。", "2026-12-16 17:20"],
  ]),
  ...seedVersions("flow-01", [
    ["v1.1", "online", "赵士杰", "2026-12-22 16:10", "增加重复行检查。", "2026-12-22 17:00"],
    ["v1.0", "history", "赵士杰", "2026-12-09 10:20", "首个正式版本。", "2026-12-09 15:00"],
  ]),
  ...seedVersions("process-09", [["v1.0", "draft", "邸若楠", "2026-12-18 11:35", "首个版本。"]]),
  ...seedVersions("hosted-tender", [
    ["v1.4", "draft", "赵士杰", "2026-12-22 11:46", "废标条款改为逐条给出处；增加企业资质核验。"],
    ["v1.3", "online", "赵士杰", "2026-12-12 09:15", "评分项按权重输出。", "2026-12-13 10:20", { 连接器: "无", 凭证: "无" }],
    ["v1.2", "history", "赵士杰", "2026-12-01 16:00", "支持扫描件识别。", "2026-12-02 09:00", { 连接器: "无", 凭证: "无", 技能: "文档解析", 框架版本: "0.9.1" }],
  ]),
  ...seedVersions("hosted-test", [
    ["v1.0", "reviewing", "周天野", "2026-12-23 09:02", "首个版本，按改动范围挑选用例。"],
  ]),
  ...seedVersions("cli-code", [["v1.0", "draft", "周天野", "2026-12-20 16:30", "首个版本。"]]),
  ...seedVersions("cli-deploy", [
    ["v1.1", "online", "邸若楠", "2026-12-18 19:02", "部署前检查磁盘空间。", "2026-12-19 09:10"],
    ["v1.0", "history", "邸若楠", "2026-12-05 11:00", "首个正式版本。", "2026-12-05 15:00"],
  ]),
  ...seedVersions("a2a-supplier", [
    ["v1.1", "online", "Rowan", "2026-12-17 13:25", "报价结果增加交期。", "2026-12-18 09:00"],
    ["v1.0", "history", "Rowan", "2026-12-03 10:00", "首个正式版本。", "2026-12-03 18:00"],
  ]),
  ...seedVersions("api-ticket", [
    ["v1.0", "reviewing", "邸若楠", "2026-12-22 18:30", "分类口径和客服中心对齐后的首个正式版本。"],
    ["v0.9", "draft", "邸若楠", "2026-12-15 10:00", "内部试用。"],
  ]),
  ...seedVersions("legacy-faq", [["v1.0", "online", "雷艳艳", "2026-11-28 09:15", "从旧版迁移。", "2026-11-28 09:15"]]),
];

export const INITIAL_TARGETS: Record<string, ReleaseTarget> = {
  "claw-ops-watch": { channels: ["plaza"], scope: { type: "department", values: ["运维中心"] } },
  "claw-office-assist": { channels: ["plaza", "im"], scope: { type: "all", values: [] } },
  "claw-research-pm": { channels: ["plaza"], scope: { type: "department", values: ["研发中心"] } },
  "claw-scientific-research": { channels: ["plaza"], scope: { type: "department", values: ["研发中心"] } },
  "claw-risk-review": { channels: ["plaza", "web"], scope: { type: "department", values: ["财务部", "采购部"] } },
  "multi-agent-scientific-research": { channels: ["plaza"], scope: { type: "department", values: ["研发中心"] } },
  "flow-01": { channels: ["plaza", "api"], scope: { type: "department", values: ["研发中心"] } },
  "hosted-tender": { channels: ["plaza"], scope: { type: "department", values: ["采购部"] } },
  "cli-deploy": { channels: ["plaza"], scope: { type: "member", values: ["邸若楠", "周天野"] } },
  "a2a-supplier": { channels: ["plaza", "api"], scope: { type: "department", values: ["采购部"] } },
  "legacy-faq": { channels: ["plaza"], scope: { type: "all", values: [] } },
};

/** 灰度期间两个版本的表现。刚开始灰度的还没有数据。 */
export interface CanaryComparison {
  label: string;
  canary: string;
  online: string;
}

export const CANARY_COMPARISONS: Record<string, CanaryComparison[]> = {
  "claw-ops-watch@v2.3": [
    { label: "会话数", canary: "46", online: "187" },
    { label: "任务成功率", canary: "95.7%", online: "92.5%" },
    { label: "平均耗时", canary: "38 秒", online: "44 秒" },
    { label: "转人工", canary: "1 次", online: "9 次" },
  ],
};

const SECURITY_STEP: FlowStep = { name: "安全审核", approvers: ["赵士杰", "刘浩然"] };
const ADMIN_STEP: FlowStep = { name: "空间管理员审批", approvers: ["邸若楠", "孙佳怡"] };

export const INITIAL_FLOWS: Record<ApprovalType, ApprovalFlow> = {
  register: { enabled: true, steps: [ADMIN_STEP] },
  access: { enabled: true, steps: [SECURITY_STEP, ADMIN_STEP] },
  release: { enabled: true, steps: [SECURITY_STEP, ADMIN_STEP] },
  permission: { enabled: true, steps: [{ name: "资源负责人审批", approvers: ["雷艳艳", "周天野"] }, ADMIN_STEP] },
};

const passed = (step: FlowStep, by: string, at: string, comment?: string): ApprovalStep => ({
  ...step,
  decision: "approved",
  by,
  at,
  comment,
});
const RESOURCE_STEP = INITIAL_FLOWS.permission.steps[0];

export const INITIAL_APPROVALS: ApprovalRequest[] = [
  {
    id: "SP-1049",
    type: "access",
    title: "镜像准入 风控模型镜像 1.8",
    subject: "风控模型镜像",
    applicant: "周天野",
    createdAt: "2026-12-23 10:12",
    reason: "风控审核需要评分库，预置镜像里没有。",
    fields: [
      { label: "镜像地址", value: "registry.example.com/risk/runtime:1.8" },
      { label: "包含软件", value: "Python 3.11、风控评分库" },
      { label: "自动检查", value: "已通过" },
    ],
    steps: [SECURITY_STEP, ADMIN_STEP],
    status: "pending",
    effect: { kind: "image", imageId: "img-risk" },
  },
  {
    id: "SP-1048",
    type: "release",
    title: "发布 回归测试智能体 v1.0",
    agentId: "hosted-test",
    subject: "回归测试智能体",
    applicant: "周天野",
    createdAt: "2026-12-23 09:12",
    reason: "研发中心已内部试用一周，希望开放给全部研发同事。",
    fields: [
      { label: "版本", value: "v1.0" },
      { label: "发布渠道", value: "智能体广场" },
      { label: "可用范围", value: "研发中心" },
      { label: "上线方式", value: "全量发布" },
    ],
    steps: [passed(SECURITY_STEP, "赵士杰", "2026-12-23 09:31", "代码仓库是只读凭证，没有写权限。"), ADMIN_STEP],
    status: "pending",
    effect: {
      kind: "release",
      agentId: "hosted-test",
      version: "v1.0",
      target: { channels: ["plaza"], scope: { type: "department", values: ["研发中心"] } },
    },
  },
  {
    id: "SP-1047",
    type: "register",
    title: "注册 合同比对智能体",
    subject: "合同比对智能体",
    applicant: "雷艳艳",
    createdAt: "2026-12-23 08:58",
    reason: "法务合作方提供的服务，用来比对合同修订稿。",
    fields: [
      { label: "接入方式", value: "A2A 协议" },
      { label: "接入地址", value: "https://agent.contract.example.com/.well-known/agent-card.json" },
      { label: "负责人", value: "雷艳艳" },
    ],
    steps: [ADMIN_STEP],
    status: "pending",
  },
  {
    id: "SP-1046",
    type: "release",
    title: "发布 风控审核 Claw v1.3",
    agentId: "claw-risk-review",
    subject: "风控审核 Claw",
    applicant: "周天野",
    createdAt: "2026-12-23 08:55",
    reason: "减少小额报销的人工处理量。",
    fields: [
      { label: "版本", value: "v1.3" },
      { label: "发布渠道", value: "智能体广场、网页嵌入" },
      { label: "可用范围", value: "财务部、采购部" },
      { label: "上线方式", value: "全量发布" },
    ],
    steps: [
      { ...SECURITY_STEP, decision: "rejected", by: "赵士杰", at: "2026-12-23 09:18", comment: "自动通过的金额上限没有依据，请先和财务部确认。" },
      ADMIN_STEP,
    ],
    status: "rejected",
    finishedAt: "2026-12-23 09:18",
  },
  {
    id: "SP-1045",
    type: "permission",
    title: "供应商询价智能体申请访问采购合同库",
    agentId: "a2a-supplier",
    subject: "供应商询价智能体",
    applicant: "Rowan",
    createdAt: "2026-12-22 19:20",
    reason: "询价时需要参考历史成交价。",
    fields: [
      { label: "申请资源", value: "知识库「采购合同库」" },
      { label: "申请权限", value: "只读" },
      { label: "有效期", value: "长期" },
    ],
    steps: [passed(RESOURCE_STEP, "雷艳艳", "2026-12-22 20:05", "只读可以，合同附件不开放。"), ADMIN_STEP],
    status: "pending",
  },
  {
    id: "SP-1044",
    type: "release",
    title: "发布 工单分类智能体 v1.0",
    agentId: "api-ticket",
    subject: "工单分类智能体",
    applicant: "邸若楠",
    createdAt: "2026-12-22 18:40",
    reason: "客服中心计划下周切换到自动分类。",
    fields: [
      { label: "版本", value: "v1.0" },
      { label: "发布渠道", value: "API 调用" },
      { label: "可用范围", value: "客服中心" },
      { label: "上线方式", value: "全量发布" },
    ],
    steps: [SECURITY_STEP, ADMIN_STEP],
    status: "pending",
    effect: {
      kind: "release",
      agentId: "api-ticket",
      version: "v1.0",
      target: { channels: ["api"], scope: { type: "department", values: ["客服中心"] } },
    },
  },
  {
    id: "SP-1043",
    type: "release",
    title: "发布 办公助理 Claw v1.8",
    agentId: "claw-office-assist",
    subject: "办公助理 Claw",
    applicant: "雷艳艳",
    createdAt: "2026-12-22 18:20",
    reason: "会议纪要的待办经常漏负责人，这一版已经补上。",
    fields: [
      { label: "版本", value: "v1.8" },
      { label: "发布渠道", value: "智能体广场、企业即时通讯" },
      { label: "可用范围", value: "全空间" },
      { label: "上线方式", value: "全量发布" },
    ],
    steps: [
      passed(SECURITY_STEP, "赵士杰", "2026-12-22 18:41"),
      passed(ADMIN_STEP, "邸若楠", "2026-12-22 19:02"),
    ],
    status: "approved",
    finishedAt: "2026-12-22 19:02",
  },
  {
    id: "SP-1042",
    type: "access",
    title: "代码助手 申请进入生产环境",
    agentId: "cli-code",
    subject: "代码助手",
    applicant: "周天野",
    createdAt: "2026-12-22 17:35",
    reason: "需要在发布窗口期协助排查线上代码问题。",
    fields: [
      { label: "运行位置", value: "MacBook Pro" },
      { label: "操作确认", value: "写操作前询问" },
      { label: "申请环境", value: "生产环境（只读）" },
    ],
    steps: [SECURITY_STEP, ADMIN_STEP],
    status: "pending",
  },
  {
    id: "SP-1041",
    type: "release",
    title: "灰度发布 运维值守 Claw v2.3",
    agentId: "claw-ops-watch",
    subject: "运维值守 Claw",
    applicant: "邸若楠",
    createdAt: "2026-12-22 16:55",
    reason: "先给一部分会话使用，观察重复告警是否减少。",
    fields: [
      { label: "版本", value: "v2.3" },
      { label: "发布渠道", value: "智能体广场、API 调用" },
      { label: "可用范围", value: "运维中心、研发中心" },
      { label: "上线方式", value: "灰度发布，先给 20% 的新会话" },
    ],
    steps: [
      passed(SECURITY_STEP, "刘浩然", "2026-12-22 18:12"),
      passed(ADMIN_STEP, "孙佳怡", "2026-12-23 09:05", "同意，全量前请补上评测结果。"),
    ],
    status: "approved",
    finishedAt: "2026-12-23 09:05",
  },
  {
    id: "SP-1039",
    type: "access",
    title: "部署助手 申请进入生产环境",
    agentId: "cli-deploy",
    subject: "部署助手",
    applicant: "邸若楠",
    createdAt: "2026-12-18 19:10",
    reason: "测试环境运行两周没有异常。",
    fields: [
      { label: "运行位置", value: "build-server-02" },
      { label: "操作确认", value: "全部询问" },
      { label: "申请环境", value: "生产环境" },
    ],
    steps: [
      passed(SECURITY_STEP, "刘浩然", "2026-12-18 20:02"),
      passed(ADMIN_STEP, "孙佳怡", "2026-12-19 09:05"),
    ],
    status: "approved",
    finishedAt: "2026-12-19 09:05",
  },
  {
    id: "SP-1037",
    type: "permission",
    title: "销售陪练 Claw 申请访问客户数据库",
    agentId: "claw-sales-pilot",
    subject: "销售陪练 Claw",
    applicant: "Rowan",
    createdAt: "2026-12-17 15:30",
    reason: "想用真实客户资料生成陪练场景。",
    fields: [
      { label: "申请资源", value: "数据库「客户主数据」" },
      { label: "申请权限", value: "只读" },
    ],
    steps: [RESOURCE_STEP, ADMIN_STEP],
    status: "withdrawn",
    finishedAt: "2026-12-17 16:10",
  },
];

type AuditSeed = [
  time: string,
  user: string,
  category: AuditCategory,
  action: string,
  object: string,
  detail: string,
  extra?: Partial<AuditRecord>,
];

const PERSON_IP: Record<string, string> = {
  邸若楠: "10.24.6.31",
  孙佳怡: "10.24.6.45",
  赵士杰: "10.24.8.12",
  刘浩然: "10.24.8.19",
  周天野: "10.24.3.77",
  Rowan: "10.24.3.52",
  雷艳艳: "10.24.5.20",
  陈雨桐: "10.24.9.66",
  系统: "—",
};

export function personIp(name: string) {
  return PERSON_IP[name] ?? "10.24.6.31";
}

const version = (agentId: string, name: string) => `${findAgent(agentId)?.name ?? agentId} ${name}`;

const AUDIT_SEEDS: AuditSeed[] = [
  ["2026-12-23 10:12", "周天野", "approval", "提交申请", "镜像准入 风控模型镜像 1.8", "风控审核需要评分库，预置镜像里没有。", { approvalId: "SP-1049" }],
  ["2026-12-23 09:36", "邸若楠", "agent", "修改配置", "运维值守 Claw", "调整告警级别的判断口径。", { agentId: "claw-ops-watch", changes: [{ label: "提示词", before: "收到告警后先查日志定位原因。", after: "收到告警后先判断级别，再查日志定位原因。" }] }],
  ["2026-12-23 09:31", "赵士杰", "approval", "通过审批", "发布 回归测试智能体 v1.0", "安全审核通过：代码仓库是只读凭证，没有写权限。", { agentId: "hosted-test", approvalId: "SP-1048" }],
  ["2026-12-23 09:18", "赵士杰", "approval", "驳回审批", "发布 风控审核 Claw v1.3", "自动通过的金额上限没有依据，请先和财务部确认。", { agentId: "claw-risk-review", approvalId: "SP-1046" }],
  ["2026-12-23 09:12", "周天野", "release", "提交发布", version("hosted-test", "v1.0"), "全量发布到智能体广场，可用范围为研发中心。", { agentId: "hosted-test", approvalId: "SP-1048" }],
  ["2026-12-23 09:05", "系统", "release", "开始灰度", version("claw-ops-watch", "v2.3"), "审批通过后自动执行，20% 的新会话使用 v2.3。", { agentId: "claw-ops-watch", approvalId: "SP-1041", source: "系统" }],
  ["2026-12-23 09:05", "孙佳怡", "approval", "通过审批", "灰度发布 运维值守 Claw v2.3", "空间管理员审批通过：同意，全量前请补上评测结果。", { agentId: "claw-ops-watch", approvalId: "SP-1041" }],
  ["2026-12-23 08:58", "雷艳艳", "approval", "提交申请", "注册 合同比对智能体", "法务合作方提供的服务，用来比对合同修订稿。", { approvalId: "SP-1047" }],
  ["2026-12-23 08:55", "周天野", "release", "提交发布", version("claw-risk-review", "v1.3"), "全量发布到智能体广场和网页嵌入。", { agentId: "claw-risk-review", approvalId: "SP-1046" }],
  ["2026-12-23 08:52", "刘浩然", "agent", "生成版本", version("claw-risk-review", "v1.3"), "放宽小额报销的自动通过条件。", { agentId: "claw-risk-review" }],
  ["2026-12-23 08:31", "陈雨桐", "permission", "修改可用范围", "风控审核 Claw", "没有这个智能体的管理权限，操作没有执行。", { agentId: "claw-risk-review", result: "denied" }],
  ["2026-12-23 08:20", "陈雨桐", "system", "登录", "控制台", "密码登录。"],
  ["2026-12-22 20:05", "雷艳艳", "approval", "通过审批", "供应商询价智能体申请访问采购合同库", "资源负责人审批通过：只读可以，合同附件不开放。", { agentId: "a2a-supplier", approvalId: "SP-1045" }],
  ["2026-12-22 19:20", "Rowan", "approval", "提交申请", "供应商询价智能体申请访问采购合同库", "询价时需要参考历史成交价。", { agentId: "a2a-supplier", approvalId: "SP-1045" }],
  ["2026-12-22 19:02", "系统", "release", "全量发布", version("claw-office-assist", "v1.8"), "审批通过后自动执行，替换线上的 v1.7。", { agentId: "claw-office-assist", approvalId: "SP-1043", source: "系统", changes: [{ label: "线上版本", before: "v1.7", after: "v1.8" }] }],
  ["2026-12-22 19:02", "邸若楠", "approval", "通过审批", "发布 办公助理 Claw v1.8", "空间管理员审批通过。", { agentId: "claw-office-assist", approvalId: "SP-1043" }],
  ["2026-12-22 18:40", "邸若楠", "release", "提交发布", version("api-ticket", "v1.0"), "全量发布到 API 调用，可用范围为客服中心。", { agentId: "api-ticket", approvalId: "SP-1044" }],
  ["2026-12-22 17:35", "周天野", "approval", "提交申请", "代码助手 申请进入生产环境", "需要在发布窗口期协助排查线上代码问题。", { agentId: "cli-code", approvalId: "SP-1042" }],
  ["2026-12-22 15:42", "邸若楠", "credential", "更换凭证", "工单系统凭证", "旧凭证到期，更换后立即生效。", { agentId: "api-ticket" }],
  ["2026-12-22 14:15", "Rowan", "credential", "创建访问密钥", "采购系统对接", "允许调用供应商询价智能体，有效期 90 天。", { agentId: "a2a-supplier" }],
  ["2026-12-22 11:46", "赵士杰", "agent", "修改配置", "标书审查智能体", "增加企业资质核验。", { agentId: "hosted-tender", changes: [{ label: "连接器", before: "无", after: "企业资质查询" }, { label: "凭证", before: "无", after: "企业资质查询凭证" }] }],
  ["2026-12-22 10:08", "雷艳艳", "resource", "删除文档", "知识库「采购合同库」", "删除 3 份过期合同。"],
  ["2026-12-21 16:33", "周天野", "resource", "更新技能", "测试用例生成", "从 1.3.0 更新到 1.4.0。", { changes: [{ label: "版本", before: "1.3.0", after: "1.4.0" }] }],
  ["2026-12-20 16:30", "周天野", "agent", "连接智能体", "代码助手", "从 MacBook Pro 接入，写操作前询问。", { agentId: "cli-code" }],
  ["2026-12-19 14:05", "陈雨桐", "release", "下架", "销售陪练 Claw", "陪练内容需要重新整理。", { agentId: "claw-sales-pilot", changes: [{ label: "线上版本", before: "v1.1", after: "无" }] }],
  ["2026-12-19 09:05", "孙佳怡", "approval", "通过审批", "部署助手 申请进入生产环境", "空间管理员审批通过。", { agentId: "cli-deploy", approvalId: "SP-1039" }],
  ["2026-12-18 20:02", "刘浩然", "approval", "通过审批", "部署助手 申请进入生产环境", "安全审核通过。", { agentId: "cli-deploy", approvalId: "SP-1039" }],
  ["2026-12-17 16:10", "Rowan", "approval", "撤回申请", "销售陪练 Claw 申请访问客户数据库", "改用脱敏数据。", { agentId: "claw-sales-pilot", approvalId: "SP-1037" }],
  ["2026-12-17 09:47", "Rowan", "system", "登录", "控制台", "连续 3 次密码错误，账号锁定 10 分钟。", { result: "failed" }],
  ["2026-12-16 11:20", "刘浩然", "release", "回滚", "运维值守 Claw", "v2.2 首次上线后通知重复，临时回到 v2.1。", { agentId: "claw-ops-watch", changes: [{ label: "线上版本", before: "v2.2", after: "v2.1" }] }],
];

export const INITIAL_AUDITS: AuditRecord[] = AUDIT_SEEDS.map(
  ([time, user, category, action, object, detail, extra], index) => ({
    id: `LOG-${AUDIT_SEEDS.length - index}`,
    time,
    user,
    ip: personIp(user),
    source: "控制台",
    category,
    action,
    object,
    result: "success",
    detail,
    ...extra,
  })
);
