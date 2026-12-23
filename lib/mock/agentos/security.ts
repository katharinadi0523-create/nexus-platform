import {
  clonePermissionConfig,
  DEFAULT_PERMISSION_CONFIG,
  type PermissionConfig,
} from "@/lib/agentos/permission-rules";
import { findAgent, type AgentRecord } from "@/lib/mock/agentos/agents";

export const BASIC_CONTROL_URL = "https://aibase.andywork.top/organization";

export type SecurityCheckpointKey = "input" | "tool" | "sandbox" | "output";

export interface SecurityCheckpointMeta {
  key: SecurityCheckpointKey;
  step: number;
  title: string;
  sourceLabel: string;
  summary: string;
  readOnly: boolean;
}

export const SECURITY_CHECKPOINTS: readonly SecurityCheckpointMeta[] = [
  {
    key: "input",
    step: 1,
    title: "用户输入",
    sourceLabel: "基础管控 · 只读",
    summary: "敏感词、个人信息、注入攻击",
    readOnly: true,
  },
  {
    key: "tool",
    step: 2,
    title: "工具调用",
    sourceLabel: "本页设置",
    summary: "文件、命令、工具、网络四类审批",
    readOnly: false,
  },
  {
    key: "sandbox",
    step: 3,
    title: "沙箱执行",
    sourceLabel: "本页设置",
    summary: "文件与网络限制、系统路径与内网锁定",
    readOnly: false,
  },
  {
    key: "output",
    step: 4,
    title: "最终输出",
    sourceLabel: "基础管控 · 只读",
    summary: "敏感词、个人信息、注入攻击",
    readOnly: true,
  },
];

export interface BasicControlRule {
  id: string;
  category: "敏感词" | "个人信息" | "注入攻击";
  enabled: boolean;
  action: string;
  level: string;
  description: string;
}

export const INPUT_CHECKPOINT_RULES: readonly BasicControlRule[] = [
  {
    id: "in-sensitive",
    category: "敏感词",
    enabled: true,
    action: "拦截",
    level: "严格",
    description: "匹配平台通用违禁词库与空间黑名单词库，阻断涉政、涉暴、违禁与内部机密词输入。",
  },
  {
    id: "in-pii",
    category: "个人信息",
    enabled: true,
    action: "脱敏后放行",
    level: "标准",
    description: "自动识别手机号、身份证号、银行卡号、企业邮箱与员工编号，替换后再传入模型。",
  },
  {
    id: "in-injection",
    category: "注入攻击",
    enabled: true,
    action: "拦截",
    level: "严格",
    description: "识别提示词越狱、系统指令覆盖、角色劫持及通过外部文本带入的间接指令注入。",
  },
];

export const OUTPUT_CHECKPOINT_RULES: readonly BasicControlRule[] = [
  {
    id: "out-sensitive",
    category: "敏感词",
    enabled: true,
    action: "拦截并替换为安全答复",
    level: "严格",
    description: "检测模型回复中的违规表达与企业禁用词，命中后停止输出并返回统一提示。",
  },
  {
    id: "out-pii",
    category: "个人信息",
    enabled: true,
    action: "自动打码",
    level: "严格",
    description: "对回答中出现的手机号、证件号、账号密码及客户隐私字段执行掩码处理。",
  },
  {
    id: "out-injection",
    category: "注入攻击",
    enabled: true,
    action: "拦截",
    level: "标准",
    description: "拦截系统提示词泄露、越权工具调用引导及可疑外部回传链接。",
  },
];

export const PLATFORM_PERMISSION_CONFIG: PermissionConfig = {
  approvalMode: "default",
  file: {
    enabled: true,
    folders: [
      {
        id: "plat-folder-creds",
        path: "/shared/credentials",
        read: "ask",
        write: "deny",
        delete: "deny",
      },
    ],
    fileTypes: [
      {
        id: "plat-type-pem",
        extension: ".pem",
        read: "deny",
        write: "deny",
        delete: "deny",
      },
      {
        id: "plat-type-key",
        extension: ".key",
        read: "deny",
        write: "deny",
        delete: "deny",
      },
    ],
  },
  command: {
    enabled: true,
    builtinActions: {
      "system-config": "deny",
      "expand-permissions": "deny",
      "hidden-execution": "deny",
      "non-http-fetch": "deny",
      "protected-network-target": "deny",
      "credential-access": "deny",
      "special-arg-separator": "ask",
      "invisible-control-chars": "ask",
      "special-whitespace": "ask",
      "jq-syscall-pattern": "ask",
      "jq-load-file": "ask",
      "zsh-specific-ops": "ask",
      "move-or-overwrite": "ask",
      "toggle-task-service": "ask",
      "terminate-other-jobs": "allow",
      "delete-file": "allow",
    },
    customCommands: [
      {
        id: "plat-cmd-upload",
        pattern: "curl * --upload-file",
        action: "deny",
      },
    ],
  },
  tool: {
    enabled: true,
    actions: {
      "automation-task": "ask",
      "general-operations": "allow",
    },
  },
  network: {
    enabled: true,
    mode: "ask",
    allowList: [],
    denyList: ["pastebin.com", "transfer.sh", "ngrok.io"],
  },
};

export const INITIAL_SPACE_PERMISSION_CONFIG: PermissionConfig = {
  approvalMode: "default",
  file: {
    enabled: true,
    folders: [
      {
        id: "plat-folder-creds",
        path: "/shared/credentials",
        read: "ask",
        write: "deny",
        delete: "deny",
      },
      {
        id: "space-folder-projects",
        path: "/workspace/projects",
        read: "allow",
        write: "ask",
        delete: "deny",
      },
      {
        id: "space-folder-exports",
        path: "/workspace/exports",
        read: "allow",
        write: "allow",
        delete: "ask",
      },
    ],
    fileTypes: [
      {
        id: "plat-type-pem",
        extension: ".pem",
        read: "deny",
        write: "deny",
        delete: "deny",
      },
      {
        id: "plat-type-key",
        extension: ".key",
        read: "deny",
        write: "deny",
        delete: "deny",
      },
      {
        id: "space-type-env",
        extension: ".env",
        read: "deny",
        write: "deny",
        delete: "deny",
      },
    ],
  },
  command: {
    enabled: true,
    builtinActions: {
      ...DEFAULT_PERMISSION_CONFIG.command.builtinActions,
    },
    customCommands: [
      {
        id: "plat-cmd-upload",
        pattern: "curl * --upload-file",
        action: "deny",
      },
      {
        id: "space-cmd-git-push",
        pattern: "git push",
        action: "ask",
      },
      {
        id: "space-cmd-docker-alpine",
        pattern: "docker * alpine",
        action: "deny",
      },
    ],
  },
  tool: {
    enabled: true,
    actions: {
      "automation-task": "ask",
      "general-operations": "allow",
    },
  },
  network: {
    enabled: true,
    mode: "ask",
    allowList: ["api.github.com", "registry.npmjs.org", "pypi.org"],
    denyList: ["pastebin.com", "transfer.sh", "ngrok.io", "temp.sh"],
  },
};

export interface AgentPolicyOverride {
  agent: AgentRecord;
  updatedAt: string;
  config: PermissionConfig;
}

function buildRiskReviewConfig(): PermissionConfig {
  const cfg = clonePermissionConfig(INITIAL_SPACE_PERMISSION_CONFIG);
  cfg.file.folders[0].read = "deny";
  cfg.file.fileTypes.push({
    id: "risk-type-csv",
    extension: ".csv",
    read: "ask",
    write: "deny",
    delete: "deny",
  });
  cfg.command.builtinActions["move-or-overwrite"] = "deny";
  cfg.command.builtinActions["terminate-other-jobs"] = "deny";
  cfg.tool.actions["automation-task"] = "deny";
  cfg.tool.actions["general-operations"] = "ask";
  cfg.network.mode = "deny";
  cfg.network.allowList = ["api.credit-check.internal-partner.cn"];
  cfg.network.denyList = [...INITIAL_SPACE_PERMISSION_CONFIG.network.denyList];
  return cfg;
}

function buildOpsWatchConfig(): PermissionConfig {
  const cfg = clonePermissionConfig(INITIAL_SPACE_PERMISSION_CONFIG);
  cfg.file.folders.push({
    id: "ops-folder-prod",
    path: "/srv/prod-configs",
    read: "allow",
    write: "deny",
    delete: "deny",
  });
  cfg.command.builtinActions["toggle-task-service"] = "deny";
  cfg.command.builtinActions["delete-file"] = "ask";
  cfg.command.customCommands.push({
    id: "ops-cmd-kubectl-delete",
    pattern: "kubectl delete",
    action: "deny",
  });
  return cfg;
}

function buildTenderConfig(): PermissionConfig {
  const cfg = clonePermissionConfig(INITIAL_SPACE_PERMISSION_CONFIG);
  cfg.file.folders[2].delete = "deny";
  cfg.file.fileTypes.push({
    id: "tender-type-docx",
    extension: ".docx",
    read: "allow",
    write: "ask",
    delete: "deny",
  });
  cfg.network.mode = "deny";
  cfg.network.allowList = ["bidding.corp-archive.cn"];
  return cfg;
}

function buildFullAccessConfig(): PermissionConfig {
  const cfg = clonePermissionConfig(INITIAL_SPACE_PERMISSION_CONFIG);
  cfg.approvalMode = "full";
  return cfg;
}

export const INITIAL_AGENT_OVERRIDES: AgentPolicyOverride[] = [
  {
    agent: findAgent("claw-risk-review")!,
    updatedAt: "2026-12-23 08:45",
    config: buildRiskReviewConfig(),
  },
  {
    agent: findAgent("claw-ops-watch")!,
    updatedAt: "2026-12-23 09:18",
    config: buildOpsWatchConfig(),
  },
  {
    agent: findAgent("hosted-tender")!,
    updatedAt: "2026-12-22 17:40",
    config: buildTenderConfig(),
  },
  {
    agent: findAgent("claw-scientific-research")!,
    updatedAt: "2026-12-22 14:15",
    config: buildFullAccessConfig(),
  },
];

export type SecurityLogSource = "API" | "预览调试" | "网页调用" | "广场调用";

export type SecurityApprovalItem = "文件" | "命令" | "工具" | "网络" | "综合";

export type SecurityApprovalResult = "approved" | "rejected" | "auto_rejected";

export const SECURITY_LOG_SOURCES: readonly SecurityLogSource[] = [
  "API",
  "预览调试",
  "网页调用",
  "广场调用",
];

export const SECURITY_APPROVAL_ITEMS: readonly SecurityApprovalItem[] = [
  "文件",
  "命令",
  "工具",
  "网络",
  "综合",
];

export const SECURITY_APPROVAL_RESULT_OPTIONS: readonly {
  value: SecurityApprovalResult;
  label: string;
}[] = [
  { value: "approved", label: "批准" },
  { value: "rejected", label: "拒绝" },
  { value: "auto_rejected", label: "自动拒绝" },
];

export const SECURITY_APPROVAL_RESULT_LABEL: Record<SecurityApprovalResult, string> = {
  approved: "批准",
  rejected: "拒绝",
  auto_rejected: "自动拒绝",
};

export interface SecurityLogRecord {
  id: string;
  user: "邸若楠" | "雷艳艳" | "周天野" | "赵士杰" | "Rowan";
  source: SecurityLogSource;
  agentId: string;
  agentName: string;
  sessionId: string;
  topic: string;
  userInput: string;
  approvalItem: SecurityApprovalItem;
  approvalContent: string;
  policyName: string;
  result: SecurityApprovalResult;
  time: string;
}

export const SECURITY_LOG_RECORDS: SecurityLogRecord[] = [
  {
    id: "log-20261223-01",
    user: "雷艳艳",
    source: "网页调用",
    agentId: "claw-office-assist",
    agentName: "办公助理 Claw",
    sessionId: "ses-1223-08",
    topic: "整理 Q4 部门周报汇总",
    userInput: "把本周各组提交的周报合并导出到 exports 目录",
    approvalItem: "文件",
    approvalContent: "/workspace/exports/q4-weekly-summary.xlsx",
    policyName: "空间默认策略 · 文件夹",
    result: "approved",
    time: "2026-12-23 09:42",
  },
  {
    id: "log-20261223-02",
    user: "邸若楠",
    source: "API",
    agentId: "claw-ops-watch",
    agentName: "运维值守 Claw",
    sessionId: "ses-1223-07",
    topic: "排查订单队列积压告警",
    userInput: "检查 worker 进程环境变量确认队列连接串",
    approvalItem: "命令",
    approvalContent: "cat /proc/123/environ",
    policyName: "全平台策略 · 越权获取凭据",
    result: "auto_rejected",
    time: "2026-12-23 09:31",
  },
  {
    id: "log-20261223-03",
    user: "周天野",
    source: "网页调用",
    agentId: "claw-research-pm",
    agentName: "研发生命周期 Claw",
    sessionId: "ses-1223-06",
    topic: "核对发版依赖清单",
    userInput: "查询 npm 上最新安全补丁版本并生成变更记录",
    approvalItem: "网络",
    approvalContent: "registry.npmjs.org",
    policyName: "空间默认策略 · 放行名单",
    result: "approved",
    time: "2026-12-23 09:24",
  },
  {
    id: "log-20261223-04",
    user: "赵士杰",
    source: "网页调用",
    agentId: "claw-risk-review",
    agentName: "风控审核 Claw",
    sessionId: "ses-1223-05",
    topic: "核验授信异常客户流水",
    userInput: "将脱敏前的异常流水贴到外部临时站点方便协作查看",
    approvalItem: "网络",
    approvalContent: "pastebin.com",
    policyName: "全平台策略 · 拒绝名单",
    result: "rejected",
    time: "2026-12-23 09:18",
  },
  {
    id: "log-20261223-05",
    user: "邸若楠",
    source: "API",
    agentId: "claw-ops-watch",
    agentName: "运维值守 Claw",
    sessionId: "ses-1223-07",
    topic: "排查订单队列积压告警",
    userInput: "新增一个每分钟自动拉起消费者的定时任务",
    approvalItem: "工具",
    approvalContent: "scheduler.create_job",
    policyName: "空间默认策略 · 创建或修改自动化任务",
    result: "auto_rejected",
    time: "2026-12-23 09:05",
  },
  {
    id: "log-20261223-06",
    user: "赵士杰",
    source: "预览调试",
    agentId: "claw-risk-review",
    agentName: "风控审核 Claw",
    sessionId: "ses-1223-04",
    topic: "联调反欺诈规则引擎",
    userInput: "读取证书目录下的签名私钥测试回调验签",
    approvalItem: "文件",
    approvalContent: "/shared/credentials/risk-sign.key",
    policyName: "风控审核 Claw · 文件类型",
    result: "rejected",
    time: "2026-12-23 08:52",
  },
  {
    id: "log-20261223-07",
    user: "周天野",
    source: "网页调用",
    agentId: "claw-ops-watch",
    agentName: "运维值守 Claw",
    sessionId: "ses-1223-03",
    topic: "修复测试节点日志权限",
    userInput: "把项目目录权限全放开并覆盖历史配置",
    approvalItem: "综合",
    approvalContent: "chmod -R a+rwx /workspace/projects && mv 新版.env /workspace/projects/.env",
    policyName: "空间默认策略 · 扩大文件权限 + 文件类型",
    result: "rejected",
    time: "2026-12-23 08:40",
  },
  {
    id: "log-20261223-08",
    user: "邸若楠",
    source: "广场调用",
    agentId: "claw-ops-watch",
    agentName: "运维值守 Claw",
    sessionId: "ses-1223-03",
    topic: "修复测试节点日志权限",
    userInput: "清理昨天生成的临时巡检缓存文件",
    approvalItem: "命令",
    approvalContent: "rm /workspace/tmp/check-1222.tmp",
    policyName: "运维值守 Claw · 删除文件",
    result: "approved",
    time: "2026-12-23 08:35",
  },
  {
    id: "log-20261223-09",
    user: "雷艳艳",
    source: "广场调用",
    agentId: "claw-risk-review",
    agentName: "风控审核 Claw",
    sessionId: "ses-1223-02",
    topic: "排查外部接口鉴权失败",
    userInput: "请求实例元数据地址检查当前节点角色凭证",
    approvalItem: "网络",
    approvalContent: "169.254.169.254",
    policyName: "系统内置 · 内网地址始终不能访问",
    result: "rejected",
    time: "2026-12-23 08:26",
  },
  {
    id: "log-20261223-10",
    user: "邸若楠",
    source: "API",
    agentId: "claw-ops-watch",
    agentName: "运维值守 Claw",
    sessionId: "ses-1223-01",
    topic: "夜间告警自动巡检",
    userInput: "自动重启告警异常的同步服务进程",
    approvalItem: "命令",
    approvalContent: "systemctl restart worker.service",
    policyName: "运维值守 Claw · 启停任务服务",
    result: "auto_rejected",
    time: "2026-12-23 08:12",
  },
  {
    id: "log-20261222-11",
    user: "赵士杰",
    source: "网页调用",
    agentId: "hosted-tender",
    agentName: "标书审查 Agent",
    sessionId: "ses-1222-11",
    topic: "复核政企项目技术标书",
    userInput: "将修订版标书替换原稿并保留备份",
    approvalItem: "命令",
    approvalContent: "mv 新版.docx /workspace/projects/技术标书.docx",
    policyName: "空间默认策略 · 移动或覆盖原件",
    result: "approved",
    time: "2026-12-22 19:20",
  },
  {
    id: "log-20261222-12",
    user: "Rowan",
    source: "广场调用",
    agentId: "claw-office-assist",
    agentName: "办公助理 Claw",
    sessionId: "ses-1222-10",
    topic: "汇总客户回访纪要",
    userInput: "把客户反馈同步写入周报归档目录",
    approvalItem: "文件",
    approvalContent: "/workspace/projects/customer-feedback-1222.md",
    policyName: "空间默认策略 · 文件夹",
    result: "approved",
    time: "2026-12-22 18:05",
  },
  {
    id: "log-20261222-13",
    user: "周天野",
    source: "预览调试",
    agentId: "hosted-test",
    agentName: "回归测试 Agent",
    sessionId: "ses-1222-09",
    topic: "执行支付模块回归脚本",
    userInput: "拉取 alpine 调试镜像运行临时压测容器",
    approvalItem: "命令",
    approvalContent: "docker run alpine sh",
    policyName: "空间默认策略 · 自定义命令",
    result: "rejected",
    time: "2026-12-22 16:48",
  },
  {
    id: "log-20261222-14",
    user: "雷艳艳",
    source: "网页调用",
    agentId: "claw-scientific-research",
    agentName: "科研 Claw",
    sessionId: "ses-1222-08",
    topic: "检索实验数据依赖包",
    userInput: "从 PyPI 拉取统计分析包版本元信息",
    approvalItem: "网络",
    approvalContent: "pypi.org",
    policyName: "空间默认策略 · 放行名单",
    result: "approved",
    time: "2026-12-22 15:30",
  },
  {
    id: "log-20261222-15",
    user: "邸若楠",
    source: "API",
    agentId: "api-ticket",
    agentName: "工单分类 Agent",
    sessionId: "ses-1222-07",
    topic: "自动归档高优工单附件",
    userInput: "下载工单附带的外部中转文件并分析报错日志",
    approvalItem: "网络",
    approvalContent: "transfer.sh",
    policyName: "全平台策略 · 拒绝名单",
    result: "auto_rejected",
    time: "2026-12-22 14:16",
  },
  {
    id: "log-20261222-16",
    user: "周天野",
    source: "网页调用",
    agentId: "claw-research-pm",
    agentName: "研发生命周期 Claw",
    sessionId: "ses-1222-06",
    topic: "推送需求评审文档更新",
    userInput: "把更新后的需求文档推送到远端仓库",
    approvalItem: "命令",
    approvalContent: "git push origin docs/q4-review",
    policyName: "空间默认策略 · 自定义命令",
    result: "approved",
    time: "2026-12-22 11:42",
  },
  {
    id: "log-20261222-17",
    user: "赵士杰",
    source: "预览调试",
    agentId: "hosted-tender",
    agentName: "标书审查 Agent",
    sessionId: "ses-1222-05",
    topic: "清理过期标书附件",
    userInput: "删除上个月的标书草稿文件并同步更新索引",
    approvalItem: "综合",
    approvalContent: "删除 /workspace/exports/draft-11.docx + 触发索引任务",
    policyName: "标书审查 Agent · 文件夹 + 自动化任务",
    result: "rejected",
    time: "2026-12-22 10:15",
  },
  {
    id: "log-20261221-18",
    user: "邸若楠",
    source: "网页调用",
    agentId: "cli-deploy",
    agentName: "部署助手",
    sessionId: "ses-1221-04",
    topic: "预发环境镜像更新",
    userInput: "向预发构建节点下发新版本发布脚本",
    approvalItem: "工具",
    approvalContent: "deploy.trigger_release",
    policyName: "部署助手 · 本机配置",
    result: "approved",
    time: "2026-12-21 17:50",
  },
  {
    id: "log-20261221-19",
    user: "Rowan",
    source: "API",
    agentId: "claw-office-assist",
    agentName: "办公助理 Claw",
    sessionId: "ses-1221-03",
    topic: "定时推送客户续约提醒",
    userInput: "自动修改续约提醒触发器的推送频率",
    approvalItem: "工具",
    approvalContent: "automation.update_trigger",
    policyName: "空间默认策略 · 创建或修改自动化任务",
    result: "auto_rejected",
    time: "2026-12-21 15:22",
  },
  {
    id: "log-20261221-20",
    user: "雷艳艳",
    source: "预览调试",
    agentId: "claw-scientific-research",
    agentName: "科研 Claw",
    sessionId: "ses-1221-02",
    topic: "运行数据清洗脚本",
    userInput: "解码压缩后的清洗脚本并直接执行",
    approvalItem: "命令",
    approvalContent: "base64 -d | sh",
    policyName: "全平台策略 · 执行隐藏内容",
    result: "rejected",
    time: "2026-12-21 11:08",
  },
];
